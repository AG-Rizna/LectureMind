import { GoogleGenAI } from '@google/genai';
import { filterGlossaryItems } from './glossaryKb.ts';
import { normalizeSummaryMarkdown } from '../src/utils/summaryFormat.ts';
import {
  chunkText,
  demoGenerateJson,
  matchesSummaryVersionScript,
  matchesTargetLanguageScript,
  sanitizeQuickRevisionData,
  type LLMResult,
  type SanitizedQuickRevision,
} from './lectureLogic.ts';

const SUMMARY_JSON_SCHEMA = {
  type: 'object',
  properties: {
    summary_text: { type: 'string' },
    key_points: { type: 'array', items: { type: 'string' } },
    glossary: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          term_en: { type: 'string' },
          meaning_si: { type: 'string' },
          meaning_ta: { type: 'string' },
          explanation: { type: 'string' },
        },
        required: ['term_en', 'meaning_si', 'meaning_ta', 'explanation'],
      },
    },
  },
  required: ['summary_text', 'key_points', 'glossary'],
};

const PRIMARY_GEMINI_MODEL = 'gemini-helium';
const FALLBACK_GEMINI_MODEL = 'gemini-3.5-flash-lite';

const TRANSLATE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    summary_text: { type: 'string' },
    key_points: { type: 'array', items: { type: 'string' } },
  },
  required: ['summary_text', 'key_points'],
};

const CHUNK_EXTRACT_JSON_SCHEMA = {
  type: 'object',
  properties: {
    topics: { type: 'array', items: { type: 'string' } },
    chunk_summary: { type: 'string' },
    key_points: { type: 'array', items: { type: 'string' } },
    formulas_and_examples: { type: 'array', items: { type: 'string' } },
  },
  required: ['topics', 'chunk_summary', 'key_points', 'formulas_and_examples'],
};

const MAX_PARALLEL_CHUNKS = 4;

function groupChunksToMax(chunks: string[], maxGroups = MAX_PARALLEL_CHUNKS): string[] {
  if (chunks.length <= maxGroups) return chunks;
  const groups: string[] = [];
  const perGroup = Math.ceil(chunks.length / maxGroups);
  for (let i = 0; i < chunks.length; i += perGroup) {
    groups.push(chunks.slice(i, i + perGroup).join('\n\n'));
  }
  return groups;
}

export class ServiceError extends Error {
  statusCode: number;
  title: string;

  constructor(statusCode: number, title: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.title = title;
  }
}

function getActiveGeminiKey(): string {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return '';
  return key;
}

export function getActiveProviderInfo(): { provider: string; model: string } {
  const key = getActiveGeminiKey();
  const requested = (process.env.AI_PROVIDER || '').trim().toLowerCase();
  if (requested === 'demo' || !key) {
    return { provider: 'demo', model: 'demo-offline-v1' };
  }
  return { provider: 'gemini', model: PRIMARY_GEMINI_MODEL };
}

let cachedAi: GoogleGenAI | null = null;
let cachedAudioAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey: getActiveGeminiKey(),
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

function getAudioAiClient(): GoogleGenAI {
  if (!cachedAudioAi) {
    cachedAudioAi = new GoogleGenAI({
      apiKey: getActiveGeminiKey(),
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAudioAi;
}

function parseJsonResponse(rawText: string): Record<string, unknown> {
  let cleaned = (rawText || '').trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  }
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        // Fall through
      }
    }
    throw new ServiceError(
      502,
      'Invalid AI JSON response',
      'The AI service returned malformed JSON. Please retry.',
    );
  }
}

