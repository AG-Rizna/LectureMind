import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { and, asc, desc, eq, inArray, or } from 'drizzle-orm';
import {
  buildUserOut,
  createAccessToken,
  hashPassword,
  rateLimit,
  todayDateString,
  verifyPassword,
} from './server/auth.ts';
import {
  generatePhrasesForSituation,
  generateQuickRevisionKit,
  generateStructuredSummary,
  getActiveProviderInfo,
  ServiceError,
  translateSinhalaMessageForStudent,
  translateSummaryToLanguage,
} from './server/aiService.ts';
import { extractLectureFile, validateOptionalAudio } from './server/documentExtractor.ts';
import {
  buildDashboardStats,
  calculateSusScore,
  computeContentHash,
  detectSourceLanguage,
  estimateProcessingCost,
  isUniversityEmail,
  matchesSummaryVersionScript,
  matchesTargetLanguageScript,
} from './server/lectureLogic.ts';
import { db } from './src/db/index.ts';
import {
  apiUsageLogs,
  commPhrases,
  commTranslations,
  evaluationResponses,
  glossaryTerms,
  lectures,
  quickRevisions,
  summaries,
  summaryLanguages,
  uploadedMaterials,
  users,
} from './src/db/schema.ts';
import { findUserByEmail, findUserByRegNo } from './src/db/users.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

type DbLecture = typeof lectures.$inferSelect;
type DbSummary = typeof summaries.$inferSelect;

const PORT = Number.parseInt(process.env.PORT || '3000', 10) || 3000;
const VALID_SUMMARY_LANGUAGES = new Set(['Tamil', 'Sinhala', 'Simple English']);
const VALID_SITUATIONS = new Set(['Assignment', 'Notes', 'Doubt', 'Thanks', 'Lecturer', 'Everyday']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

function getPgErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const err = error as { code?: string; cause?: { code?: string } };
  return err.code || err.cause?.code;
}

function safeParseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function recordUsage(
  userId: number,
  operation: string,
  provider: string,
  model: string,
  promptTokens: number,
  completionTokens: number,
): Promise<number> {
  const cost =
    (promptTokens / 1_000_000) * 0.1 + (completionTokens / 1_000_000) * 0.4;
  const roundedCost = Number(cost.toFixed(6));
  try {
    await db.insert(apiUsageLogs).values({
      userId,
      operation,
      provider,
      model,
      promptTokens,
      completionTokens,
      estimatedCostUsd: roundedCost,
      usageDate: todayDateString(),
    });
    return roundedCost;
  } catch (error) {
    console.error('Database usage log insert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

async function serializeSummaryDetail(
  lecture: DbLecture,
  summary: DbSummary,
  activeLanguage?: string,
) {
  try {
    const [versionsList, glossaryList, quickRevisionsList] = await Promise.all([
      db
        .select()
        .from(summaryLanguages)
        .where(eq(summaryLanguages.summaryId, summary.id))
        .orderBy(asc(summaryLanguages.id)),
      db
        .select()
        .from(glossaryTerms)
        .where(eq(glossaryTerms.lectureId, lecture.id))
        .orderBy(asc(glossaryTerms.id)),
      db
        .select()
        .from(quickRevisions)
        .where(eq(quickRevisions.summaryId, summary.id))
        .orderBy(asc(quickRevisions.id)),
    ]);

    const versions: Record<string, unknown> = {};
    for (const ver of versionsList) {
      const keyPoints = safeParseJson<unknown[]>(ver.keyPointsJson, []);
      versions[ver.language] = {
        language: ver.language,
        summary_text: ver.summaryText,
        key_points: Array.isArray(keyPoints) ? keyPoints.map(String) : [],
        model_used: ver.modelUsed,
        tokens_used: ver.tokensUsed,
        created_at: toIso(ver.createdAt),
      };
    }

    let chosenLang = activeLanguage;
    if (!chosenLang || !versions[chosenLang]) {
      chosenLang = Object.keys(versions)[0] || 'Tamil';
    }

    const glossary = glossaryList.map((g) => ({
      id: g.id,
      term_en: g.termEn,
      meaning_si: g.meaningSi,
      meaning_ta: g.meaningTa,
      explanation: g.explanation,
    }));

    const quick_revisions: Record<string, unknown> = {};
    for (const qr of quickRevisionsList) {
      quick_revisions[qr.language] = {
        language: qr.language,
        mcqs: safeParseJson<unknown[]>(qr.mcqsJson, []),
        flashcards: safeParseJson<unknown[]>(qr.flashcardsJson, []),
        short_questions: safeParseJson<unknown[]>(qr.shortQuestionsJson, []),
        model_used: qr.modelUsed,
        tokens_used: qr.tokensUsed,
        created_at: toIso(qr.createdAt),
      };
    }

    return {
      summary_id: summary.id,
      lecture_id: lecture.id,
      title: lecture.title,
      subject: lecture.subject,
      source_language: lecture.sourceLanguage,
      summary_length: summary.summaryLength,
      include_glossary: summary.includeGlossary,
      is_saved_to_library: summary.isSavedToLibrary,
      active_language: chosenLang,
      estimated_cost_usd: summary.estimatedCostUsd,
      chunk_count: summary.chunkCount,
      created_at: toIso(summary.createdAt),
      versions,
      glossary,
      quick_revisions,
    };
  } catch (error) {
    console.error('Database summary serialization failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

async function findOwnedSummaryAndLecture(
  summaryId: number,
  userId: number,
): Promise<{ summary: DbSummary; lecture: DbLecture } | null> {
  if (!Number.isInteger(summaryId) || summaryId <= 0) return null;
  const rows = await db
    .select({ summary: summaries, lecture: lectures })
    .from(summaries)
    .innerJoin(lectures, eq(summaries.lectureId, lectures.id))
    .where(and(eq(summaries.id, summaryId), eq(lectures.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health Check
  app.get('/api/v1/health', (_req, res) => {
    const { provider, model } = getActiveProviderInfo();
    res.json({
      status: 'ok',
      app: 'LectureMind API',
      ai_provider: provider,
      ai_model: model,
    });
  });

  // Auth Routes
  app.post('/api/v1/auth/register', rateLimit('auth_register', 10, 300), async (req, res, next) => {
    try {
      const body = req.body || {};
      const email = String(body.email || '').trim().toLowerCase();
      const regNo = String(body.registration_no || '').trim().toUpperCase();
      const fullName = String(body.full_name || '').trim();
      const password = String(body.password || '');

      if (!isUniversityEmail(email)) {
        res.status(422).json({
          error: 'Validation error',
          detail: 'Please use a university email address (@stu.vau.ac.lk or .ac.lk).',
        });
        return;
      }
      if (regNo.length < 3 || regNo.length > 50) {
        res.status(422).json({
          error: 'Validation error',
          detail: 'Registration number must be between 3 and 50 characters.',
        });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(422).json({
          error: 'Validation error',
          detail: 'Password must be at least 8 characters.',
        });
        return;
      }

      const [existingEmail, existingReg] = await Promise.all([
        findUserByEmail(email),
        findUserByRegNo(regNo),
      ]);

      if (existingEmail) {
        res.status(409).json({
          error: 'Email already registered',
          detail: 'An account with this university email already exists.',
        });
        return;
      }

      if (existingReg) {
        res.status(409).json({
          error: 'Registration number already used',
          detail: 'An account with this registration number already exists.',
        });
        return;
      }

      const displayName =
        fullName || email.split('@')[0].replace(/[._]+/g, ' ').trim() || 'Student';

      const [created] = await db
        .insert(users)
        .values({
          uid: `local:${crypto.randomUUID()}`,
          fullName: displayName,
          registrationNo: regNo,
          email,
          passwordHash: hashPassword(password),
          role: 'student',
        })
        .returning();

      const token = createAccessToken(created.id, { email: created.email, role: created.role });
      res.status(201).json({
        access_token: token,
        token_type: 'bearer',
        user: await buildUserOut(created),
      });
    } catch (error) {
      if (getPgErrorCode(error) === '23505') {
        res.status(409).json({
          error: 'Account already exists',
          detail: 'An account with this university email or registration number already exists.',
        });
        return;
      }
      next(error);
    }
  });

  app.post('/api/v1/auth/login', rateLimit('auth_login', 15, 300), async (req, res, next) => {
    try {
      const body = req.body || {};
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!isUniversityEmail(email)) {
        res.status(422).json({
          error: 'Validation error',
          detail: 'Please use a university email address (@stu.vau.ac.lk or .ac.lk).',
        });
        return;
      }

      const user = await findUserByEmail(email);
      if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
        res.status(401).json({
          error: 'Invalid credentials',
          detail: user && !user.passwordHash
            ? 'This account uses Google Sign-In. Please continue with Google.'
            : 'Incorrect university email or password.',
        });
        return;
      }

      const token = createAccessToken(user.id, { email: user.email, role: user.role });
      res.json({
        access_token: token,
        token_type: 'bearer',
        user: await buildUserOut(user),
      });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/v1/auth/reset-password', rateLimit('auth_reset', 5, 900), async (req, res, next) => {
    try {
      const body = req.body || {};
      const email = String(body.email || '').trim().toLowerCase();
      const regNo = String(body.registration_no || '').trim().toUpperCase();
      const newPassword = String(body.new_password || '');

      if (!isUniversityEmail(email)) {
        res.status(422).json({
          error: 'Validation error',
          detail: 'Please use a university email address (@stu.vau.ac.lk or .ac.lk).',
        });
        return;
      }
      if (newPassword.length < 8 || newPassword.length > 128) {
        res.status(422).json({
          error: 'Validation error',
          detail: 'New password must be at least 8 characters.',
        });
        return;
      }

      const user = await findUserByEmail(email);
      if (!user || !user.registrationNo || user.registrationNo.trim().toUpperCase() !== regNo) {
        res.status(400).json({
          error: 'Verification failed',
          detail: 'University email and registration number do not match an existing account.',
        });
        return;
      }

      await db
        .update(users)
        .set({ passwordHash: hashPassword(newPassword) })
        .where(eq(users.id, user.id));

      res.json({
        message: 'Password updated successfully. You can now log in with your new password.',
      });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/v1/auth/logout', (_req, res) => {
    res.json({ message: 'Logged out successfully.' });
  });

  app.get('/api/v1/auth/me', requireAuth, async (req: AuthRequest, res, next) => {
    try {
      res.json(await buildUserOut(req.currentUser!));
    } catch (error) {
      next(error);
    }
  });

  // Lectures & Extraction Routes
  app.post(
    '/api/v1/lectures/extract',
    requireAuth,
    rateLimit('lecture_extract', 10, 60),
    upload.single('file'),
    async (req: AuthRequest, res, next) => {
      try {
        if (!req.file) {
          throw new ServiceError(400, 'Missing file', 'Please attach a lecture file to upload.');
        }
        const result = await extractLectureFile(req.file);
        const {
          _usage_prompt_tokens,
          _usage_completion_tokens,
          _usage_model,
          ...publicResult
        } = result as typeof result & {
          _usage_prompt_tokens?: number;
          _usage_completion_tokens?: number;
          _usage_model?: string;
        };
        if (publicResult.ocr_pages_used > 0) {
          const { provider, model } = getActiveProviderInfo();
          await recordUsage(
            req.currentUser!.id,
            'image_ocr',
            provider,
            _usage_model || model,
            _usage_prompt_tokens || 0,
            _usage_completion_tokens ||
              Math.max(1, Math.floor((publicResult.extracted_text || '').length / 4)),
          );
        }
        res.json({
          ...publicResult,
          detected_language: detectSourceLanguage(publicResult.extracted_text),
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    '/api/v1/lectures/audio-optional',
    requireAuth,
    rateLimit('lecture_audio', 120, 300),
    upload.single('file'),
    async (req: AuthRequest, res, next) => {
      try {
        if (!req.file) {
          throw new ServiceError(400, 'Missing audio file', 'Please attach an audio file.');
        }
        const result = await validateOptionalAudio(req.file);
        if (result.status === 'transcribed') {
          const { provider, model } = getActiveProviderInfo();
          await recordUsage(
            req.currentUser!.id,
            'audio_transcribe',
            provider,
            model,
            0,
            Math.max(1, Math.floor((result.transcribed_text || '').length / 4)),
          );
        }
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  // Summarization & Glossary Routes
  app.post('/api/v1/summaries/estimate', requireAuth, (req, res) => {
    const body = req.body || {};
    const text = String(body.text || '');
    if (text.trim().length < 10) {
      res.status(422).json({
        error: 'Validation error',
        detail: 'Please provide at least 10 characters to estimate cost.',
      });
      return;
    }
    const summaryLength = String(body.summary_length || 'detailed').toLowerCase();
    const includeGlossary = body.include_glossary !== false;
    const { provider, model } = getActiveProviderInfo();
    res.json(estimateProcessingCost(text, summaryLength, includeGlossary, provider, model));
  });

  app.post(
    '/api/v1/summaries/generate',
    requireAuth,
    rateLimit('ai_summarize', 6, 60),
    async (req: AuthRequest, res, next) => {
      try {
        const user = req.currentUser!;
        const body = req.body || {};
        const title = String(body.title || 'Untitled Lecture').trim() || 'Untitled Lecture';
        const subject = String(body.subject || 'General Studies').trim() || 'General Studies';
        const sourceLanguageInput = String(body.source_language || 'Auto');
        const summaryLanguage = String(body.summary_language || 'Tamil');
        const summaryLength = String(body.summary_length || 'detailed').toLowerCase();
        const includeGlossary = body.include_glossary !== false;
        const inputType = String(body.input_type || 'text');
        const originalFilename = body.original_filename ? String(body.original_filename) : null;
        const fileSizeBytes = typeof body.file_size_bytes === 'number' ? body.file_size_bytes : null;
        const pageCount = typeof body.page_count === 'number' ? body.page_count : null;
        const contentText = String(body.content_text || '');

        if (!VALID_SUMMARY_LANGUAGES.has(summaryLanguage)) {
          throw new ServiceError(422, 'Invalid summary language', 'Choose Tamil, Sinhala, or Simple English.');
        }
        if (contentText.length < 40) {
          throw new ServiceError(422, 'Insufficient lecture text', 'Please provide at least 40 characters of lecture content.');
        }
        if (contentText.length > 150000) {
          throw new ServiceError(413, 'Lecture text too long', 'Maximum lecture length per summary is 150,000 characters.');
        }

        const wordCount = (contentText.match(/\S+/g) || []).length;
        if (wordCount < 12 || (inputType === 'pdf' && pageCount && pageCount >= 3 && wordCount < 35)) {
          throw new ServiceError(
            422,
            'Insufficient lecture text',
            'Very little lecture text could be extracted from this PDF. Please paste your lecture text directly.',
          );
        }

        const contentHash = computeContentHash(contentText);
        const { provider: activeProvider } = getActiveProviderInfo();

        // Cache hit check scoped strictly to current user
        const cachedMatches = await db
          .select({
            lecture: lectures,
            summary: summaries,
            version: summaryLanguages,
          })
          .from(uploadedMaterials)
          .innerJoin(lectures, eq(uploadedMaterials.lectureId, lectures.id))
          .innerJoin(summaries, eq(summaries.lectureId, lectures.id))
          .innerJoin(
            summaryLanguages,
            and(
              eq(summaryLanguages.summaryId, summaries.id),
              eq(summaryLanguages.language, summaryLanguage),
            ),
          )
          .where(
            and(
              eq(lectures.userId, user.id),
              eq(uploadedMaterials.contentHash, contentHash),
              eq(summaries.summaryLength, summaryLength),
              eq(summaries.includeGlossary, includeGlossary),
            ),
          )
          .orderBy(desc(summaries.id))
          .limit(1);

        if (cachedMatches.length > 0) {
          const hit = cachedMatches[0];
          const isStaleDemo =
            hit.version.modelUsed === 'demo-offline-v1' && activeProvider !== 'demo';
          const cachedPoints = safeParseJson<string[]>(hit.version.keyPointsJson, []);
          const isWrongScript =
            activeProvider !== 'demo' &&
            !matchesSummaryVersionScript(hit.version.summaryText, cachedPoints, summaryLanguage);
          if (!isStaleDemo && !isWrongScript) {
            res.status(201).json(await serializeSummaryDetail(hit.lecture, hit.summary, summaryLanguage));
            return;
          }
        }

        const detectedSourceLang =
          !sourceLanguageInput || sourceLanguageInput === 'Auto'
            ? detectSourceLanguage(contentText)
            : sourceLanguageInput;

        const aiRes = await generateStructuredSummary({
          lectureText: contentText,
          sourceLanguage: detectedSourceLang,
          targetLanguage: summaryLanguage,
          summaryLength,
          includeGlossary,
        });

        const [lecture] = await db
          .insert(lectures)
          .values({
            userId: user.id,
            title,
            subject,
            sourceLanguage: detectedSourceLang,
          })
          .returning();

        await db.insert(uploadedMaterials).values({
          lectureId: lecture.id,
          inputType,
          originalFilename,
          fileSizeBytes,
          pageCount,
          extractedText: contentText,
          contentHash,
        });

        const costUsd = await recordUsage(
          user.id,
          'summarize',
          aiRes.provider,
          aiRes.modelUsed,
          aiRes.promptTokens,
          aiRes.completionTokens,
        );

        const [summary] = await db
          .insert(summaries)
          .values({
            lectureId: lecture.id,
            summaryLength,
            includeGlossary,
            chunkCount: aiRes.chunkCount,
            estimatedCostUsd: costUsd,
            isSavedToLibrary: false,
          })
          .returning();

        const keyPoints = Array.isArray(aiRes.data.key_points)
          ? aiRes.data.key_points.map(String)
          : [];

        await db.insert(summaryLanguages).values({
          summaryId: summary.id,
          language: summaryLanguage,
          summaryText: String(aiRes.data.summary_text || '').trim(),
          keyPointsJson: JSON.stringify(keyPoints),
          modelUsed: aiRes.modelUsed,
          tokensUsed: aiRes.promptTokens + aiRes.completionTokens,
        });

        if (includeGlossary && Array.isArray(aiRes.data.glossary)) {
          const rowsToInsert = (aiRes.data.glossary as Array<Record<string, unknown>>)
            .map((g) => ({
              lectureId: lecture.id,
              termEn: String(g.term_en || '').trim(),
              meaningSi: String(g.meaning_si || '').trim(),
              meaningTa: String(g.meaning_ta || '').trim(),
              explanation: String(g.explanation || '').trim() || null,
            }))
            .filter((g) => g.termEn && g.meaningSi && g.meaningTa);

          if (rowsToInsert.length > 0) {
            await db.insert(glossaryTerms).values(rowsToInsert);
          }
        }

        res.status(201).json(await serializeSummaryDetail(lecture, summary, summaryLanguage));
      } catch (err) {
        next(err);
      }
    },
  );

  app.get('/api/v1/summaries/:summaryId', requireAuth, async (req: AuthRequest, res, next) => {
    try {
      const summaryId = Number.parseInt(String(req.params.summaryId), 10);
      const found = await findOwnedSummaryAndLecture(summaryId, req.currentUser!.id);
      if (!found) {
        res.status(404).json({
          error: 'Summary not found',
          detail: 'The requested lecture summary could not be found.',
        });
        return;
      }

      const lang = typeof req.query.language === 'string' ? req.query.language : undefined;
      res.json(await serializeSummaryDetail(found.lecture, found.summary, lang));
    } catch (error) {
      next(error);
    }
  });

  app.post(
    '/api/v1/summaries/:summaryId/translate',
    requireAuth,
    rateLimit('ai_translate', 10, 60),
    async (req: AuthRequest, res, next) => {
      try {
        const summaryId = Number.parseInt(String(req.params.summaryId), 10);
        const targetLanguage = String(req.body?.target_language || '');
        if (!VALID_SUMMARY_LANGUAGES.has(targetLanguage)) {
          throw new ServiceError(422, 'Invalid target language', 'Choose Tamil, Sinhala, or Simple English.');
        }

        const found = await findOwnedSummaryAndLecture(summaryId, req.currentUser!.id);
        if (!found) {
          throw new ServiceError(404, 'Summary not found', 'The requested lecture summary could not be found.');
        }
        const { summary, lecture } = found;

        const { provider: activeProvider } = getActiveProviderInfo();
        const [existing] = await db
          .select()
          .from(summaryLanguages)
          .where(
            and(
              eq(summaryLanguages.summaryId, summary.id),
              eq(summaryLanguages.language, targetLanguage),
            ),
          )
          .limit(1);

        const existingPoints = existing
          ? safeParseJson<string[]>(existing.keyPointsJson, [])
          : [];
        const isStaleDemo =
          existing && existing.modelUsed === 'demo-offline-v1' && activeProvider !== 'demo';
        const isWrongScript =
          existing &&
          activeProvider !== 'demo' &&
          !matchesSummaryVersionScript(existing.summaryText, existingPoints, targetLanguage);

        if (existing && !isStaleDemo && !isWrongScript) {
          res.json({
            language: existing.language,
            summary_text: existing.summaryText,
            key_points: existingPoints,
            model_used: existing.modelUsed,
            tokens_used: existing.tokensUsed,
            created_at: toIso(existing.createdAt),
          });
          return;
        }

        const allVersions = await db
          .select()
          .from(summaryLanguages)
          .where(eq(summaryLanguages.summaryId, summary.id))
          .orderBy(asc(summaryLanguages.id));

        const baseVersion =
          allVersions.find(
            (v) =>
              v.language !== targetLanguage &&
              v.language === 'Simple English' &&
              matchesTargetLanguageScript(v.summaryText, v.language),
          ) ||
          allVersions.find(
            (v) =>
              v.language !== targetLanguage &&
              matchesTargetLanguageScript(v.summaryText, v.language),
          ) ||
          allVersions[0];

        if (!baseVersion) {
          throw new ServiceError(400, 'No source summary', 'No base summary version exists to translate.');
        }

        const basePoints = safeParseJson<string[]>(baseVersion.keyPointsJson, []);
        const [material] = await db
          .select()
          .from(uploadedMaterials)
          .where(eq(uploadedMaterials.lectureId, lecture.id))
          .limit(1);

        const aiRes = await translateSummaryToLanguage({
          summaryText: baseVersion.summaryText,
          keyPoints: basePoints,
          targetLanguage,
          sourceText: material?.extractedText || null,
          summaryLength: summary.summaryLength,
        });

        await recordUsage(
          req.currentUser!.id,
          'translate_summary',
          aiRes.provider,
          aiRes.modelUsed,
          aiRes.promptTokens,
          aiRes.completionTokens,
        );

        const translatedPoints = Array.isArray(aiRes.data.key_points)
          ? aiRes.data.key_points.map((p) => String(p).trim()).filter(Boolean)
          : [];
        const translatedText = String(aiRes.data.summary_text || '').trim();
        const tokensUsed = aiRes.promptTokens + aiRes.completionTokens;

        const [saved] = await db
          .insert(summaryLanguages)
          .values({
            summaryId: summary.id,
            language: targetLanguage,
            summaryText: translatedText,
            keyPointsJson: JSON.stringify(translatedPoints),
            modelUsed: aiRes.modelUsed,
            tokensUsed,
          })
          .onConflictDoUpdate({
            target: [summaryLanguages.summaryId, summaryLanguages.language],
            set: {
              summaryText: translatedText,
              keyPointsJson: JSON.stringify(translatedPoints),
              modelUsed: aiRes.modelUsed,
              tokensUsed,
            },
          })
          .returning();

        res.json({
          language: saved.language,
          summary_text: saved.summaryText,
          key_points: translatedPoints,
          model_used: saved.modelUsed,
          tokens_used: saved.tokensUsed,
          created_at: toIso(saved.createdAt),
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    '/api/v1/summaries/:summaryId/quick-revision',
    requireAuth,
    rateLimit('ai_quick_revision', 10, 60),
    async (req: AuthRequest, res, next) => {
      try {
        const summaryId = Number.parseInt(String(req.params.summaryId), 10);
        const targetLanguage = String(req.body?.target_language || '');
        if (!VALID_SUMMARY_LANGUAGES.has(targetLanguage)) {
          throw new ServiceError(422, 'Invalid target language', 'Choose Tamil, Sinhala, or Simple English.');
        }

        const found = await findOwnedSummaryAndLecture(summaryId, req.currentUser!.id);
        if (!found) {
          throw new ServiceError(404, 'Summary not found', 'The requested lecture summary could not be found.');
        }
        const { summary, lecture } = found;

        const { provider: activeProvider } = getActiveProviderInfo();
        const [existing] = await db
          .select()
          .from(quickRevisions)
          .where(
            and(
              eq(quickRevisions.summaryId, summary.id),
              eq(quickRevisions.language, targetLanguage),
            ),
          )
          .limit(1);

        const isStaleDemo =
          existing && existing.modelUsed === 'demo-offline-v1' && activeProvider !== 'demo';

        if (existing && !isStaleDemo) {
          res.json({
            language: existing.language,
            mcqs: safeParseJson<unknown[]>(existing.mcqsJson, []),
            flashcards: safeParseJson<unknown[]>(existing.flashcardsJson, []),
            short_questions: safeParseJson<unknown[]>(existing.shortQuestionsJson, []),
            model_used: existing.modelUsed,
            tokens_used: existing.tokensUsed,
            created_at: toIso(existing.createdAt),
          });
          return;
        }

        const [[material], allVersions] = await Promise.all([
          db
            .select()
            .from(uploadedMaterials)
            .where(eq(uploadedMaterials.lectureId, lecture.id))
            .limit(1),
          db
            .select()
            .from(summaryLanguages)
            .where(eq(summaryLanguages.summaryId, summary.id))
            .orderBy(asc(summaryLanguages.id)),
        ]);

        const langVer =
          allVersions.find((v) => v.language === targetLanguage) || allVersions[0];

        const summaryRef = langVer?.summaryText || '';
        const { kit, res: aiRes } = await generateQuickRevisionKit({
          lectureText: material?.extractedText || summaryRef,
          summaryText: summaryRef,
          targetLanguage,
        });

        await recordUsage(
          req.currentUser!.id,
          'quick_revision',
          aiRes.provider,
          aiRes.modelUsed,
          aiRes.promptTokens,
          aiRes.completionTokens,
        );

        const tokensUsed = aiRes.promptTokens + aiRes.completionTokens;
        const [saved] = await db
          .insert(quickRevisions)
          .values({
            summaryId: summary.id,
            language: targetLanguage,
            mcqsJson: JSON.stringify(kit.mcqs),
            flashcardsJson: JSON.stringify(kit.flashcards),
            shortQuestionsJson: JSON.stringify(kit.short_questions),
            modelUsed: aiRes.modelUsed,
            tokensUsed,
          })
          .onConflictDoUpdate({
            target: [quickRevisions.summaryId, quickRevisions.language],
            set: {
              mcqsJson: JSON.stringify(kit.mcqs),
              flashcardsJson: JSON.stringify(kit.flashcards),
              shortQuestionsJson: JSON.stringify(kit.short_questions),
              modelUsed: aiRes.modelUsed,
              tokensUsed,
            },
          })
          .returning();

        res.json({
          language: saved.language,
          mcqs: kit.mcqs,
          flashcards: kit.flashcards,
          short_questions: kit.short_questions,
          model_used: saved.modelUsed,
          tokens_used: saved.tokensUsed,
          created_at: toIso(saved.createdAt),
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.patch('/api/v1/summaries/:summaryId/save', requireAuth, async (req: AuthRequest, res, next) => {
    try {
      const summaryId = Number.parseInt(String(req.params.summaryId), 10);
      const found = await findOwnedSummaryAndLecture(summaryId, req.currentUser!.id);
      if (!found) {
        res.status(404).json({
          error: 'Summary not found',
          detail: 'Cannot save a summary that does not exist.',
        });
        return;
      }

      await db
        .update(summaries)
        .set({ isSavedToLibrary: true })
        .where(eq(summaries.id, found.summary.id));

      res.json({ summary_id: found.summary.id, is_saved_to_library: true });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/v1/glossary/search', requireAuth, async (req: AuthRequest, res, next) => {
    try {
      const q = String(req.query.q || '').trim().toLowerCase();
      const rows = await db
        .select({ term: glossaryTerms, lecture: lectures })
        .from(glossaryTerms)
        .innerJoin(lectures, eq(glossaryTerms.lectureId, lectures.id))
        .where(eq(lectures.userId, req.currentUser!.id))
        .orderBy(desc(glossaryTerms.id));

      const items = rows
        .filter(({ term }) => {
          if (!q) return true;
          return (
            term.termEn.toLowerCase().includes(q) ||
            term.meaningSi.toLowerCase().includes(q) ||
            term.meaningTa.toLowerCase().includes(q)
          );
        })
        .slice(0, 50)
        .map(({ term, lecture }) => ({
          id: term.id,
          lecture_id: term.lectureId,
          lecture_title: lecture.title,
          subject: lecture.subject,
          term_en: term.termEn,
          meaning_si: term.meaningSi,
          meaning_ta: term.meaningTa,
          explanation: term.explanation,
        }));

      res.json({ items });
    } catch (error) {
      next(error);
    }
  });

  // Sinhala Communication Helper Routes
  app.post(
    '/api/v1/helper/translate',
    requireAuth,
    rateLimit('ai_helper', 12, 60),
    async (req: AuthRequest, res, next) => {
      try {
        const user = req.currentUser!;
        const text = String(req.body?.sinhala_message || '').trim();
        if (!text || text.length > 2000) {
          throw new ServiceError(422, 'Invalid message', 'Please enter a Sinhala message (1–2000 chars).');
        }

        const [cached] = await db
          .select()
          .from(commTranslations)
          .where(
            and(
              eq(commTranslations.userId, user.id),
              eq(commTranslations.sinhalaInput, text),
            ),
          )
          .orderBy(desc(commTranslations.id))
          .limit(1);

        if (cached) {
          res.json({
            id: cached.id,
            sinhala_input: cached.sinhalaInput,
            tamil_meaning: cached.tamilMeaning,
            suggested_sinhala_reply: cached.suggestedSinhalaReply,
            reply_tamil_pronunciation: cached.replyTamilPronunciation,
            cached: true,
          });
          return;
        }

        const aiRes = await translateSinhalaMessageForStudent(text);
        await recordUsage(
          user.id,
          'helper_translate',
          aiRes.provider,
          aiRes.modelUsed,
          aiRes.promptTokens,
          aiRes.completionTokens,
        );

        const [record] = await db
          .insert(commTranslations)
          .values({
            userId: user.id,
            sinhalaInput: text,
            tamilMeaning: String(aiRes.data.tamil_meaning || '').trim(),
            suggestedSinhalaReply: String(aiRes.data.suggested_sinhala_reply || '').trim() || null,
            replyTamilPronunciation: String(aiRes.data.reply_tamil_pronunciation || '').trim() || null,
          })
          .returning();

        res.json({
          id: record.id,
          sinhala_input: record.sinhalaInput,
          tamil_meaning: record.tamilMeaning,
          suggested_sinhala_reply: record.suggestedSinhalaReply,
          reply_tamil_pronunciation: record.replyTamilPronunciation,
          cached: false,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.get('/api/v1/helper/phrases', requireAuth, async (req: AuthRequest, res, next) => {
    try {
      const situation = String(req.query.situation || 'Assignment');
      const userId = req.currentUser!.id;
      const rows = await db
        .select()
        .from(commPhrases)
        .where(
          and(
            eq(commPhrases.situation, situation),
            or(eq(commPhrases.isCurated, true), eq(commPhrases.userId, userId)),
          ),
        )
        .orderBy(desc(commPhrases.isCurated), desc(commPhrases.id));

      res.json({
        situation,
        phrases: rows.map((p) => ({
          id: p.id,
          situation: p.situation,
          sinhala_phrase: p.sinhalaPhrase,
          tamil_pronunciation: p.tamilPronunciation,
          tamil_meaning: p.tamilMeaning,
          is_curated: p.isCurated,
        })),
      });
    } catch (error) {
      next(error);
    }
  });

  app.post(
    '/api/v1/helper/phrases/generate',
    requireAuth,
    rateLimit('ai_helper', 12, 60),
    async (req: AuthRequest, res, next) => {
      try {
        const user = req.currentUser!;
        const situation = String(req.body?.situation || 'Everyday');
        if (!VALID_SITUATIONS.has(situation)) {
          throw new ServiceError(422, 'Invalid situation', 'Choose a valid university situation.');
        }

        const aiRes = await generatePhrasesForSituation(situation);
        await recordUsage(
          user.id,
          'helper_phrases',
          aiRes.provider,
          aiRes.modelUsed,
          aiRes.promptTokens,
          aiRes.completionTokens,
        );

        const existingRows = await db
          .select({ sinhalaPhrase: commPhrases.sinhalaPhrase })
          .from(commPhrases)
          .where(
            and(
              eq(commPhrases.situation, situation),
              or(eq(commPhrases.isCurated, true), eq(commPhrases.userId, user.id)),
            ),
          );
        const existingSet = new Set(existingRows.map((p) => p.sinhalaPhrase.trim()));

        const rawPhrases = Array.isArray(aiRes.data.phrases) ? aiRes.data.phrases : [];
        const toInsert: Array<typeof commPhrases.$inferInsert> = [];
        for (const item of rawPhrases as Array<Record<string, unknown>>) {
          const si = String(item.sinhala_phrase || '').trim();
          const pron = String(item.tamil_pronunciation || '').trim();
          const ta = String(item.tamil_meaning || '').trim();
          if (!si || !ta || existingSet.has(si)) continue;
          existingSet.add(si);
          toInsert.push({
            situation,
            sinhalaPhrase: si,
            tamilPronunciation: pron,
            tamilMeaning: ta,
            isCurated: false,
            userId: user.id,
          });
        }

        const inserted =
          toInsert.length > 0
            ? await db.insert(commPhrases).values(toInsert).returning()
            : [];

        res.json({
          situation,
          phrases: inserted.map((phrase) => ({
            id: phrase.id,
            situation: phrase.situation,
            sinhala_phrase: phrase.sinhalaPhrase,
            tamil_pronunciation: phrase.tamilPronunciation,
            tamil_meaning: phrase.tamilMeaning,
            is_curated: false,
          })),
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.get('/api/v1/helper/history', requireAuth, async (req: AuthRequest, res, next) => {
    try {
      const rows = await db
        .select()
        .from(commTranslations)
        .where(eq(commTranslations.userId, req.currentUser!.id))
        .orderBy(desc(commTranslations.id))
        .limit(20);

      res.json({
        items: rows.map((t) => ({
          id: t.id,
          user_id: t.userId,
          sinhala_input: t.sinhalaInput,
          tamil_meaning: t.tamilMeaning,
          suggested_sinhala_reply: t.suggestedSinhalaReply,
          reply_tamil_pronunciation: t.replyTamilPronunciation,
          created_at: toIso(t.createdAt),
        })),
      });
    } catch (error) {
      next(error);
    }
  });

  // Student Dashboard Stats Route
  app.get('/api/v1/dashboard/stats', requireAuth, async (req: AuthRequest, res, next) => {
    try {
      const userId = req.currentUser!.id;
      const [userLectures, userComms] = await Promise.all([
        db
          .select({
            id: lectures.id,
            title: lectures.title,
            subject: lectures.subject,
            createdAt: lectures.createdAt,
          })
          .from(lectures)
          .where(eq(lectures.userId, userId))
          .orderBy(desc(lectures.createdAt)),
        db
          .select({
            id: commTranslations.id,
            sinhalaInput: commTranslations.sinhalaInput,
            createdAt: commTranslations.createdAt,
          })
          .from(commTranslations)
          .where(eq(commTranslations.userId, userId))
          .orderBy(desc(commTranslations.createdAt))
          .limit(25),
      ]);

      const lectureIds = userLectures.map((l) => l.id);
      const [userSummaries, userGlossary] =
        lectureIds.length > 0
          ? await Promise.all([
              db
                .select({
                  id: summaries.id,
                  lectureId: summaries.lectureId,
                  summaryLength: summaries.summaryLength,
                  isSavedToLibrary: summaries.isSavedToLibrary,
                  createdAt: summaries.createdAt,
                })
                .from(summaries)
                .where(inArray(summaries.lectureId, lectureIds)),
              db
                .select({ lectureId: glossaryTerms.lectureId })
                .from(glossaryTerms)
                .where(inArray(glossaryTerms.lectureId, lectureIds)),
            ])
          : [[], []];

      const summaryIds = userSummaries.map((s) => s.id);
      const [userSummaryLangs, userQuickRevisions] =
        summaryIds.length > 0
          ? await Promise.all([
              db
                .select({
                  summaryId: summaryLanguages.summaryId,
                  targetLanguage: summaryLanguages.language,
                  createdAt: summaryLanguages.createdAt,
                })
                .from(summaryLanguages)
                .where(inArray(summaryLanguages.summaryId, summaryIds)),
              db
                .select({
                  summaryId: quickRevisions.summaryId,
                  targetLanguage: quickRevisions.language,
                  createdAt: quickRevisions.createdAt,
                })
                .from(quickRevisions)
                .where(inArray(quickRevisions.summaryId, summaryIds)),
            ])
          : [[], []];

      const stats = buildDashboardStats({
        lectures: userLectures,
        summaries: userSummaries,
        summaryLanguages: userSummaryLangs,
        quickRevisions: userQuickRevisions,
        glossaryTerms: userGlossary,
        commTranslations: userComms,
      });

      res.json(stats);
    } catch (error) {
      next(error);
    }
  });

  // Revision Library Routes
  app.get('/api/v1/library', requireAuth, async (req: AuthRequest, res, next) => {
    try {
      const q = String(req.query.q || '').trim().toLowerCase();
      const language = String(req.query.language || '').trim();
      const subject = String(req.query.subject || '').trim().toLowerCase();
      const savedOnly = String(req.query.saved_only || '') === 'true';

      const userLectures = await db
        .select()
        .from(lectures)
        .where(eq(lectures.userId, req.currentUser!.id))
        .orderBy(desc(lectures.createdAt));

      const filteredLectures = userLectures.filter((l) =>
        !subject ? true : l.subject.toLowerCase().includes(subject),
      );
      if (filteredLectures.length === 0) {
        res.json({ items: [], total: 0 });
        return;
      }

      const lectureIds = filteredLectures.map((l) => l.id);
      const [allSummaries, allGlossary] = await Promise.all([
        db
          .select()
          .from(summaries)
          .where(inArray(summaries.lectureId, lectureIds))
          .orderBy(desc(summaries.id)),
        db
          .select()
          .from(glossaryTerms)
          .where(inArray(glossaryTerms.lectureId, lectureIds)),
      ]);

      const latestSummaryByLecture = new Map<number, DbSummary>();
      for (const s of allSummaries) {
        if (!latestSummaryByLecture.has(s.lectureId)) {
          latestSummaryByLecture.set(s.lectureId, s);
        }
      }

      const summaryIds = Array.from(latestSummaryByLecture.values()).map((s) => s.id);
      const allVersions =
        summaryIds.length > 0
          ? await db
              .select()
              .from(summaryLanguages)
              .where(inArray(summaryLanguages.summaryId, summaryIds))
          : [];

      const versionsBySummary = new Map<number, Array<typeof summaryLanguages.$inferSelect>>();
      for (const v of allVersions) {
        const list = versionsBySummary.get(v.summaryId) || [];
        list.push(v);
        versionsBySummary.set(v.summaryId, list);
      }

      const glossaryByLecture = new Map<number, Array<typeof glossaryTerms.$inferSelect>>();
      for (const g of allGlossary) {
        const list = glossaryByLecture.get(g.lectureId) || [];
        list.push(g);
        glossaryByLecture.set(g.lectureId, list);
      }

      const items = [];
      for (const lec of filteredLectures) {
        const latest = latestSummaryByLecture.get(lec.id);
        if (!latest) continue;
        if (savedOnly && !latest.isSavedToLibrary) continue;

        const versions = versionsBySummary.get(latest.id) || [];
        const availableLangs = versions.map((v) => v.language);
        if (language && language !== 'All' && !availableLangs.includes(language)) continue;

        const glossary = glossaryByLecture.get(lec.id) || [];
        if (q) {
          const inTitle = lec.title.toLowerCase().includes(q);
          const inSubj = lec.subject.toLowerCase().includes(q);
          const inSum = versions.some((v) => v.summaryText.toLowerCase().includes(q));
          const inGloss = glossary.some(
            (g) =>
              g.termEn.toLowerCase().includes(q) ||
              g.meaningSi.toLowerCase().includes(q) ||
              g.meaningTa.toLowerCase().includes(q),
          );
          if (!inTitle && !inSubj && !inSum && !inGloss) continue;
        }

        items.push({
          lecture_id: lec.id,
          summary_id: latest.id,
          title: lec.title,
          subject: lec.subject,
          source_language: lec.sourceLanguage,
          languages: availableLangs,
          glossary_count: glossary.length,
          is_saved_to_library: latest.isSavedToLibrary,
          created_at: toIso(lec.createdAt),
        });
      }

      res.json({ items, total: items.length });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/v1/library/:lectureId', requireAuth, async (req: AuthRequest, res, next) => {
    try {
      const lectureId = Number.parseInt(String(req.params.lectureId), 10);
      if (!Number.isInteger(lectureId) || lectureId <= 0) {
        res.status(404).json({
          error: 'Lecture not found',
          detail: 'The requested lecture does not exist in your revision library.',
        });
        return;
      }

      const [lecture] = await db
        .select()
        .from(lectures)
        .where(and(eq(lectures.id, lectureId), eq(lectures.userId, req.currentUser!.id)))
        .limit(1);

      const [latestSummary] = lecture
        ? await db
            .select()
            .from(summaries)
            .where(eq(summaries.lectureId, lecture.id))
            .orderBy(desc(summaries.id))
            .limit(1)
        : [];

      if (!lecture || !latestSummary) {
        res.status(404).json({
          error: 'Lecture not found',
          detail: 'The requested lecture does not exist in your revision library.',
        });
        return;
      }

      res.json(await serializeSummaryDetail(lecture, latestSummary));
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/v1/library/:lectureId', requireAuth, async (req: AuthRequest, res, next) => {
    try {
      const lectureId = Number.parseInt(String(req.params.lectureId), 10);
      if (!Number.isInteger(lectureId) || lectureId <= 0) {
        res.status(404).json({
          error: 'Lecture not found',
          detail: 'Cannot delete a lecture that does not exist or belongs to another user.',
        });
        return;
      }

      const deleted = await db
        .delete(lectures)
        .where(and(eq(lectures.id, lectureId), eq(lectures.userId, req.currentUser!.id)))
        .returning({ id: lectures.id });

      if (deleted.length === 0) {
        res.status(404).json({
          error: 'Lecture not found',
          detail: 'Cannot delete a lecture that does not exist or belongs to another user.',
        });
        return;
      }

      res.json({ deleted: true, lecture_id: lectureId });
    } catch (error) {
      next(error);
    }
  });

  // Student Evaluation & Baseline Study Routes
  app.post('/api/v1/evaluation/submit', requireAuth, async (req: AuthRequest, res, next) => {
    try {
      const user = req.currentUser!;
      const body = req.body || {};

      const lectureId = body.lecture_id != null ? Number(body.lecture_id) : null;
      if (lectureId !== null) {
        if (!Number.isInteger(lectureId) || lectureId <= 0) {
          res.status(404).json({
            error: 'Lecture not found',
            detail: 'Referenced lecture does not exist for your account.',
          });
          return;
        }
        const [lec] = await db
          .select({ id: lectures.id })
          .from(lectures)
          .where(and(eq(lectures.id, lectureId), eq(lectures.userId, user.id)))
          .limit(1);
        if (!lec) {
          res.status(404).json({
            error: 'Lecture not found',
            detail: 'Referenced lecture does not exist for your account.',
          });
          return;
        }
      }

      const susAnswers: number[] = Array.isArray(body.sus_answers)
        ? body.sus_answers.map(Number)
        : [];
      if (
        susAnswers.length !== 10 ||
        susAnswers.some((v: number) => !Number.isInteger(v) || v < 1 || v > 5)
      ) {
        res.status(422).json({
          error: 'Validation error',
          detail: 'All 10 SUS answers must be integers between 1 and 5.',
        });
        return;
      }

      const ratingKeys = [
        'accuracy_rating',
        'clarity_rating',
        'completeness_rating',
        'usefulness_rating',
        'translation_quality_rating',
        'glossary_correctness_rating',
        'helper_usefulness_rating',
      ] as const;

      for (const k of ratingKeys) {
        const val = Number(body[k]);
        if (!Number.isInteger(val) || val < 1 || val > 5) {
          res.status(422).json({
            error: 'Validation error',
            detail: `${k} must be an integer between 1 and 5.`,
          });
          return;
        }
      }

      const susScore = calculateSusScore(susAnswers);
      const [record] = await db
        .insert(evaluationResponses)
        .values({
          userId: user.id,
          lectureId,
          evaluatorType: body.evaluator_type === 'bilingual_reviewer' ? 'bilingual_reviewer' : 'student',
          accuracyRating: Number(body.accuracy_rating),
          clarityRating: Number(body.clarity_rating),
          completenessRating: Number(body.completeness_rating),
          usefulnessRating: Number(body.usefulness_rating),
          translationQualityRating: Number(body.translation_quality_rating),
          glossaryCorrectnessRating: Number(body.glossary_correctness_rating),
          helperUsefulnessRating: Number(body.helper_usefulness_rating),
          susAnswersJson: JSON.stringify(susAnswers),
          susScore,
          baselineComparisonJson: body.baseline_comparison
            ? JSON.stringify(body.baseline_comparison)
            : null,
          keyPointCoveragePct:
            body.key_point_coverage_pct != null ? Number(body.key_point_coverage_pct) : null,
          translationErrorCount:
            body.translation_error_count != null ? Number(body.translation_error_count) : null,
          comments: body.comments ? String(body.comments).slice(0, 2000) : null,
        })
        .returning();

      res.status(201).json({
        id: record.id,
        sus_score: record.susScore,
        created_at: toIso(record.createdAt),
      });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/v1/evaluation/summary', requireAuth, async (_req, res, next) => {
    try {
      const rows = await db.select().from(evaluationResponses);
      if (rows.length === 0) {
        res.json({
          total_responses: 0,
          average_sus_score: null,
          averages: {},
          baseline_averages: {},
          evaluator_breakdown: { student: 0, bilingual_reviewer: 0 },
          reviewer_metrics: {
            coverage_samples: 0,
            average_key_point_coverage_pct: null,
            error_samples: 0,
            average_translation_error_count: null,
            total_translation_errors: 0,
          },
        });
        return;
      }

      const mean = (vals: number[]) =>
        Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));

      const baselineBuckets: Record<string, number[]> = {
        lecturemind: [],
        google_translate: [],
        plain_ai: [],
      };
      for (const r of rows) {
        if (!r.baselineComparisonJson) continue;
        const parsed = safeParseJson<Record<string, unknown>>(r.baselineComparisonJson, {});
        for (const k of Object.keys(baselineBuckets)) {
          if (typeof parsed[k] === 'number') baselineBuckets[k].push(parsed[k] as number);
        }
      }

      const coverageVals = rows
        .map((r) => r.keyPointCoveragePct)
        .filter((v): v is number => v !== null);
      const errorVals = rows
        .map((r) => r.translationErrorCount)
        .filter((v): v is number => v !== null);

      res.json({
        total_responses: rows.length,
        average_sus_score: mean(rows.map((r) => r.susScore)),
        averages: {
          accuracy_rating: mean(rows.map((r) => r.accuracyRating)),
          clarity_rating: mean(rows.map((r) => r.clarityRating)),
          completeness_rating: mean(rows.map((r) => r.completenessRating)),
          usefulness_rating: mean(rows.map((r) => r.usefulnessRating)),
          translation_quality_rating: mean(rows.map((r) => r.translationQualityRating)),
          glossary_correctness_rating: mean(rows.map((r) => r.glossaryCorrectnessRating)),
          helper_usefulness_rating: mean(rows.map((r) => r.helperUsefulnessRating)),
        },
        baseline_averages: Object.fromEntries(
          Object.entries(baselineBuckets)
            .filter(([, vals]) => vals.length > 0)
            .map(([k, vals]) => [k, mean(vals)]),
        ),
        evaluator_breakdown: {
          student: rows.filter((r) => r.evaluatorType === 'student').length,
          bilingual_reviewer: rows.filter((r) => r.evaluatorType === 'bilingual_reviewer').length,
        },
        reviewer_metrics: {
          coverage_samples: coverageVals.length,
          average_key_point_coverage_pct: coverageVals.length > 0 ? mean(coverageVals) : null,
          error_samples: errorVals.length,
          average_translation_error_count: errorVals.length > 0 ? mean(errorVals) : null,
          total_translation_errors: errorVals.reduce((a, b) => a + b, 0),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/v1/evaluation/export', requireAuth, async (_req, res, next) => {
    try {
      const rows = await db
        .select()
        .from(evaluationResponses)
        .orderBy(asc(evaluationResponses.id));

      res.json({
        count: rows.length,
        responses: rows.map((r) => ({
          id: r.id,
          evaluator_type: r.evaluatorType,
          lecture_id: r.lectureId,
          accuracy_rating: r.accuracyRating,
          clarity_rating: r.clarityRating,
          completeness_rating: r.completenessRating,
          usefulness_rating: r.usefulnessRating,
          translation_quality_rating: r.translationQualityRating,
          glossary_correctness_rating: r.glossaryCorrectnessRating,
          helper_usefulness_rating: r.helperUsefulnessRating,
          sus_score: r.susScore,
          baseline_comparison: r.baselineComparisonJson
            ? safeParseJson<unknown>(r.baselineComparisonJson, null)
            : null,
          key_point_coverage_pct: r.keyPointCoveragePct,
          translation_error_count: r.translationErrorCount,
          comments: r.comments,
          created_at: toIso(r.createdAt),
        })),
      });
    } catch (error) {
      next(error);
    }
  });

  // Error handler for API routes (never leak raw database errors)
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ServiceError) {
      res.status(err.statusCode).json({ error: err.title, detail: err.message });
      return;
    }
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({
          error: 'File too large',
          detail: 'The uploaded file exceeds the allowed size limit. Please upload a smaller file or paste the lecture text directly.',
        });
        return;
      }
      res.status(400).json({
        error: 'Upload error',
        detail: err.message || 'Could not process the uploaded file.',
      });
      return;
    }
    const errWithType = err as { type?: string; status?: number };
    if (errWithType?.type === 'entity.too.large' || errWithType?.status === 413) {
      res.status(413).json({
        error: 'Request too large',
        detail: 'The submitted lecture content is too large. Please try a shorter section.',
      });
      return;
    }
    console.error('Unhandled API error:', err);
    const pgCode = getPgErrorCode(err);
    if (pgCode) {
      res.status(500).json({
        error: 'Database error',
        detail: 'Database query failed. Please try again later.',
      });
      return;
    }
    const safeMessage =
      err instanceof Error && err.message.startsWith('Database ')
        ? err.message
        : 'An unexpected error occurred. Please try again.';
    res.status(500).json({ error: 'Internal server error', detail: safeMessage });
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LectureMind server listening on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL && !process.env.VITEST && !process.env.NODE_TEST_CONTEXT) {
  void startServer();
}
