import crypto from 'node:crypto';
import { extractGroundedGlossaryTerms } from './glossaryKb.ts';

export const CHUNK_MAX_CHARS = 24000;

export function isUniversityEmail(email: string): boolean {
  const normalized = String(email || '').trim().toLowerCase();
  const atIndex = normalized.indexOf('@');
  if (atIndex <= 0 || atIndex !== normalized.lastIndexOf('@')) return false;
  const domain = normalized.slice(atIndex + 1);
  if (!domain || !domain.includes('.')) return false;
  return domain === 'stu.vau.ac.lk' || domain.endsWith('.ac.lk');
}

export function detectSourceLanguage(text: string): 'Sinhala' | 'Tamil' | 'English' {
  if (!text) return 'English';
  const sinhalaChars = (text.match(/[\u0D80-\u0DFF]/g) || []).length;
  const tamilChars = (text.match(/[\u0B80-\u0BFF]/g) || []).length;
  const latinChars = (text.match(/[A-Za-z]/g) || []).length;
  const total = sinhalaChars + tamilChars + latinChars;
  if (total === 0) return 'English';

  const siRatio = sinhalaChars / total;
  const taRatio = tamilChars / total;

  if (sinhalaChars >= 15 && siRatio >= 0.15 && sinhalaChars >= tamilChars) {
    return 'Sinhala';
  }
  if (tamilChars >= 15 && taRatio >= 0.15 && tamilChars > sinhalaChars) {
    return 'Tamil';
  }
  if (sinhalaChars > latinChars && sinhalaChars >= tamilChars) {
    return 'Sinhala';
  }
  if (tamilChars > latinChars && tamilChars > sinhalaChars) {
    return 'Tamil';
  }
  return 'English';
}

export function matchesTargetLanguageScript(text: string, targetLanguage: string): boolean {
  const sample = String(text || '').trim();
  if (!sample) return false;
  const sinhalaChars = (sample.match(/[\u0D80-\u0DFF]/g) || []).length;
  const tamilChars = (sample.match(/[\u0B80-\u0BFF]/g) || []).length;
  const latinChars = (sample.match(/[A-Za-z]/g) || []).length;

  if (targetLanguage === 'Simple English' || targetLanguage === 'English') {
    const nonLatinIndic = sinhalaChars + tamilChars;
    if (latinChars < 10) return false;
    // Allow occasional quoted terms, but require clear English dominance.
    return nonLatinIndic === 0 || latinChars / (latinChars + nonLatinIndic) >= 0.78;
  }
  const regex =
    targetLanguage === 'Tamil'
      ? /[\u0B80-\u0BFF]/g
      : targetLanguage === 'Sinhala'
        ? /[\u0D80-\u0DFF]/g
        : null;
  if (!regex) return true;
  const targetChars = (sample.match(regex) || []).length;
  const otherIndicChars = targetLanguage === 'Tamil' ? sinhalaChars : tamilChars;
  if (targetChars < 12) return false;
  // Reject cross-script contamination (e.g., Sinhala returned for Tamil or vice versa).
  if (otherIndicChars > targetChars * 0.25) return false;
  // Allow English technical terms in parentheses, but require substantial target-script coverage.
  return targetChars / (targetChars + latinChars) >= 0.25 || targetChars >= latinChars * 0.4;
}

export function matchesSummaryVersionScript(
  summaryText: string,
  keyPoints: string[],
  targetLanguage: string,
): boolean {
  if (!matchesTargetLanguageScript(summaryText, targetLanguage)) return false;
  const nonEmptyPoints = (keyPoints || []).map((p) => String(p || '').trim()).filter(Boolean);
  if (nonEmptyPoints.length === 0) return true;
  const combinedPoints = nonEmptyPoints.join(' ');
  return matchesTargetLanguageScript(combinedPoints, targetLanguage);
}

export function computeContentHash(text: string): string {
  return crypto.createHash('sha256').update(text.trim(), 'utf8').digest('hex');
}