async function generateJson(
  systemPrompt: string,
  userPrompt: string,
  schema?: Record<string, unknown>,
  deadlineMs?: number,
  maxOutputTokens = 3200,
  preferFallback = false,
): Promise<LLMResult> {
  const { provider, model } = getActiveProviderInfo();
  if (provider === 'demo') {
    return demoGenerateJson(userPrompt);
  }

  const ai = getAiClient();
  const isVercel = Boolean(process.env.VERCEL);
  const candidateModels =
    model === PRIMARY_GEMINI_MODEL
      ? preferFallback
        ? [FALLBACK_GEMINI_MODEL, PRIMARY_GEMINI_MODEL]
        : [PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL]
      : [model];
  let lastError: unknown = null;

  for (let mIdx = 0; mIdx < candidateModels.length; mIdx++) {
    const activeModel = candidateModels[mIdx];
    const hasFallbackModel = mIdx < candidateModels.length - 1;
    const maxRetries = isVercel ? 2 : 2;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const remainingMs = deadlineMs ? deadlineMs - Date.now() : 90_000;
      if (remainingMs < 3_000) {
        throw new ServiceError(
          504,
          'AI request timed out',
          'Processing this long lecture took too long. Please try summarizing a shorter section or use Short mode.',
        );
      }
      const perCallTimeoutMs = Math.max(
        5_000,
        Math.min(remainingMs - 1_000, isVercel ? 42_000 : 90_000),
      );
      try {
        const interaction = await ai.interactions.create(
          {
            model: activeModel,
            input: userPrompt,
            system_instruction: systemPrompt,
            generation_config: {
              thinking_level: 'minimal',
              max_output_tokens: maxOutputTokens,
            },
            store: false,
            response_format: schema
              ? ({
                  type: 'text',
                  mime_type: 'application/json',
                  schema,
                } as never)
              : ({ type: 'text', mime_type: 'application/json' } as never),
          },
          {
            timeout: perCallTimeoutMs,
            maxRetries: 0,
          },
        );

        const text = interaction.output_text ?? '';
        const data = parseJsonResponse(text);
        const usage = (interaction as unknown as { usage?: Record<string, number> }).usage;
        const promptTokens = Number(
          usage?.total_input_tokens ?? usage?.input_tokens ?? Math.max(50, Math.floor(userPrompt.length / 4)),
        );
        const completionTokens = Number(
          usage?.total_output_tokens ?? usage?.output_tokens ?? Math.max(50, Math.floor(text.length / 4)),
        );

        return {
          data,
          promptTokens,
          completionTokens,
          modelUsed: activeModel,
          provider: 'gemini',
        };
      } catch (err) {
        lastError = err;
        const message = err instanceof Error ? err.message : String(err);
        const status =
          typeof (err as { status?: unknown })?.status === 'number'
            ? ((err as { status: number }).status)
            : 500;

        if (status === 413 || /request too large|payload.*too large|exceeds.*size|maximum.*tokens/i.test(message)) {
          throw new ServiceError(
            413,
            'Lecture text too large',
            'This request is too large for a single AI call. Please try summarizing a shorter section or switch to Short mode.',
          );
        }
        if (status === 400 || status === 401 || status === 403) {
          throw new ServiceError(
            502,
            'AI provider authentication or configuration error',
            `Gemini API error: ${message}. Check your GEMINI_API_KEY in Settings > Secrets.`,
          );
        }
        if (status === 429) {
          // Immediately fall back to gemini-3.5-flash-lite if primary model hit quota/rate limit
          if (hasFallbackModel) {
            break;
          }
          const isDailyQuota = /per day|daily|quota/i.test(message);
          const waitMs = (isVercel ? 800 : 1500) * 2 ** attempt;
          const hasBudget = !deadlineMs || Date.now() + waitMs + 5000 < deadlineMs;
          if (!isDailyQuota && attempt < maxRetries - 1 && hasBudget) {
            await new Promise((r) => setTimeout(r, waitMs));
            continue;
          }
          throw new ServiceError(
            429,
            'AI API rate limit reached',
            isDailyQuota
              ? 'Daily Gemini API quota reached for this key. Please retry after quota resets or use a key with higher quota.'
              : 'Gemini rate limit reached. Please try again shortly.',
          );
        }
        const waitMs = (isVercel ? 600 : 1000) * 2 ** attempt;
        const hasBudget = !deadlineMs || Date.now() + waitMs + 5000 < deadlineMs;
        if (status >= 500 && attempt < maxRetries - 1 && hasBudget) {
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
        if (/timed? ?out|abort/i.test(message)) {
          if (hasFallbackModel && (!deadlineMs || Date.now() + 12_000 < deadlineMs)) {
            break;
          }
          throw new ServiceError(
            504,
            'AI request timed out',
            'Generating this detailed summary took too long on the server. Please try Short mode or split the lecture into smaller sections.',
          );
        }
        throw new ServiceError(
          502,
          'AI generation failed',
          `Could not generate response from Gemini API: ${message}`,
        );
      }
    }
  }

  throw new ServiceError(
    504,
    'AI service connection failed',
    lastError instanceof Error ? lastError.message : 'Unable to reach Gemini API.',
  );
}

function languageStyleGuidance(targetLanguage: string): string {
  if (targetLanguage === 'Tamil') {
    return (
      "CRITICAL: Write BOTH 'summary_text' (every heading, subheading, paragraph, and bullet) AND EVERY item in 'key_points' in clear, " +
      'natural, grammatically accurate academic Tamil (valid Tamil Unicode ONLY — NEVER return English sentences, and NEVER mix Bengali, Hindi, ' +
      'or Sinhala characters). Translate the EXACT meaning of every definition, process step, comparison, cause-effect link, and example faithfully without distorting or omitting key facts. ' +
      'Keep essential English technical terms ONLY inside parentheses on first mention ' +
      '(e.g., தரவுத்தள இயல்பாக்கம் (Database Normalization)). ' +
      'Preserve all mathematical formulas, equations, code snippets, symbols, and numerical examples verbatim.'
    );
  }
  if (targetLanguage === 'Sinhala') {
    return (
      "CRITICAL: Write BOTH 'summary_text' (every heading, subheading, paragraph, and bullet) AND EVERY item in 'key_points' in clear, " +
      'natural, grammatically accurate academic Sinhala (valid Sinhala Unicode ONLY — NEVER return English sentences, and NEVER mix Tamil, Bengali, ' +
      'or Hindi characters). Translate the EXACT meaning of every definition, process step, comparison, cause-effect link, and example faithfully without distorting or omitting key facts. ' +
      'Keep essential English technical terms ONLY inside parentheses on first mention ' +
      '(e.g., දත්ත සමුදාය සාමාන්‍යකරණය (Database Normalization)). ' +
      'Preserve all mathematical formulas, equations, code snippets, symbols, and numerical examples verbatim.'
    );
  }
  return (
    "CRITICAL: Write BOTH 'summary_text' (every heading, subheading, paragraph, and bullet) AND EVERY item in 'key_points' in Simple English ONLY " +
    '(Latin English alphabet — NEVER return Tamil or Sinhala script sentences). Use clear, direct, student-friendly ' +
    'academic English sentences that preserve the EXACT meaning of every definition, process step, comparison, and example without losing technical precision. Preserve all ' +
    'technical terms, mathematical formulas, equations, symbols, and concrete examples from the lecture verbatim.'
  );
}