export function chunkText(text: string, maxChars = CHUNK_MAX_CHARS): string[] {
  const cleaned = text.trim();
  if (cleaned.length <= maxChars) return [cleaned];

  const paragraphs = cleaned
    .split('\n\n')
    .map((p) => p.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  let current = '';

  for (const para of paragraphs) {
    if (para.length > maxChars) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      for (let i = 0; i < para.length; i += maxChars) {
        chunks.push(para.slice(i, i + maxChars).trim());
      }
      continue;
    }
    if (current.length + para.length + 2 <= maxChars) {
      current = current ? `${current}\n\n${para}` : para;
    } else {
      chunks.push(current.trim());
      current = para;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [cleaned.slice(0, maxChars)];
}

export function estimateProcessingCost(
  text: string,
  summaryLength: string,
  includeGlossary: boolean,
  provider = 'demo',
  model = 'demo-offline-v1',
) {
  const chunks = chunkText(text);
  const inputTokens = Math.max(1, Math.ceil(text.length / 4));
  let outputTokens =
    summaryLength === 'short' ? 450 : summaryLength === 'medium' ? 750 : 1200;
  if (includeGlossary) outputTokens += 260;
  if (chunks.length > 1) outputTokens += chunks.length * 200;

  const costUsd = (inputTokens / 1_000_000) * 0.1 + (outputTokens / 1_000_000) * 0.4;
  return {
    estimated_chunks: chunks.length,
    estimated_input_tokens: inputTokens,
    estimated_output_tokens: outputTokens,
    estimated_cost_usd: Number(costUsd.toFixed(6)),
    provider,
    model,
  };
}

const BULLET_PREFIX_RE =
  /^[\u00b7\u2022\u2023\u25e6\u2043\u2219\u25aa\u25ab\u25cf\u25cb\u25a0\u25a1\uf0b7\uf0a7\uf0d8\uf0fc\u27a2\u27a4\u2794❖➢➔•●▪◦]+\s*/;
const PAGE_NUMBER_LINE_RE = /^(?:(?:page|slide)\s*)?\d{1,4}(?:\s*(?:\/|of)\s*\d{1,4})?$/i;

export function cleanSinglePageText(rawText: string): string {
  if (!rawText) return '';
  let text = rawText.normalize('NFC').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\0/g, '');
  text = text.replace(/([A-Za-z]{2,})-\n([a-z]{2,})/g, '$1$2');
  const cleanedLines: string[] = [];

  for (const line of text.split('\n')) {
    let ln = line.replace(/[ \t]+/g, ' ').trim();
    if (!ln) {
      if (cleanedLines.length > 0 && cleanedLines[cleanedLines.length - 1] !== '') {
        cleanedLines.push('');
      }
      continue;
    }
    if (PAGE_NUMBER_LINE_RE.test(ln)) continue;
    ln = ln.replace(BULLET_PREFIX_RE, '- ');
    cleanedLines.push(ln);
  }
  return cleanedLines.join('\n').trim();
}

export interface PageSectionInput {
  pageNum: number;
  text: string;
  usedOcr: boolean;
}

export function stripRepeatedHeadersFooters(pages: PageSectionInput[]): PageSectionInput[] {
  if (pages.length < 4) return pages;
  const counts = new Map<string, number>();
  for (const page of pages) {
    const uniqueLines = new Set(
      page.text
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
    );
    for (const ln of uniqueLines) {
      if (ln.length <= 95 && !ln.startsWith('- ')) {
        counts.set(ln, (counts.get(ln) ?? 0) + 1);
      }
    }
  }
  const threshold = Math.max(3, Math.floor(pages.length * 0.4));
  const boilerplate = new Set<string>();
  for (const [ln, count] of counts.entries()) {
    if (count >= threshold) boilerplate.add(ln);
  }
  if (boilerplate.size === 0) return pages;

  return pages.map((page) => ({
    ...page,
    text: page.text
      .split('\n')
      .filter((ln) => !boilerplate.has(ln.trim()))
      .join('\n')
      .trim(),
  }));
}

export function assemblePageSections(pages: PageSectionInput[]): {
  assembled: string;
  pagesWithText: number;
} {
  const filtered = stripRepeatedHeadersFooters(pages);
  const sections: string[] = [];
  let pagesWithText = 0;
  for (const page of filtered) {
    if (!page.text) continue;
    const header = `--- Slide/Page ${page.pageNum}${page.usedOcr ? ' (OCR) ---' : ' ---'}`;
    sections.push(`${header}\n${page.text}`);
    if (page.text.replace(/\s+/g, '').length >= 15) {
      pagesWithText += 1;
    }
  }
  return {
    assembled: sections.join('\n\n').trim(),
    pagesWithText,
  };
}

function isMetadataOnly(text: string): boolean {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const contentLines: string[] = [];
  for (const ln of lines) {
    const low = ln.toLowerCase();
    if (ln.startsWith('--- ') && ln.endsWith(' ---')) continue;
    if (/^(chapter|lecture|unit|week|slide)\s*\d*$/.test(low)) continue;
    if (/^[a-z]{2,6}\s*\d{3,4}/.test(low)) continue;
    if (/^(dr|prof|mr|mrs|ms|miss)\b/.test(low) && (low.includes('lecturer') || low.includes('university') || low.includes('|'))) {
      continue;
    }
    if (ln.split(/\s+/).length >= 5) contentLines.push(ln);
  }
  return contentLines.length < 2;
}

export function analyzeTextDensity(
  text: string,
  pageCount: number,
  pagesWithText: number,
): { wordCount: number; isLowText: boolean; warning: string | null } {
  const words = text.match(/\S+/g) || [];
  const wordCount = words.length;
  const charCount = text.trim().length;
  const avgCharsPerPage = charCount / Math.max(1, pageCount);
  const isLowText =
    wordCount < 40 ||
    charCount < 220 ||
    isMetadataOnly(text) ||
    (pageCount >= 3 && (pagesWithText / pageCount < 0.4 || avgCharsPerPage < 55));

  const warning = isLowText
    ? `Very little lecture content could be extracted (${wordCount} words across ${pagesWithText} of ${pageCount} pages — mostly title/header lines or scanned slides). Please paste your lecture text below or upload a text-based PDF/DOCX/notes instead of generating a sparse summary.`
    : null;

  return { wordCount, isLowText, warning };
}

export function calculateSusScore(answers: number[]): number {
  let total = 0;
  answers.forEach((val, idx) => {
    total += idx % 2 === 0 ? val - 1 : 5 - val;
  });
  return Number((total * 2.5).toFixed(2));
}

export interface SanitizedQuickRevision {
  mcqs: Array<{
    question: string;
    options: string[];
    correct_index: number;
    explanation: string | null;
  }>;
  flashcards: Array<{ front: string; back: string }>;
  short_questions: Array<{ question: string; answer: string }>;
}

export function sanitizeQuickRevisionData(rawData: Record<string, unknown>): SanitizedQuickRevision {
  const mcqs: SanitizedQuickRevision['mcqs'] = [];
  const rawMcqs = Array.isArray(rawData.mcqs) ? rawData.mcqs : [];
  for (const item of rawMcqs) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const q = String(rec.question ?? '').trim();
    const opts = Array.isArray(rec.options)
      ? rec.options.map((o) => String(o ?? '').trim()).filter(Boolean).slice(0, 4)
      : [];
    if (!q || opts.length < 2) continue;
    let idx = Number.parseInt(String(rec.correct_index ?? 0), 10);
    if (!Number.isFinite(idx) || idx < 0 || idx >= opts.length) idx = 0;
    const exp = String(rec.explanation ?? '').trim() || null;
    mcqs.push({ question: q, options: opts, correct_index: idx, explanation: exp });
  }

  const flashcards: SanitizedQuickRevision['flashcards'] = [];
  const rawCards = Array.isArray(rawData.flashcards) ? rawData.flashcards : [];
  for (const item of rawCards) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const front = String(rec.front ?? '').trim();
    const back = String(rec.back ?? '').trim();
    if (front && back) flashcards.push({ front, back });
  }

  const short_questions: SanitizedQuickRevision['short_questions'] = [];
  const rawSq = Array.isArray(rawData.short_questions) ? rawData.short_questions : [];
  for (const item of rawSq) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const question = String(rec.question ?? '').trim();
    const answer = String(rec.answer ?? '').trim();
    if (question && answer) short_questions.push({ question, answer });
  }

  return {
    mcqs: mcqs.slice(0, 8),
    flashcards: flashcards.slice(0, 8),
    short_questions: short_questions.slice(0, 8),
  };
}