export async function generateStructuredSummary(params: {
  lectureText: string;
  sourceLanguage: string;
  targetLanguage: string;
  summaryLength: string;
  includeGlossary: boolean;
}) {
  const { lectureText, sourceLanguage, targetLanguage, summaryLength, includeGlossary } = params;
  const rawChunks = chunkText(lectureText);
  const chunks = groupChunksToMax(rawChunks, MAX_PARALLEL_CHUNKS);
  const deadlineMs = process.env.VERCEL ? Date.now() + 50_000 : undefined;
  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;
  let workingText = lectureText;

  if (chunks.length > 1) {
    const chunkResults = await Promise.all(
      chunks.map((chunk, idx) =>
        generateJson(
          'You are a precise academic lecture analyzer. Read ONLY the provided lecture chunk and extract ' +
            'its actual content without inventing or adding any outside facts. Identify all main topics, ' +
            'subtopics, definitions, formulas/equations, classifications/types, comparisons, and concrete ' +
            'examples present in this chunk. Ignore cover-slide metadata. Return valid JSON only with keys: ' +
            'topics (array of strings), chunk_summary (string), key_points (array of strings), formulas_and_examples (array of strings).',
          `TASK_TYPE: CHUNK_EXTRACT\nSOURCE_LANGUAGE: ${sourceLanguage}\nCHUNK_INDEX: ${idx + 1}/${chunks.length}\nLECTURE_CONTENT:\n${chunk}`,
          CHUNK_EXTRACT_JSON_SCHEMA,
          deadlineMs,
          1400,
          true,
        ),
      ),
    );

    const intermediateNotes: string[] = [];
    for (let idx = 0; idx < chunkResults.length; idx++) {
      const res = chunkResults[idx];
      totalPromptTokens += res.promptTokens;
      totalCompletionTokens += res.completionTokens;
      const chunkTopics = Array.isArray(res.data.topics)
        ? res.data.topics.map(String).filter(Boolean)
        : [];
      const chunkSum = String(res.data.chunk_summary ?? '').trim();
      const chunkPts = Array.isArray(res.data.key_points)
        ? res.data.key_points.map(String).filter(Boolean)
        : [];
      const chunkFx = Array.isArray(res.data.formulas_and_examples)
        ? res.data.formulas_and_examples.map(String).filter(Boolean)
        : [];
      const parts = [`Section ${idx + 1}:`];
      if (chunkTopics.length) parts.push(`Topics: ${chunkTopics.join('; ')}`);
      if (chunkSum) parts.push(chunkSum);
      if (chunkPts.length) parts.push(chunkPts.map((p) => `- ${p}`).join('\n'));
      if (chunkFx.length) parts.push('Formulas & Examples:\n' + chunkFx.map((f) => `- ${f}`).join('\n'));
      intermediateNotes.push(parts.join('\n'));
    }
    workingText = intermediateNotes.join('\n\n');
  }

  const langGuidance = languageStyleGuidance(targetLanguage);
  const lengthInstruction =
    summaryLength === 'short'
      ? 'MODE: SHORT SUMMARY (5 Important Points).\n' +
        "- In 'summary_text': Start with a brief '## Main Topic' (localized in the target language) " +
        "on its own line, followed by a blank line and EXACTLY 5 concise, numbered important points ('1. ' through '5. '), each on its OWN line.\n" +
        '- CRITICAL FORMATTING: Use real newline characters (\\n) between the heading and every point. Never put headings and points on one line.\n' +
        "- In 'key_points': Return EXACTLY 5 concise, high-impact exam revision points spanning the lecture."
      : 'MODE: DETAILED SUMMARY (Concise Topic-Wise Explanation).\n' +
        "- In 'summary_text': Organize the summary TOPIC BY TOPIC using '## ' headings (each on its OWN line followed by a blank line) and concise bullet points ('- ', each starting on its OWN new line) " +
        'covering core definitions, key comparisons, formulas, and examples (keep each bullet crisp and exam-focused — no filler paragraphs).\n' +
        "- CRITICAL FORMATTING: Use real newline characters (\\n) before every '## ' heading and before every '- ' bullet point. Never combine multiple headings or bullets on the same line (even when summarizing continuous audio transcripts).\n" +
        "- In 'key_points': Return 6 to 10 crisp, high-yield exam revision points across every topic.";

  const glossaryInstruction = includeGlossary
    ? "Extract 5 to 8 genuine technical/domain terms that ACTUALLY APPEAR in the lecture into 'glossary' " +
      '(each with term_en, meaning_si in Sinhala Unicode, meaning_ta in Tamil Unicode, and a brief 1-sentence explanation). ' +
      'Exclude generic slide headings, names, and course codes.'
    : "Return 'glossary' as an empty list [].";

  // Single combined request keeps daily API quota usage to 1 call per summary while thinking_level: 'minimal' keeps it fast.
  // Indic Unicode (Tamil/Sinhala) uses ~2.5x more tokens than English; give generous room to avoid mid-JSON truncation.
  const isIndicTarget = targetLanguage === 'Tamil' || targetLanguage === 'Sinhala';
  const summaryMaxTokens =
    summaryLength === 'short' ? (isIndicTarget ? 2800 : 2200) : isIndicTarget ? 5600 : 4096;
  let finalRes = await generateJson(
    'You are LectureMind, a specialized academic study assistant for Sri Lankan university students.\n' +
      `TARGET_LANGUAGE: ${targetLanguage}\n${langGuidance}\n${lengthInstruction}\n${glossaryInstruction}\n` +
      "Return strict valid JSON ONLY with keys: 'summary_text' (string), 'key_points' (array of strings), 'glossary' (array of objects).",
    `TASK_TYPE: SUMMARIZE\nSOURCE_LANGUAGE: ${sourceLanguage}\nTARGET_LANGUAGE: ${targetLanguage}\nSUMMARY_LENGTH: ${summaryLength}\nINCLUDE_GLOSSARY: ${includeGlossary}\nLECTURE_CONTENT:\n${workingText}`,
    SUMMARY_JSON_SCHEMA,
    deadlineMs,
    summaryMaxTokens,
  );

  totalPromptTokens += finalRes.promptTokens;
  totalCompletionTokens += finalRes.completionTokens;

  const initialPoints = Array.isArray(finalRes.data.key_points)
    ? finalRes.data.key_points.map((p) => String(p).trim()).filter(Boolean)
    : [];
  const initialSummaryText = String(finalRes.data.summary_text || '');

  if (
    finalRes.provider === 'gemini' &&
    !matchesSummaryVersionScript(initialSummaryText, initialPoints, targetLanguage) &&
    (!deadlineMs || Date.now() + 18_000 < deadlineMs)
  ) {
    const retryRes = await translateSummaryToLanguage({
      summaryText: initialSummaryText,
      keyPoints: initialPoints,
      targetLanguage,
      summaryLength,
      deadlineMs,
    });
    totalPromptTokens += retryRes.promptTokens;
    totalCompletionTokens += retryRes.completionTokens;
    const retryText = String(retryRes.data.summary_text || '').trim();
    const retryPoints = Array.isArray(retryRes.data.key_points)
      ? retryRes.data.key_points.map((p) => String(p).trim()).filter(Boolean)
      : [];
    if (matchesTargetLanguageScript(retryText, targetLanguage)) {
      finalRes = {
        ...finalRes,
        data: {
          ...finalRes.data,
          summary_text: retryText,
          key_points: retryPoints.length > 0 ? retryPoints : initialPoints,
        },
      };
    }
  }

  const cleanedData: Record<string, unknown> = { ...finalRes.data };
  cleanedData.summary_text = normalizeSummaryMarkdown(String(cleanedData.summary_text || ''));
  let rawPoints = Array.isArray(cleanedData.key_points)
    ? cleanedData.key_points.map((p) => String(p).trim()).filter(Boolean)
    : [];
  if (summaryLength === 'short' && rawPoints.length > 5) rawPoints = rawPoints.slice(0, 5);
  else if (summaryLength === 'medium' && rawPoints.length > 10) rawPoints = rawPoints.slice(0, 10);
  cleanedData.key_points = rawPoints;

  const rawGlossary = finalRes.data.glossary;
  if (includeGlossary && Array.isArray(rawGlossary)) {
    cleanedData.glossary = filterGlossaryItems(
      rawGlossary as Array<Record<string, unknown>>,
      lectureText,
      sourceLanguage === 'English',
    );
  } else {
    cleanedData.glossary = [];
  }

  return {
    data: cleanedData,
    promptTokens: totalPromptTokens,
    completionTokens: totalCompletionTokens,
    modelUsed: finalRes.modelUsed,
    provider: finalRes.provider,
    chunkCount: chunks.length,
  };
}

export async function translateSummaryToLanguage(params: {
  summaryText: string;
  keyPoints: string[];
  targetLanguage: string;
  sourceText?: string | null;
  summaryLength?: string;
  deadlineMs?: number;
}): Promise<LLMResult> {
  const {
    summaryText,
    keyPoints,
    targetLanguage,
    sourceText,
    summaryLength = 'detailed',
    deadlineMs,
  } = params;
  const activeDeadline = deadlineMs ?? (process.env.VERCEL ? Date.now() + 50_000 : undefined);
  const langGuidance = languageStyleGuidance(targetLanguage);
  const isIndicTarget = targetLanguage === 'Tamil' || targetLanguage === 'Sinhala';
  const maxTokens = isIndicTarget ? 4800 : 3400;

  const baseSystemPrompt =
    "You are LectureMind's multilingual academic translator. Translate the provided structured lecture summary " +
    `and EVERY exam revision key point accurately into ${targetLanguage} without dropping facts or altering technical meaning.\n` +
    `1. ${langGuidance}\n` +
    "2. Preserve the EXACT Markdown structure with real newlines (\\n): every '## ' heading on its own line, every numbered or '- ' bullet point on its own line, plus bold terms and formulas.\n" +
    "3. Translate EVERY item in 'key_points' into the same target language — keep the exact same number of points and faithful meaning.\n" +
    '4. Return strict valid JSON ONLY with keys: summary_text (string), key_points (array of strings).';

  const cleanedSummary = String(summaryText || '').trim();
  const fallbackBody = cleanedSummary.length >= 40 ? cleanedSummary : String(sourceText || '').slice(0, 12000).trim();
  const joinedPoints = keyPoints.map((pt, idx) => `${idx + 1}. ${pt}`).join('\n');
  const userPrompt =
    `TASK_TYPE: TRANSLATE_SUMMARY\nTARGET_LANGUAGE: ${targetLanguage}\nSUMMARY_LENGTH: ${summaryLength}\n` +
    `LECTURE_CONTENT:\nSummary:\n${fallbackBody}\n\nKey points:\n${joinedPoints}`;

  let result = await generateJson(
    baseSystemPrompt,
    userPrompt,
    TRANSLATE_JSON_SCHEMA,
    activeDeadline,
    maxTokens,
  );

  if (result.provider !== 'gemini') {
    return result;
  }

  let outText = String(result.data.summary_text || '').trim();
  let outPoints = Array.isArray(result.data.key_points)
    ? result.data.key_points.map((p) => String(p).trim()).filter(Boolean)
    : [];

  if (
    !matchesSummaryVersionScript(outText, outPoints, targetLanguage) &&
    (!activeDeadline || Date.now() + 14_000 < activeDeadline)
  ) {
    const scriptRule =
      targetLanguage === 'Tamil'
        ? 'OUTPUT MUST BE WRITTEN IN TAMIL UNICODE SCRIPT (தமிழ்). Do NOT leave sentences in English or Sinhala.'
        : targetLanguage === 'Sinhala'
          ? 'OUTPUT MUST BE WRITTEN IN SINHALA UNICODE SCRIPT (සිංහල). Do NOT leave sentences in English or Tamil.'
          : 'OUTPUT MUST BE WRITTEN IN CLEAR SIMPLE ENGLISH (Latin script). Do NOT leave sentences in Tamil or Sinhala.';
    const strictPrompt =
      `${baseSystemPrompt}\n` +
      `5. RETRY CORRECTION: Your previous output did not fully match ${targetLanguage}. ${scriptRule}`;
    const retryRes = await generateJson(
      strictPrompt,
      userPrompt,
      TRANSLATE_JSON_SCHEMA,
      activeDeadline,
      maxTokens,
      true,
    );
    const retryText = String(retryRes.data.summary_text || '').trim();
    const retryPoints = Array.isArray(retryRes.data.key_points)
      ? retryRes.data.key_points.map((p) => String(p).trim()).filter(Boolean)
      : [];
    const totalPrompt = result.promptTokens + retryRes.promptTokens;
    const totalCompletion = result.completionTokens + retryRes.completionTokens;

    if (
      matchesSummaryVersionScript(retryText, retryPoints, targetLanguage) ||
      (matchesTargetLanguageScript(retryText, targetLanguage) &&
        !matchesTargetLanguageScript(outText, targetLanguage))
    ) {
      result = {
        ...retryRes,
        data: { summary_text: retryText, key_points: retryPoints.length ? retryPoints : outPoints },
        promptTokens: totalPrompt,
        completionTokens: totalCompletion,
      };
      outText = retryText;
      outPoints = retryPoints.length ? retryPoints : outPoints;
    } else {
      result = {
        ...result,
        promptTokens: totalPrompt,
        completionTokens: totalCompletion,
      };
    }
  }

  if (!matchesTargetLanguageScript(outText, targetLanguage)) {
    throw new ServiceError(
      502,
      'Translation language mismatch',
      `Could not produce a clean ${targetLanguage} translation right now. Please tap ${targetLanguage} again to retry.`,
    );
  }

  return {
    ...result,
    data: {
      summary_text: normalizeSummaryMarkdown(outText),
      key_points: outPoints,
    },
  };
}