export interface LLMResult {
  data: Record<string, unknown>;
  promptTokens: number;
  completionTokens: number;
  modelUsed: string;
  provider: string;
}

function isNoiseLine(raw: string): boolean {
  const line = raw.trim().replace(/^[●•\-*\s]+/, '');
  if (line.length < 12) return true;
  const low = line.toLowerCase();
  if (line.startsWith('--- ') && line.endsWith(' ---')) return true;
  if (/^(chapter|lecture|unit|week|slide)\s*\d*$/.test(low)) return true;
  if (/^[a-z]{2,6}\s*\d{3,4}/.test(low)) return true;
  if (/^(dr|prof|mr|mrs|ms|miss)\b/.test(low) && (low.includes('lecturer') || low.includes('university') || low.includes('|'))) {
    return true;
  }
  if (low.startsWith('course code:') || low.startsWith('credit value:') || low.startsWith('theory:')) {
    return true;
  }
  return false;
}

function extractSectionConcepts(textBlock: string, perSectionLimit = 3): string[] {
  const rawSections = textBlock.split(/(?=^--- Slide\/Page \d+|^## |^Section \d+:)/m);
  const concepts: string[] = [];
  for (const sec of rawSections) {
    const lines = sec
      .split('\n')
      .map((ln) => ln.trim().replace(/^[●•\-*#\s]+/, '').trim())
      .filter((ln) => ln && !isNoiseLine(ln));
    if (lines.length === 0) continue;
    const secText = lines.join(' ');
    const secSentences = secText
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 16);
    if (secSentences.length > 0) {
      for (const sent of secSentences.slice(0, perSectionLimit)) {
        if (!concepts.includes(sent)) concepts.push(sent);
      }
    } else if (secText.length > 16 && !concepts.includes(secText)) {
      concepts.push(secText);
    }
  }
  return concepts;
}

export function demoGenerateJson(userPrompt: string): LLMResult {
  const taskMatch = /TASK_TYPE:\s*(\w+)/.exec(userPrompt);
  const taskType = taskMatch ? taskMatch[1] : 'SUMMARIZE';
  const langMatch = /TARGET_LANGUAGE:\s*([^\n]+)/.exec(userPrompt);
  const targetLang = langMatch ? langMatch[1].trim() : 'Tamil';
  const promptTokens = Math.max(50, Math.floor(userPrompt.length / 4));
  const completionTokens = 240;

  if (taskType === 'CHUNK_EXTRACT') {
    const bodyMatch = /LECTURE_CONTENT:\s*([\s\S]*)$/.exec(userPrompt);
    const content = bodyMatch ? bodyMatch[1].trim() : userPrompt;
    let chunkConcepts = extractSectionConcepts(content, 4);
    if (chunkConcepts.length === 0) {
      chunkConcepts = content
        .split(/[.\n!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 15);
    }
    return {
      data: {
        topics: chunkConcepts.slice(0, 3),
        chunk_summary: chunkConcepts.slice(0, 4).join(' ') || content.slice(0, 320),
        key_points: chunkConcepts.length > 0 ? chunkConcepts : [content.slice(0, 200)],
        formulas_and_examples: [],
      },
      promptTokens,
      completionTokens,
      modelUsed: 'demo-offline-v1',
      provider: 'demo',
    };
  }

  if (taskType === 'HELPER_TRANSLATE') {
    const msgMatch = /SINHALA_MESSAGE:\s*([\s\S]*)$/.exec(userPrompt);
    const msg = msgMatch ? msgMatch[1].trim() : '';
    const lower = msg.toLowerCase();
    let data: Record<string, string>;
    if (lower.includes('assignment') || lower.includes('submit')) {
      data = {
        tamil_meaning: 'நாளை assignment-ஐ எத்தனை மணிக்கு சமர்ப்பிக்க வேண்டும்?',
        suggested_sinhala_reply: 'මට හරියටම දන්නේ නැහැ, බලලා කියන්නම්.',
        reply_tamil_pronunciation: 'மட ஹரியடம தன்னே நெஹெ, பலலா கியன்னம்.',
      };
    } else if (lower.includes('notes')) {
      data = {
        tamil_meaning: 'இன்றைய lecture notes எனக்கு அனுப்ப முடியுமா?',
        suggested_sinhala_reply: 'ඔව්, මම ටිකකින් එවන්නම්.',
        reply_tamil_pronunciation: 'ஒவ், மம டிககின் எவன்னம்.',
      };
    } else if (lower.includes('තේරුණේ නැහැ')) {
      data = {
        tamil_meaning: 'எனக்கு இது புரியவில்லை — தயவுசெய்து மீண்டும் விளக்க முடியுமா?',
        suggested_sinhala_reply: 'අපි මේක එකට බලමුද?',
        reply_tamil_pronunciation: 'அபி மேக எகட பலமுத?',
      };
    } else {
      data = {
        tamil_meaning: `சக மாணவர் செய்தியின் தமிழ் பொருள்: "${msg}" (இதை LMS / வகுப்பு குறிப்புகளுடன் சரிபார்க்கவும்).`,
        suggested_sinhala_reply: 'හරි, මම ඒක බලලා කියන්නම්.',
        reply_tamil_pronunciation: 'ஹரி, மம ஏக பலலா கியன்னம்.',
      };
    }
    return {
      data,
      promptTokens,
      completionTokens: 120,
      modelUsed: 'demo-offline-v1',
      provider: 'demo',
    };
  }

  if (taskType === 'HELPER_PHRASES') {
    const sitMatch = /SITUATION:\s*([^\n]+)/.exec(userPrompt);
    const sit = sitMatch ? sitMatch[1].trim() : 'Everyday';
    return {
      data: {
        phrases: [
          {
            sinhala_phrase: 'මට මේ කොටස ආපහු පැහැදිලි කරන්න පුළුවන්ද?',
            tamil_pronunciation: 'மட மே கொடச ஆபஹு பெஹெதிலி கரன்ன புளுவன்த?',
            tamil_meaning: `(${sit}) இந்தப் பகுதியை எனக்கு மீண்டும் விளக்க முடியுமா?`,
          },
          {
            sinhala_phrase: 'අපි මේක එකට බලමුද?',
            tamil_pronunciation: 'அபி மேக எகட பலமுத?',
            tamil_meaning: `(${sit}) நாம் இதை ஒன்றாகப் பார்க்கலாமா?`,
          },
        ],
      },
      promptTokens,
      completionTokens: 140,
      modelUsed: 'demo-offline-v1',
      provider: 'demo',
    };
  }

  if (taskType === 'QUICK_REVISION') {
    const bodyMatch = /LECTURE_CONTENT:\s*([\s\S]*)$/.exec(userPrompt);
    const content = bodyMatch ? bodyMatch[1].trim() : userPrompt;
    let concepts = extractSectionConcepts(content, 3);
    if (concepts.length === 0) {
      concepts = content
        .split(/[.\n!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 16);
    }
    if (concepts.length === 0) concepts = [content.slice(0, 180)];
    const terms = extractGroundedGlossaryTerms(content, 6);
    const mcqs = concepts.slice(0, 5).map((concept, idx) => ({
      question: `(${targetLang}) Which statement accurately reflects concept ${idx + 1} from this lecture?`,
      options: [
        concept.slice(0, 140),
        'It is unrelated to the lecture syllabus.',
        'It replaces all hardware components automatically.',
        'None of the lecture notes mention this topic.',
      ],
      correct_index: 0,
      explanation: `Directly stated in the lecture: ${concept.slice(0, 120)}`,
    }));

    const flashcards =
      terms.length >= 3
        ? terms.map((t) => ({
            front: t.term_en,
            back:
              targetLang === 'Tamil'
                ? t.meaning_ta
                : targetLang === 'Sinhala'
                  ? t.meaning_si
                  : t.explanation,
          }))
        : [
            ...terms.map((t) => ({
              front: t.term_en,
              back:
                targetLang === 'Tamil'
                  ? t.meaning_ta
                  : targetLang === 'Sinhala'
                    ? t.meaning_si
                    : t.explanation,
            })),
            ...concepts.slice(0, 4).map((c, idx) => ({
              front: `Key Concept ${idx + 1}`,
              back: c.slice(0, 180),
            })),
          ];

    const short_questions = concepts.slice(0, 5).map((concept, idx) => ({
      question: `Briefly explain concept ${idx + 1} covered in this lecture.`,
      answer: concept.slice(0, 220),
    }));

    return {
      data: {
        mcqs,
        flashcards: flashcards.slice(0, 6),
        short_questions,
      },
      promptTokens,
      completionTokens: 260,
      modelUsed: 'demo-offline-v1',
      provider: 'demo',
    };
  }

  // SUMMARIZE or TRANSLATE_SUMMARY
  const origMatch = /ORIGINAL_SOURCE:\s*([\s\S]*)$/.exec(userPrompt);
  const bodyMatch = /LECTURE_CONTENT:\s*([\s\S]*)$/.exec(userPrompt);
  const content = origMatch
    ? origMatch[1].trim()
    : bodyMatch
      ? bodyMatch[1].trim()
      : userPrompt;

  const lengthMatch = /SUMMARY_LENGTH:\s*(\w+)/i.exec(userPrompt);
  const lengthMode = lengthMatch ? lengthMatch[1].toLowerCase() : 'detailed';
  const isShort = lengthMode === 'short' || userPrompt.slice(0, 250).toLowerCase().includes('short');
  const isMedium = lengthMode === 'medium';

  let sectionCandidates = extractSectionConcepts(content, isShort ? 2 : isMedium ? 3 : 4);
  if (sectionCandidates.length === 0) {
    const meaningfulLines = content
      .split('\n')
      .map((ln) => ln.trim().replace(/^[●•\-*\s]+/, ''))
      .filter((ln) => ln && !isNoiseLine(ln));
    const cleanedBody = meaningfulLines.length > 0 ? meaningfulLines.join(' ') : content;
    sectionCandidates = cleanedBody
      .split(/[.\n!?]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 16);
    if (sectionCandidates.length === 0) sectionCandidates = [cleanedBody.slice(0, 220)];
  }

  const maxPoints = isShort ? 5 : isMedium ? 12 : 40;
  let topPoints: string[];
  if (sectionCandidates.length > maxPoints) {
    const step = sectionCandidates.length / maxPoints;
    topPoints = Array.from({ length: maxPoints }, (_, i) => sectionCandidates[Math.floor(i * step)]);
  } else {
    topPoints = sectionCandidates;
  }

  let summarySlice: string[];
  if (isShort) {
    const summaryCount = Math.min(topPoints.length, 6);
    const step = topPoints.length / summaryCount;
    summarySlice = Array.from({ length: summaryCount }, (_, i) => topPoints[Math.floor(i * step)]);
  } else {
    summarySlice = topPoints.slice(0, 24);
  }

  const glossary = extractGroundedGlossaryTerms(content, 12);
  let summaryText: string;
  let keyPoints: string[];

  if (targetLang === 'Tamil') {
    summaryText = isShort
      ? `## முக்கிய தலைப்பு\n\nஇந்த விரிவுரைக் குறிப்புகளின் சுருக்கம்:\n\n${summarySlice
          .slice(0, 5)
          .map((pt, i) => `${i + 1}. ${pt}`)
          .join('\n')}`
      : `## 1. முக்கிய தலைப்பு\n\nஇந்த விரிவுரைக் குறிப்புகளின் முழுமையான சுருக்கம்: அனைத்துப் பகுதிகளிலும் உள்ள முக்கிய கோட்பாடுகள், வரையறைகள், செயல்முறைகள் மற்றும் உதாரணங்கள் கீழே தொகுக்கப்பட்டுள்ளன.\n\n## 2. முக்கிய கருத்துகள்\n\n${summarySlice
          .map((pt) => `- ${pt}`)
          .join('\n')}`;
    keyPoints = topPoints.slice(0, isShort ? 5 : 12).map((pt, i) => `முக்கிய கருத்து ${i + 1}: ${pt}`);
  } else if (targetLang === 'Sinhala') {
    summaryText = isShort
      ? `## ප්‍රධාන මාතෘකාව\n\nමෙම දේශන සටහන්වල සාරාංශය:\n\n${summarySlice
          .slice(0, 5)
          .map((pt, i) => `${i + 1}. ${pt}`)
          .join('\n')}`
      : `## 1. ප්‍රධාන මාතෘකාව\n\nමෙම දේශන සටහන්වල සම්පූර්ණ සාරාංශය: සියලුම කොටස්වල ප්‍රධාන සංකල්ප, නිර්වචන, ක්‍රියාවලි සහ උදාහරණ පහත පරිදි සංවිධානය කර ඇත.\n\n## 2. ප්‍රධාන කරුණු\n\n${summarySlice
          .map((pt) => `- ${pt}`)
          .join('\n')}`;
    keyPoints = topPoints.slice(0, isShort ? 5 : 12).map((pt, i) => `ප්‍රධාන කරුණ ${i + 1}: ${pt}`);
  } else {
    summaryText = isShort
      ? `## Main Topic\n\nConcise revision overview of the uploaded lecture:\n\n${summarySlice
          .slice(0, 5)
          .map((pt, i) => `${i + 1}. ${pt}`)
          .join('\n')}`
      : `## 1. Main Topic\n\nComplete Revision Summary: Key concepts, definitions, processes, and examples from across all lecture sections are organized clearly below.\n\n## 2. Key Points\n\n${summarySlice
          .map((pt) => `- ${pt}`)
          .join('\n')}`;
    keyPoints = topPoints.slice(0, isShort ? 5 : 12).map((pt, i) => `Key concept ${i + 1}: ${pt}`);
  }

  return {
    data: {
      summary_text: summaryText,
      key_points: keyPoints,
      glossary,
    },
    promptTokens,
    completionTokens,
    modelUsed: 'demo-offline-v1',
    provider: 'demo',
  };
}

export interface DashboardLectureRow {
  id: number;
  title: string;
  subject: string;
  createdAt: Date | string;
}

export interface DashboardSummaryRow {
  id: number;
  lectureId: number;
  summaryLength: string;
  isSavedToLibrary: boolean;
  createdAt: Date | string;
}

export interface DashboardSummaryLangRow {
  summaryId: number;
  targetLanguage: string;
  createdAt: Date | string;
}

export interface DashboardRevisionRow {
  summaryId: number;
  targetLanguage: string;
  createdAt: Date | string;
}

export interface DashboardGlossaryRow {
  lectureId: number;
}

export interface DashboardCommRow {
  id: number;
  sinhalaInput: string;
  createdAt: Date | string;
}

export interface DashboardActivityItem {
  id: string;
  type: 'lecture' | 'summary' | 'revision' | 'helper';
  title: string;
  subtitle: string;
  timestamp: string;
  href: string;
}

export interface DashboardStats {
  totals: {
    lectures: number;
    summaries: number;
    saved_summaries: number;
    glossary_terms: number;
    quick_revisions: number;
    helper_translations: number;
  };
  by_language: {
    Tamil: number;
    Sinhala: number;
    'Simple English': number;
  };
  by_length: {
    short: number;
    detailed: number;
  };
  top_subjects: Array<{ subject: string; count: number }>;
  recent_activity: DashboardActivityItem[];
}

function toTimestampIso(value: Date | string): string {
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

function toEpochMs(value: Date | string): number {
  const ms = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

export function buildDashboardStats(input: {
  lectures: DashboardLectureRow[];
  summaries: DashboardSummaryRow[];
  summaryLanguages: DashboardSummaryLangRow[];
  quickRevisions: DashboardRevisionRow[];
  glossaryTerms: DashboardGlossaryRow[];
  commTranslations: DashboardCommRow[];
}): DashboardStats {
  const byLanguage: DashboardStats['by_language'] = {
    Tamil: 0,
    Sinhala: 0,
    'Simple English': 0,
  };
  const seenLangPairs = new Set<string>();
  const summaryLangsBySummary = new Map<number, DashboardSummaryLangRow[]>();

  for (const row of input.summaryLanguages) {
    const lang = row.targetLanguage;
    const key = `${row.summaryId}:${lang}`;
    if (!seenLangPairs.has(key)) {
      seenLangPairs.add(key);
      if (lang === 'Tamil' || lang === 'Sinhala' || lang === 'Simple English') {
        byLanguage[lang] += 1;
      }
    }
    const list = summaryLangsBySummary.get(row.summaryId) ?? [];
    list.push(row);
    summaryLangsBySummary.set(row.summaryId, list);
  }

  const byLength: DashboardStats['by_length'] = { short: 0, detailed: 0 };
  let savedSummaries = 0;
  const latestSummaryByLecture = new Map<number, DashboardSummaryRow>();
  const summaryById = new Map<number, DashboardSummaryRow>();

  for (const s of input.summaries) {
    summaryById.set(s.id, s);
    if (s.summaryLength === 'short') {
      byLength.short += 1;
    } else {
      byLength.detailed += 1;
    }
    if (s.isSavedToLibrary) savedSummaries += 1;
    const existing = latestSummaryByLecture.get(s.lectureId);
    if (!existing || s.id > existing.id) {
      latestSummaryByLecture.set(s.lectureId, s);
    }
  }

  const lectureById = new Map<number, DashboardLectureRow>();
  const subjectCounts = new Map<string, number>();
  for (const lec of input.lectures) {
    lectureById.set(lec.id, lec);
    const subj = (lec.subject || '').trim() || 'General Studies';
    subjectCounts.set(subj, (subjectCounts.get(subj) ?? 0) + 1);
  }

  const topSubjects = Array.from(subjectCounts.entries())
    .map(([subject, count]) => ({ subject, count }))
    .sort((a, b) => b.count - a.count || a.subject.localeCompare(b.subject))
    .slice(0, 5);

  const activityWithMs: Array<{ item: DashboardActivityItem; ms: number }> = [];

  for (const lec of input.lectures) {
    const latestSummary = latestSummaryByLecture.get(lec.id);
    const subj = (lec.subject || '').trim() || 'General Studies';
    activityWithMs.push({
      ms: toEpochMs(lec.createdAt),
      item: {
        id: `lecture-${lec.id}`,
        type: 'lecture',
        title: lec.title,
        subtitle: latestSummary
          ? `Uploaded lecture · ${subj}`
          : `Uploaded · ${subj}`,
        timestamp: toTimestampIso(lec.createdAt),
        href: latestSummary ? `/summary/${latestSummary.id}` : '/library',
      },
    });
  }

  for (const [summaryId, versions] of summaryLangsBySummary.entries()) {
    if (versions.length <= 1) continue;
    const sorted = [...versions].sort(
      (a, b) => toEpochMs(a.createdAt) - toEpochMs(b.createdAt),
    );
    const summary = summaryById.get(summaryId);
    const lecture = summary ? lectureById.get(summary.lectureId) : undefined;
    for (const v of sorted.slice(1)) {
      activityWithMs.push({
        ms: toEpochMs(v.createdAt),
        item: {
          id: `summary-${summaryId}-${v.targetLanguage}`,
          type: 'summary',
          title: lecture?.title || 'Lecture summary',
          subtitle: `Translated to ${v.targetLanguage}`,
          timestamp: toTimestampIso(v.createdAt),
          href: `/summary/${summaryId}`,
        },
      });
    }
  }

  for (const rev of input.quickRevisions) {
    const summary = summaryById.get(rev.summaryId);
    const lecture = summary ? lectureById.get(summary.lectureId) : undefined;
    activityWithMs.push({
      ms: toEpochMs(rev.createdAt),
      item: {
        id: `revision-${rev.summaryId}-${rev.targetLanguage}`,
        type: 'revision',
        title: lecture?.title || 'Quick revision kit',
        subtitle: `Revision kit generated · ${rev.targetLanguage}`,
        timestamp: toTimestampIso(rev.createdAt),
        href: `/summary/${rev.summaryId}`,
      },
    });
  }

  for (const comm of input.commTranslations) {
    const snippet = comm.sinhalaInput.trim();
    const shortSnippet = snippet.length > 48 ? `${snippet.slice(0, 48)}…` : snippet;
    activityWithMs.push({
      ms: toEpochMs(comm.createdAt),
      item: {
        id: `helper-${comm.id}`,
        type: 'helper',
        title: shortSnippet || 'Sinhala message translated',
        subtitle: 'Communication helper translation',
        timestamp: toTimestampIso(comm.createdAt),
        href: '/helper',
      },
    });
  }

  activityWithMs.sort((a, b) => b.ms - a.ms);

  return {
    totals: {
      lectures: input.lectures.length,
      summaries: input.summaries.length,
      saved_summaries: savedSummaries,
      glossary_terms: input.glossaryTerms.length,
      quick_revisions: input.quickRevisions.length,
      helper_translations: input.commTranslations.length,
    },
    by_language: byLanguage,
    by_length: byLength,
    top_subjects: topSubjects,
    recent_activity: activityWithMs.slice(0, 8).map((entry) => entry.item),
  };
}