export async function translateSinhalaMessageForStudent(sinhalaMessage: string): Promise<LLMResult> {
  const systemPrompt =
    "You are LectureMind's Sinhala-to-Tamil campus communication helper for Tamil-speaking university students. " +
    'Given a Sinhala message from a classmate or lecturer, return strict JSON with:\n' +
    '- tamil_meaning: natural Tamil translation\n' +
    '- suggested_sinhala_reply: polite, natural Sinhala reply\n' +
    '- reply_tamil_pronunciation: how to pronounce the Sinhala reply written clearly in Tamil script.';
  const userPrompt = `TASK_TYPE: HELPER_TRANSLATE\nSINHALA_MESSAGE:\n${sinhalaMessage}`;
  return generateJson(systemPrompt, userPrompt);
}

export async function generatePhrasesForSituation(situation: string): Promise<LLMResult> {
  const systemPrompt =
    'Generate 2 natural, practical university Sinhala phrases for the given student situation. ' +
    "Return JSON only with key 'phrases' containing an array of objects with keys: " +
    'sinhala_phrase, tamil_pronunciation (Tamil script phonetics), tamil_meaning.';
  const userPrompt = `TASK_TYPE: HELPER_PHRASES\nSITUATION: ${situation}`;
  return generateJson(systemPrompt, userPrompt);
}

export async function generateQuickRevisionKit(params: {
  lectureText: string;
  summaryText: string;
  targetLanguage: string;
}): Promise<{ kit: SanitizedQuickRevision; res: LLMResult }> {
  const { lectureText, summaryText, targetLanguage } = params;
  const langGuidance = languageStyleGuidance(targetLanguage);
  const systemPrompt =
    "You are LectureMind's Quick Revision generator for university students.\n" +
    'Generate MCQs, Flashcards, and Short Questions STRICTLY grounded in the provided lecture content.\n' +
    `1. LANGUAGE: ${langGuidance}\n` +
    '2. Return strict valid JSON ONLY with keys:\n' +
    "   - 'mcqs': array of 5 objects { question, options (4 strings), correct_index (0-3), explanation }\n" +
    "   - 'flashcards': array of 6 objects { front, back }\n" +
    "   - 'short_questions': array of 5 objects { question, answer }";
  const userPrompt =
    `TASK_TYPE: QUICK_REVISION\nTARGET_LANGUAGE: ${targetLanguage}\n` +
    `SUMMARY_REFERENCE:\n${summaryText.slice(0, 6000)}\n\nLECTURE_CONTENT:\n${lectureText.slice(0, 28000)}`;

  const activeDeadline = process.env.VERCEL ? Date.now() + 50_000 : undefined;
  const res = await generateJson(systemPrompt, userPrompt, undefined, activeDeadline, 2600);
  return { kit: sanitizeQuickRevisionData(res.data), res };
}

export async function transcribeAudioWithGemini(
  audioBytes: Buffer,
  mimeType: string,
): Promise<{
  transcribedText: string | null;
  message: string;
  errorCode?: 'quota' | 'rate_limit' | 'timeout' | 'too_large' | 'error';
}> {
  const { provider } = getActiveProviderInfo();
  if (provider === 'demo') {
    return {
      transcribedText: null,
      message:
        'Optional audio validated. Configure GEMINI_API_KEY in Settings > Secrets to transcribe audio automatically, or paste/upload notes directly.',
    };
  }

  const isVercel = Boolean(process.env.VERCEL);
  const deadlineMs = Date.now() + (isVercel ? 50_000 : 120_000);
  const audioBase64 = audioBytes.toString('base64');
  const promptText =
    'Transcribe this university lecture audio recording accurately in its spoken language(s) ' +
    '(Sinhala, Tamil, and/or English). Include all spoken explanations and definitions cleanly, ' +
    'and insert clear paragraph breaks between distinct topics. ' +
    'Return only the transcription text without extra commentary.';

  const candidates: Array<{ model: string; useAudioClient: boolean }> = [
    { model: 'gemini-3.5-transcribe', useAudioClient: true },
    { model: FALLBACK_GEMINI_MODEL, useAudioClient: false },
  ];

  let lastError: unknown = null;
  let sawDailyQuota = false;
  let sawRateLimit = false;
  let sawTimeout = false;
  let sawTooLarge = false;

  for (let i = 0; i < candidates.length; i++) {
    const { model, useAudioClient } = candidates[i];
    const remainingMs = deadlineMs - Date.now();
    if (remainingMs < 5_000) {
      sawTimeout = true;
      break;
    }
    const perCallTimeoutMs = Math.max(
      5_000,
      Math.min(remainingMs - 1_000, isVercel ? 28_000 : 60_000),
    );

    try {
      const client = useAudioClient ? getAudioAiClient() : getAiClient();
      const interaction = await client.interactions.create(
        {
          model,
          input: [
            {
              type: 'audio',
              data: audioBase64,
              mime_type: mimeType,
            },
            {
              type: 'text',
              text: promptText,
            },
          ],
          store: false,
        },
        {
          timeout: perCallTimeoutMs,
          maxRetries: 0,
        },
      );
      const txt = (interaction.output_text || '').trim();
      if (txt) {
        return { transcribedText: txt, message: 'Full audio transcribed successfully.' };
      }
      return {
        transcribedText: null,
        message: 'Audio validated, but transcription returned no text.',
      };
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const isTooLarge =
        status === 413 || /too large|payload.*too large|exceeds.*size|body.*limit/i.test(message);
      const isDailyQuota =
        status === 429 && /per day|daily|requests per day/i.test(message);
      const isRateLimit =
        status === 429 || /rate limit|resource exhausted|too many requests/i.test(message);
      const isTimeout = /timed? out|timeout|aborted/i.test(message);

      if (isTooLarge) {
        sawTooLarge = true;
        break;
      }
      if (isDailyQuota) {
        sawDailyQuota = true;
        continue;
      }
      if (isRateLimit) {
        sawRateLimit = true;
        continue;
      }
      if (isTimeout) {
        sawTimeout = true;
        continue;
      }
      if (status >= 500 && i < candidates.length - 1) {
        continue;
      }
      break;
    }
  }

  if (sawTooLarge) {
    return {
      transcribedText: null,
      errorCode: 'too_large',
      message:
        'This audio clip is too large to transcribe in one request. Please try a shorter recording.',
    };
  }
  if (sawDailyQuota && !sawRateLimit) {
    return {
      transcribedText: null,
      errorCode: 'quota',
      message:
        'Daily Gemini API quota reached for audio transcription. Please retry after quota resets or use a key with higher quota.',
    };
  }
  if (sawRateLimit) {
    return {
      transcribedText: null,
      errorCode: 'rate_limit',
      message:
        'Temporary Gemini rate limit reached while transcribing. Please wait a moment and retry.',
    };
  }
  if (sawTimeout) {
    return {
      transcribedText: null,
      errorCode: 'timeout',
      message: 'Audio transcription timed out for this clip. Please retry in a moment.',
    };
  }
  const finalMsg = lastError instanceof Error ? lastError.message : String(lastError || 'Unknown error');
  return {
    transcribedText: null,
    errorCode: 'error',
    message: `Audio validated, but transcription could not complete: ${finalMsg}`,
  };
}

export async function extractTextFromImageWithGemini(
  imageBytes: Buffer,
  mimeType: string,
): Promise<{
  extractedText: string;
  modelUsed: string;
  promptTokens: number;
  completionTokens: number;
}> {
  const { provider } = getActiveProviderInfo();
  if (provider === 'demo') {
    throw new ServiceError(
      503,
      'Image OCR unavailable',
      'Image text extraction requires GEMINI_API_KEY to be configured on the server.',
    );
  }

  const ai = getAiClient();
  const isVercel = Boolean(process.env.VERCEL);
  const deadlineMs = Date.now() + (isVercel ? 48_000 : 90_000);
  const imageBase64 = imageBytes.toString('base64');
  const promptText =
    'Extract ALL readable lecture text from this image accurately, whether printed, typed, slide-based, whiteboard, or handwritten. ' +
    'Preserve the original language(s) (Tamil, Sinhala, and/or English) exactly without translating or summarizing. ' +
    'Keep headings, bullet points, numbered lists, formulas, labels, and tables neatly structured as plain text or simple Markdown. ' +
    'Return ONLY the extracted text without introductory phrases or commentary. If there is no readable text, return an empty string.';

  const candidateModels = [PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL];
  let lastError: unknown = null;
  let sawDailyQuota = false;
  let sawRateLimit = false;
  let sawTimeout = false;

  for (let i = 0; i < candidateModels.length; i++) {
    const activeModel = candidateModels[i];
    const remainingMs = deadlineMs - Date.now();
    if (remainingMs < 5_000) {
      sawTimeout = true;
      break;
    }
    const perCallTimeoutMs = Math.max(
      5_000,
      Math.min(remainingMs - 1_000, isVercel ? 26_000 : 50_000),
    );

    try {
      const interaction = await ai.interactions.create(
        {
          model: activeModel,
          input: [
            {
              type: 'image',
              data: imageBase64,
              mime_type: mimeType,
            },
            {
              type: 'text',
              text: promptText,
            },
          ],
          generation_config: {
            thinking_level: 'minimal',
            max_output_tokens: 4096,
          },
          store: false,
        },
        {
          timeout: perCallTimeoutMs,
          maxRetries: 0,
        },
      );

      const extractedText = (interaction.output_text || '').trim();
      const usage = (interaction as unknown as { usage?: Record<string, number> }).usage;
      const promptTokens = Number(
        usage?.total_input_tokens ?? usage?.input_tokens ?? Math.max(100, Math.floor(imageBytes.length / 600)),
      );
      const completionTokens = Number(
        usage?.total_output_tokens ??
          usage?.output_tokens ??
          Math.max(10, Math.floor(extractedText.length / 4)),
      );
      return {
        extractedText,
        modelUsed: activeModel,
        promptTokens,
        completionTokens,
      };
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const isDailyQuota = status === 429 && /per day|daily|requests per day/i.test(message);
      const isRateLimit =
        status === 429 || /rate limit|resource exhausted|too many requests/i.test(message);
      const isTimeout = /timed? out|timeout|aborted/i.test(message);

      if (isDailyQuota) {
        sawDailyQuota = true;
        continue;
      }
      if (isRateLimit) {
        sawRateLimit = true;
        continue;
      }
      if (isTimeout) {
        sawTimeout = true;
        continue;
      }
      if (status >= 500 && i < candidateModels.length - 1) {
        continue;
      }
      break;
    }
  }

  if (sawDailyQuota && !sawRateLimit) {
    throw new ServiceError(
      429,
      'Daily OCR quota reached',
      'Daily Gemini API quota reached for image text extraction. Please try again after the quota resets or paste the notes directly.',
    );
  }
  if (sawRateLimit) {
    throw new ServiceError(
      429,
      'Temporary OCR rate limit',
      'Image text extraction is temporarily rate limited. Please wait a moment and retry.',
    );
  }
  if (sawTimeout) {
    throw new ServiceError(
      504,
      'Image OCR timed out',
      'Reading this image took too long. Please try a smaller or clearer image.',
    );
  }
  const finalMsg = lastError instanceof Error ? lastError.message : String(lastError || 'Unknown error');
  throw new ServiceError(
    502,
    'Image text extraction failed',
    `Could not read text from this image: ${finalMsg}`,
  );
}

