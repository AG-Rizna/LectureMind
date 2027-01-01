var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  apiUsageLogs: () => apiUsageLogs,
  commPhrases: () => commPhrases,
  commTranslations: () => commTranslations,
  evaluationResponses: () => evaluationResponses,
  glossaryTerms: () => glossaryTerms,
  lectures: () => lectures,
  lecturesRelations: () => lecturesRelations,
  quickRevisions: () => quickRevisions,
  summaries: () => summaries,
  summariesRelations: () => summariesRelations,
  summaryLanguages: () => summaryLanguages,
  uploadedMaterials: () => uploadedMaterials,
  users: () => users,
  usersRelations: () => usersRelations
});
import { relations } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex
} from "drizzle-orm/pg-core";
var users, lectures, uploadedMaterials, summaries, summaryLanguages, quickRevisions, glossaryTerms, commTranslations, commPhrases, evaluationResponses, apiUsageLogs, usersRelations, lecturesRelations, summariesRelations;
var init_schema = __esm({
  "src/db/schema.ts"() {
    users = pgTable("users", {
      id: serial("id").primaryKey(),
      uid: text("uid").notNull().unique(),
      fullName: text("full_name").notNull(),
      registrationNo: text("registration_no").unique(),
      email: text("email").notNull().unique(),
      passwordHash: text("password_hash"),
      role: text("role").notNull().default("student"),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    lectures = pgTable("lectures", {
      id: serial("id").primaryKey(),
      userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
      title: text("title").notNull(),
      subject: text("subject").notNull(),
      sourceLanguage: text("source_language").notNull(),
      createdAt: timestamp("created_at").defaultNow().notNull(),
      updatedAt: timestamp("updated_at").defaultNow().notNull()
    });
    uploadedMaterials = pgTable("uploaded_materials", {
      id: serial("id").primaryKey(),
      lectureId: integer("lecture_id").references(() => lectures.id, { onDelete: "cascade" }).notNull(),
      inputType: text("input_type").notNull(),
      originalFilename: text("original_filename"),
      fileSizeBytes: integer("file_size_bytes"),
      pageCount: integer("page_count"),
      extractedText: text("extracted_text").notNull(),
      contentHash: text("content_hash").notNull(),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    summaries = pgTable("summaries", {
      id: serial("id").primaryKey(),
      lectureId: integer("lecture_id").references(() => lectures.id, { onDelete: "cascade" }).notNull(),
      summaryLength: text("summary_length").notNull(),
      includeGlossary: boolean("include_glossary").notNull().default(true),
      chunkCount: integer("chunk_count").notNull().default(1),
      estimatedCostUsd: doublePrecision("estimated_cost_usd").notNull().default(0),
      isSavedToLibrary: boolean("is_saved_to_library").notNull().default(false),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    summaryLanguages = pgTable(
      "summary_languages",
      {
        id: serial("id").primaryKey(),
        summaryId: integer("summary_id").references(() => summaries.id, { onDelete: "cascade" }).notNull(),
        language: text("language").notNull(),
        summaryText: text("summary_text").notNull(),
        keyPointsJson: text("key_points_json").notNull(),
        modelUsed: text("model_used").notNull(),
        tokensUsed: integer("tokens_used").notNull().default(0),
        createdAt: timestamp("created_at").defaultNow().notNull()
      },
      (table) => [uniqueIndex("summary_languages_summary_lang_idx").on(table.summaryId, table.language)]
    );
    quickRevisions = pgTable(
      "quick_revisions",
      {
        id: serial("id").primaryKey(),
        summaryId: integer("summary_id").references(() => summaries.id, { onDelete: "cascade" }).notNull(),
        language: text("language").notNull(),
        mcqsJson: text("mcqs_json").notNull(),
        flashcardsJson: text("flashcards_json").notNull(),
        shortQuestionsJson: text("short_questions_json").notNull(),
        modelUsed: text("model_used").notNull(),
        tokensUsed: integer("tokens_used").notNull().default(0),
        createdAt: timestamp("created_at").defaultNow().notNull()
      },
      (table) => [uniqueIndex("quick_revisions_summary_lang_idx").on(table.summaryId, table.language)]
    );
    glossaryTerms = pgTable("glossary_terms", {
      id: serial("id").primaryKey(),
      lectureId: integer("lecture_id").references(() => lectures.id, { onDelete: "cascade" }).notNull(),
      termEn: text("term_en").notNull(),
      meaningSi: text("meaning_si").notNull(),
      meaningTa: text("meaning_ta").notNull(),
      explanation: text("explanation"),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    commTranslations = pgTable("comm_translations", {
      id: serial("id").primaryKey(),
      userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
      sinhalaInput: text("sinhala_input").notNull(),
      tamilMeaning: text("tamil_meaning").notNull(),
      suggestedSinhalaReply: text("suggested_sinhala_reply"),
      replyTamilPronunciation: text("reply_tamil_pronunciation"),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    commPhrases = pgTable("comm_phrases", {
      id: serial("id").primaryKey(),
      situation: text("situation").notNull(),
      sinhalaPhrase: text("sinhala_phrase").notNull(),
      tamilPronunciation: text("tamil_pronunciation").notNull(),
      tamilMeaning: text("tamil_meaning").notNull(),
      isCurated: boolean("is_curated").notNull().default(false),
      userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    evaluationResponses = pgTable("evaluation_responses", {
      id: serial("id").primaryKey(),
      userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
      lectureId: integer("lecture_id").references(() => lectures.id, { onDelete: "set null" }),
      evaluatorType: text("evaluator_type").notNull().default("student"),
      accuracyRating: integer("accuracy_rating").notNull(),
      clarityRating: integer("clarity_rating").notNull(),
      completenessRating: integer("completeness_rating").notNull(),
      usefulnessRating: integer("usefulness_rating").notNull(),
      translationQualityRating: integer("translation_quality_rating").notNull(),
      glossaryCorrectnessRating: integer("glossary_correctness_rating").notNull(),
      helperUsefulnessRating: integer("helper_usefulness_rating").notNull(),
      susAnswersJson: text("sus_answers_json").notNull(),
      susScore: doublePrecision("sus_score").notNull(),
      baselineComparisonJson: text("baseline_comparison_json"),
      keyPointCoveragePct: doublePrecision("key_point_coverage_pct"),
      translationErrorCount: integer("translation_error_count"),
      comments: text("comments"),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    apiUsageLogs = pgTable("api_usage_logs", {
      id: serial("id").primaryKey(),
      userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
      operation: text("operation").notNull(),
      provider: text("provider").notNull(),
      model: text("model").notNull(),
      promptTokens: integer("prompt_tokens").notNull().default(0),
      completionTokens: integer("completion_tokens").notNull().default(0),
      estimatedCostUsd: doublePrecision("estimated_cost_usd").notNull().default(0),
      usageDate: text("usage_date").notNull(),
      createdAt: timestamp("created_at").defaultNow().notNull()
    });
    usersRelations = relations(users, ({ many }) => ({
      lectures: many(lectures),
      commTranslations: many(commTranslations),
      commPhrases: many(commPhrases),
      evaluationResponses: many(evaluationResponses),
      apiUsageLogs: many(apiUsageLogs)
    }));
    lecturesRelations = relations(lectures, ({ one, many }) => ({
      user: one(users, { fields: [lectures.userId], references: [users.id] }),
      uploadedMaterials: many(uploadedMaterials),
      summaries: many(summaries),
      glossaryTerms: many(glossaryTerms)
    }));
    summariesRelations = relations(summaries, ({ one, many }) => ({
      lecture: one(lectures, { fields: [summaries.lectureId], references: [lectures.id] }),
      versions: many(summaryLanguages),
      quickRevisions: many(quickRevisions)
    }));
  }
});

// src/db/index.ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
function buildPoolConfig() {
  const databaseUrl = (process.env["DATABASE_URL"] || "").trim().replace(/^['"]|['"]$/g, "");
  const isServerless = Boolean("1");
  if (databaseUrl) {
    const isLocal = databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1");
    const disableSsl = process.env["PGSSLMODE"] === "disable" || isLocal;
    const sslCa = (process.env["DATABASE_SSL_CA"] || "").trim();
    return {
      connectionString: databaseUrl,
      ssl: disableSsl ? false : sslCa ? { ca: sslCa, rejectUnauthorized: true } : { rejectUnauthorized: false },
      max: isServerless ? 5 : 10,
      idleTimeoutMillis: 3e4,
      connectionTimeoutMillis: 15e3
    };
  }
  return {
    host: process.env["SQL_HOST"],
    user: process.env["SQL_USER"],
    password: process.env["SQL_PASSWORD"],
    database: process.env["SQL_DB_NAME"],
    max: isServerless ? 5 : 10,
    idleTimeoutMillis: 3e4,
    connectionTimeoutMillis: 15e3
  };
}
var createPool, pool, db;
var init_db = __esm({
  "src/db/index.ts"() {
    init_schema();
    createPool = () => {
      if (!global._postgresPool) {
        global._postgresPool = new Pool(buildPoolConfig());
        global._postgresPool.on("error", (err) => {
          console.error("Unexpected error on idle SQL pool client:", err);
        });
      }
      return global._postgresPool;
    };
    pool = createPool();
    db = drizzle(pool, { schema: schema_exports });
  }
});

// server/auth.ts
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { and, count, eq, inArray } from "drizzle-orm";
function todayDateString() {
  return (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
}
function hashPassword(password) {
  const salt = bcrypt.genSaltSync(10);
  return bcrypt.hashSync(password, salt);
}
function verifyPassword(plainPassword, passwordHash) {
  try {
    return bcrypt.compareSync(plainPassword, passwordHash);
  } catch {
    return false;
  }
}
function createAccessToken(subject, extraClaims = {}) {
  return jwt.sign({ sub: String(subject), ...extraClaims }, JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: ACCESS_TOKEN_EXPIRE_SECONDS
  });
}
function decodeAccessToken(token) {
  try {
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
    return typeof decoded === "object" && decoded !== null ? decoded : null;
  } catch {
    return null;
  }
}
async function getDailyOperationUsage(userId, operations) {
  if (operations.length === 0) return 0;
  try {
    const today = todayDateString();
    const [row] = await db.select({ total: count() }).from(apiUsageLogs).where(
      and(
        eq(apiUsageLogs.userId, userId),
        eq(apiUsageLogs.usageDate, today),
        inArray(apiUsageLogs.operation, operations)
      )
    );
    return Number(row?.total ?? 0);
  } catch (error) {
    console.error("Error computing daily operation usage:", error);
    throw new Error("Database query failed. Please try again later.", { cause: error });
  }
}
async function buildUserOut(user) {
  const dailyUsed = await getDailyOperationUsage(user.id, ["summarize"]);
  const dailyLimit = Number.parseInt(process.env.DAILY_SUMMARY_LIMIT_PER_USER || "0", 10) || 0;
  return {
    id: user.id,
    full_name: user.fullName,
    registration_no: user.registrationNo ?? "",
    email: user.email,
    role: user.role,
    daily_limit: dailyLimit,
    daily_used: dailyUsed,
    daily_remaining: dailyLimit > 0 ? Math.max(0, dailyLimit - dailyUsed) : null,
    created_at: user.createdAt instanceof Date ? user.createdAt.toISOString() : String(user.createdAt)
  };
}
function rateLimit(scope, maxRequests, windowSeconds) {
  return (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || "local";
    const key = `${scope}:${ip}`;
    const now = Date.now();
    const cutoff = now - windowSeconds * 1e3;
    const timestamps = (rateBuckets.get(key) || []).filter((t) => t > cutoff);
    if (timestamps.length >= maxRequests) {
      res.status(429).json({
        error: "Rate limit exceeded",
        detail: "Too many requests in a short time. Please wait a moment and try again."
      });
      return;
    }
    timestamps.push(now);
    rateBuckets.set(key, timestamps);
    next();
  };
}
var configuredJwtSecret, JWT_SECRET, ACCESS_TOKEN_EXPIRE_SECONDS, rateBuckets;
var init_auth = __esm({
  "server/auth.ts"() {
    init_db();
    init_schema();
    configuredJwtSecret = (process.env.JWT_SECRET || "").trim();
    if (!configuredJwtSecret && "1") {
      console.warn(
        "Warning: JWT_SECRET is not set. Sessions will be invalidated across restarts and serverless cold starts."
      );
    }
    JWT_SECRET = configuredJwtSecret || crypto.randomBytes(32).toString("hex");
    ACCESS_TOKEN_EXPIRE_SECONDS = 1440 * 60;
    rateBuckets = /* @__PURE__ */ new Map();
  }
});

// server/glossaryKb.ts
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function isValidTechnicalTerm(term, meaningSi = "", meaningTa = "") {
  const cleaned = term.replace(/\s+/g, " ").trim();
  if (cleaned.length < 2) return false;
  const lower = cleaned.toLowerCase();
  if (NON_TECHNICAL_STOPWORDS.has(lower)) return false;
  if (/^[a-z]{2,6}\s*\d{3,4}[a-z]?$/.test(lower)) return false;
  if (/^(chapter|lecture|unit|week|slide|part|section)\b/.test(lower)) return false;
  if (/\s(to|of|in|for|and|the)$/.test(lower)) return false;
  if (/^(dr|prof|mr|mrs|ms|miss|rev|eng)\.?\s+/.test(lower)) return false;
  const combinedMeanings = `${meaningSi} ${meaningTa}`.toLowerCase();
  if (PLACEHOLDER_PATTERNS.some((p) => combinedMeanings.includes(p))) {
    return false;
  }
  return true;
}
function extractGroundedGlossaryTerms(text2, maxTerms = 8) {
  const candidates = [];
  const occupiedSpans = [];
  const sortedKb = [...TECHNICAL_GLOSSARY_KB].sort(
    (a, b) => b.term_en.length - a.term_en.length
  );
  for (const entry of sortedKb) {
    const regex = new RegExp(`\\b${escapeRegExp(entry.term_en)}\\b`, "i");
    const match = regex.exec(text2);
    if (!match) continue;
    const start = match.index;
    const end = start + match[0].length;
    if (occupiedSpans.some(([s, e]) => s <= start && end <= e)) {
      continue;
    }
    occupiedSpans.push([start, end]);
    candidates.push({ start, len: entry.term_en.length, entry: { ...entry } });
  }
  candidates.sort((a, b) => a.start - b.start || b.len - a.len);
  return candidates.slice(0, maxTerms).map((c) => c.entry);
}
function isTermGroundedInSource(term, sourceText) {
  if (!sourceText) return true;
  const srcLower = sourceText.toLowerCase();
  const termLower = term.trim().toLowerCase();
  if (srcLower.includes(termLower)) return true;
  const parenMatch = /^(.+?)\s*\(([^)]+)\)$/.exec(termLower);
  if (parenMatch) {
    const mainPart = parenMatch[1].trim();
    const acronym = parenMatch[2].trim();
    if (srcLower.includes(mainPart) || acronym.length >= 2 && new RegExp(`\\b${escapeRegExp(acronym)}\\b`).test(srcLower)) {
      return true;
    }
  }
  const sigWords = (termLower.match(/[a-z0-9]+/g) || []).filter((w) => w.length >= 4);
  if (sigWords.length > 0 && sigWords.every((w) => srcLower.includes(w))) {
    return true;
  }
  return false;
}
function filterGlossaryItems(items, sourceText, enforceSourceGrounding = false) {
  const clean = [];
  const seen = /* @__PURE__ */ new Set();
  for (const item of items) {
    const term = String(item?.term_en ?? "").trim();
    const si = String(item?.meaning_si ?? "").trim();
    const ta = String(item?.meaning_ta ?? "").trim();
    const exp = String(item?.explanation ?? "").trim();
    if (!term || !si || !ta) continue;
    if (!isValidTechnicalTerm(term, si, ta)) continue;
    if (enforceSourceGrounding && sourceText && !isTermGroundedInSource(term, sourceText)) {
      continue;
    }
    const key = term.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push({
      term_en: term,
      meaning_si: si,
      meaning_ta: ta,
      explanation: exp
    });
  }
  return clean;
}
var TECHNICAL_GLOSSARY_KB, NON_TECHNICAL_STOPWORDS, PLACEHOLDER_PATTERNS;
var init_glossaryKb = __esm({
  "server/glossaryKb.ts"() {
    TECHNICAL_GLOSSARY_KB = [
      {
        term_en: "Software Engineering",
        meaning_si: "\u0DB8\u0DD8\u0DAF\u0DD4\u0D9A\u0DCF\u0D82\u0D9C \u0D89\u0D82\u0DA2\u0DD2\u0DB1\u0DDA\u0DBB\u0DD4 \u0DC0\u0DD2\u0DAF\u0DCA\u200D\u0DBA\u0DCF\u0DC0",
        meaning_ta: "\u0BAE\u0BC6\u0BA9\u0BCD\u0BAA\u0BCA\u0BB0\u0BC1\u0BB3\u0BCD \u0BAA\u0BCA\u0BB1\u0BBF\u0BAF\u0BBF\u0BAF\u0BB2\u0BCD",
        explanation: "Systematic application of engineering principles to design, develop, test, and maintain software systems."
      },
      {
        term_en: "Software Development Life Cycle",
        meaning_si: "\u0DB8\u0DD8\u0DAF\u0DD4\u0D9A\u0DCF\u0D82\u0D9C \u0DC3\u0D82\u0DC0\u0DBB\u0DCA\u0DB0\u0DB1 \u0DA2\u0DD3\u0DC0\u0DB1 \u0DA0\u0D9A\u0DCA\u200D\u0DBB\u0DBA (SDLC)",
        meaning_ta: "\u0BAE\u0BC6\u0BA9\u0BCD\u0BAA\u0BCA\u0BB0\u0BC1\u0BB3\u0BCD \u0B89\u0BB0\u0BC1\u0BB5\u0BBE\u0B95\u0BCD\u0B95 \u0BB5\u0BBE\u0BB4\u0BCD\u0B95\u0BCD\u0B95\u0BC8\u0B9A\u0BCD \u0B9A\u0BC1\u0BB4\u0BB1\u0BCD\u0B9A\u0BBF (SDLC)",
        explanation: "Structured sequence of phases (planning, requirements, design, coding, testing, maintenance) used to build software."
      },
      {
        term_en: "SDLC",
        meaning_si: "\u0DB8\u0DD8\u0DAF\u0DD4\u0D9A\u0DCF\u0D82\u0D9C \u0DC3\u0D82\u0DC0\u0DBB\u0DCA\u0DB0\u0DB1 \u0DA2\u0DD3\u0DC0\u0DB1 \u0DA0\u0D9A\u0DCA\u200D\u0DBB\u0DBA",
        meaning_ta: "\u0BAE\u0BC6\u0BA9\u0BCD\u0BAA\u0BCA\u0BB0\u0BC1\u0BB3\u0BCD \u0B89\u0BB0\u0BC1\u0BB5\u0BBE\u0B95\u0BCD\u0B95 \u0BB5\u0BBE\u0BB4\u0BCD\u0B95\u0BCD\u0B95\u0BC8\u0B9A\u0BCD \u0B9A\u0BC1\u0BB4\u0BB1\u0BCD\u0B9A\u0BBF",
        explanation: "Framework defining the stages of software creation from initial requirements analysis to deployment and maintenance."
      },
      {
        term_en: "Agile",
        meaning_si: "\u0DA0\u0DB4\u0DBD / \u0D9A\u0DCA\u200D\u0DBB\u0DB8\u0DC0\u0DDA\u0DAF\u0DD3 \u0DB4\u0DD4\u0DB1\u0DBB\u0DCF\u0DC0\u0DBB\u0DCA\u0DAD\u0DB1 \u0DC3\u0D82\u0DC0\u0DBB\u0DCA\u0DB0\u0DB1\u0DBA",
        meaning_ta: "\u0BB5\u0BBF\u0BB0\u0BC8\u0BB5\u0BC1 \u0BAE\u0BC6\u0BA9\u0BCD\u0BAA\u0BCA\u0BB0\u0BC1\u0BB3\u0BCD \u0B89\u0BB0\u0BC1\u0BB5\u0BBE\u0B95\u0BCD\u0B95 \u0BAE\u0BC1\u0BB1\u0BC8\u0BAE\u0BC8 (Agile)",
        explanation: "Iterative software development approach emphasizing short delivery cycles, continuous feedback, and adaptability."
      },
      {
        term_en: "Waterfall",
        meaning_si: "\u0DAF\u0DD2\u0DBA\u0D87\u0DBD\u0DD2 \u0D9A\u0DCA\u200D\u0DBB\u0DB8\u0DC0\u0DDA\u0DAF\u0DBA",
        meaning_ta: "\u0BA8\u0BC0\u0BB0\u0BCD\u0BB5\u0BC0\u0BB4\u0BCD\u0B9A\u0BCD\u0B9A\u0BBF \u0BAE\u0BBE\u0BA4\u0BBF\u0BB0\u0BBF (Waterfall)",
        explanation: "Sequential software process model where each phase must finish before the next begins."
      },
      {
        term_en: "Scrum",
        meaning_si: "\u0DC3\u0DCA\u0D9A\u0DCA\u200D\u0DBB\u0DB8\u0DCA \u0D9A\u0DCA\u200D\u0DBB\u0DB8\u0DC0\u0DDA\u0DAF\u0DBA",
        meaning_ta: "\u0BB8\u0BCD\u0B95\u0BCD\u0BB0\u0BAE\u0BCD \u0B9A\u0BC6\u0BAF\u0BB2\u0BCD\u0BAE\u0BC1\u0BB1\u0BC8",
        explanation: "Popular Agile framework organizing work into fixed-length sprints with defined team roles and daily stand-ups."
      },
      {
        term_en: "Sprint",
        meaning_si: "\u0D9A\u0DD9\u0DA7\u0DD2 \u0DC3\u0D82\u0DC0\u0DBB\u0DCA\u0DB0\u0DB1 \u0DC0\u0DCF\u0DBB\u0DBA",
        meaning_ta: "\u0B95\u0BC1\u0BB1\u0BC1\u0B95\u0BBF\u0BAF \u0B89\u0BB0\u0BC1\u0BB5\u0BBE\u0B95\u0BCD\u0B95\u0B9A\u0BCD \u0B9A\u0BC1\u0BB4\u0BB1\u0BCD\u0B9A\u0BBF (Sprint)",
        explanation: "Time-boxed iteration (typically 1\u20134 weeks) in Agile/Scrum during which a usable increment is completed."
      },
      {
        term_en: "Requirements Engineering",
        meaning_si: "\u0D85\u0DC0\u0DC1\u0DCA\u200D\u0DBA\u0DAD\u0DCF \u0D89\u0D82\u0DA2\u0DD2\u0DB1\u0DDA\u0DBB\u0DD4\u0D9A\u0DBB\u0DAB\u0DBA",
        meaning_ta: "\u0BA4\u0BC7\u0BB5\u0BC8\u0B95\u0BB3\u0BCD \u0BAA\u0BCA\u0BB1\u0BBF\u0BAF\u0BBF\u0BAF\u0BB2\u0BCD",
        explanation: "Process of eliciting, analyzing, specifying, and validating stakeholder needs for a software system."
      },
      {
        term_en: "Functional Requirement",
        meaning_si: "\u0D9A\u0DCA\u200D\u0DBB\u0DD2\u0DBA\u0DCF\u0D9A\u0DCF\u0DBB\u0DD3 \u0D85\u0DC0\u0DC1\u0DCA\u200D\u0DBA\u0DAD\u0DCF\u0DC0\u0DBA",
        meaning_ta: "\u0B9A\u0BC6\u0BAF\u0BB2\u0BCD\u0BAA\u0BBE\u0B9F\u0BCD\u0B9F\u0BC1\u0BA4\u0BCD \u0BA4\u0BC7\u0BB5\u0BC8",
        explanation: "Specification describing a specific behavior, service, or function a software system must perform."
      },
      {
        term_en: "Non-Functional Requirement",
        meaning_si: "\u0D9A\u0DCA\u200D\u0DBB\u0DD2\u0DBA\u0DCF\u0D9A\u0DCF\u0DBB\u0DD3 \u0DB1\u0DDC\u0DC0\u0DB1 \u0D85\u0DC0\u0DC1\u0DCA\u200D\u0DBA\u0DAD\u0DCF\u0DC0\u0DBA",
        meaning_ta: "\u0B9A\u0BC6\u0BAF\u0BB2\u0BCD\u0BAA\u0BBE\u0B9F\u0BB1\u0BCD\u0BB1 \u0BA4\u0BC7\u0BB5\u0BC8",
        explanation: "Quality attribute or constraint on a system, such as security, performance, reliability, or usability."
      },
      {
        term_en: "Software Architecture",
        meaning_si: "\u0DB8\u0DD8\u0DAF\u0DD4\u0D9A\u0DCF\u0D82\u0D9C \u0D9C\u0DD8\u0DC4 \u0DB1\u0DD2\u0DBB\u0DCA\u0DB8\u0DCF\u0DAB \u0DC1\u0DD2\u0DBD\u0DCA\u0DB4\u0DBA",
        meaning_ta: "\u0BAE\u0BC6\u0BA9\u0BCD\u0BAA\u0BCA\u0BB0\u0BC1\u0BB3\u0BCD \u0B95\u0B9F\u0BCD\u0B9F\u0BAE\u0BC8\u0BAA\u0BCD\u0BAA\u0BC1",
        explanation: "High-level structural organization of software components, their relationships, and design principles."
      },
      {
        term_en: "Verification",
        meaning_si: "\u0DC3\u0DAD\u0DCA\u200D\u0DBA\u0DCF\u0DB4\u0DB1\u0DBA",
        meaning_ta: "\u0B9A\u0BB0\u0BBF\u0BAA\u0BBE\u0BB0\u0BCD\u0BA4\u0BCD\u0BA4\u0BB2\u0BCD",
        explanation: "Checking whether software conforms to its technical specification ('Are we building the product right?')."
      },
      {
        term_en: "Validation",
        meaning_si: "\u0DC0\u0DBD\u0D82\u0D9C\u0DD4\u0D9A\u0DBB\u0DAB\u0DBA",
        meaning_ta: "\u0B89\u0BB1\u0BC1\u0BA4\u0BBF\u0BAA\u0BCD\u0BAA\u0B9F\u0BC1\u0BA4\u0BCD\u0BA4\u0BB2\u0BCD",
        explanation: "Checking whether software meets real user needs ('Are we building the right product?')."
      },
      {
        term_en: "Quality Assurance",
        meaning_si: "\u0DAD\u0DAD\u0DCA\u0DAD\u0DCA\u0DC0 \u0DC3\u0DC4\u0DAD\u0DD2\u0D9A\u0DBA",
        meaning_ta: "\u0BA4\u0BB0 \u0B89\u0BB1\u0BC1\u0BA4\u0BBF\u0BAA\u0BCD\u0BAA\u0BBE\u0B9F\u0BC1",
        explanation: "Planned systematic activities ensuring software processes and products meet quality standards."
      },
      {
        term_en: "Maintainability",
        meaning_si: "\u0DB1\u0DA9\u0DAD\u0DCA\u0DAD\u0DD4 \u0D9A\u0DD2\u0DBB\u0DD3\u0DB8\u0DDA \u0DC4\u0DD0\u0D9A\u0DD2\u0DBA\u0DCF\u0DC0",
        meaning_ta: "\u0BAA\u0BB0\u0BBE\u0BAE\u0BB0\u0BBF\u0BAA\u0BCD\u0BAA\u0BC1\u0BA4\u0BCD \u0BA4\u0BA9\u0BCD\u0BAE\u0BC8",
        explanation: "Ease with which software can be modified to fix defects, improve performance, or adapt to new needs."
      },
      {
        term_en: "Prototype",
        meaning_si: "\u0DB8\u0DD6\u0DBD\u0DCF\u0D9A\u0DD8\u0DAD\u0DD2\u0DBA",
        meaning_ta: "\u0BAE\u0BC1\u0BA9\u0BCD\u0BAE\u0BBE\u0BA4\u0BBF\u0BB0\u0BBF (Prototype)",
        explanation: "Early working model built to test design concepts and gather user feedback before full implementation."
      },
      {
        term_en: "Use Case",
        meaning_si: "\u0DB7\u0DCF\u0DC0\u0DD2\u0DAD \u0D85\u0DC0\u0DC3\u0DCA\u0DAE\u0DCF\u0DC0",
        meaning_ta: "\u0BAA\u0BAF\u0BA9\u0BCD\u0BAA\u0BBE\u0B9F\u0BCD\u0B9F\u0BC1 \u0BA8\u0BBF\u0BB2\u0BC8",
        explanation: "Description of how an actor interacts with a system to achieve a specific goal."
      },
      {
        term_en: "UML",
        meaning_si: "\u0D92\u0D9A\u0DCF\u0DB6\u0DAF\u0DCA\u0DB0 \u0D86\u0D9A\u0DD8\u0DAD\u0DD2\u0D9A\u0DBB\u0DAB \u0DB7\u0DCF\u0DC2\u0DCF\u0DC0",
        meaning_ta: "\u0B92\u0BB0\u0BC1\u0B99\u0BCD\u0B95\u0BBF\u0BA3\u0BC8\u0BA8\u0BCD\u0BA4 \u0BAE\u0BBE\u0BA4\u0BBF\u0BB0\u0BBF\u0BAF\u0BBE\u0B95\u0BCD\u0B95 \u0BAE\u0BCA\u0BB4\u0BBF (UML)",
        explanation: "Standardized visual modeling language used to specify, visualize, and document software systems."
      },
      {
        term_en: "Version Control",
        meaning_si: "\u0D85\u0DB1\u0DD4\u0DC0\u0DCF\u0DAF \u0DB4\u0DCF\u0DBD\u0DB1\u0DBA",
        meaning_ta: "\u0BAA\u0BA4\u0BBF\u0BAA\u0BCD\u0BAA\u0BC1\u0B95\u0BCD \u0B95\u0B9F\u0BCD\u0B9F\u0BC1\u0BAA\u0BCD\u0BAA\u0BBE\u0B9F\u0BC1",
        explanation: "System that tracks source code changes over time and supports team collaboration (e.g., Git)."
      },
      {
        term_en: "Stakeholder",
        meaning_si: "\u0DB4\u0DCF\u0DBB\u0DCA\u0DC1\u0DCA\u0DC0\u0D9A\u0DBB\u0DD4",
        meaning_ta: "\u0BAA\u0B99\u0BCD\u0B95\u0BC1\u0BA4\u0BBE\u0BB0\u0BB0\u0BCD",
        explanation: "Any person or group (users, clients, developers, managers) affected by or involved in a project."
      },
      {
        term_en: "Modularity",
        meaning_si: "\u0DB8\u0DDC\u0DA9\u0DD2\u0DBA\u0DD4\u0DBD\u0DBB\u0DCA \u0DB6\u0DC0",
        meaning_ta: "\u0B95\u0BC2\u0BB1\u0BC1\u0BA8\u0BBF\u0BB2\u0BC8 \u0BB5\u0B9F\u0BBF\u0BB5\u0BAE\u0BC8\u0BAA\u0BCD\u0BAA\u0BC1 (Modularity)",
        explanation: "Dividing a software system into independent, interchangeable components with clear interfaces."
      },
      {
        term_en: "Abstraction",
        meaning_si: "\u0DC0\u0DD2\u0DBA\u0DD4\u0D9A\u0DCA\u0DAD\u0D9A\u0DBB\u0DAB\u0DBA",
        meaning_ta: "\u0B85\u0BB0\u0BC1\u0BB5\u0BAE\u0BBE\u0B95\u0BCD\u0B95\u0BB2\u0BCD (Abstraction)",
        explanation: "Hiding complex internal implementation details while exposing only essential features."
      },
      {
        term_en: "Encapsulation",
        meaning_si: "\u0D86\u0DC0\u0DBB\u0DAB\u0DD3\u0D9A\u0DBB\u0DAB\u0DBA (Encapsulation)",
        meaning_ta: "\u0B89\u0BB1\u0BC8\u0BAA\u0BCD\u0BAA\u0BCA\u0BA4\u0BBF\u0BAF\u0BBE\u0B95\u0BCD\u0B95\u0BAE\u0BCD (Encapsulation)",
        explanation: "Bundling data and methods operating on that data within a single unit while restricting direct access."
      },
      {
        term_en: "Inheritance",
        meaning_si: "\u0D8B\u0DBB\u0DD4\u0DB8\u0DBA",
        meaning_ta: "\u0BAE\u0BB0\u0BAA\u0BC1\u0BB0\u0BBF\u0BAE\u0BAE\u0BCD",
        explanation: "OOP mechanism allowing a class to acquire properties and behaviors from a parent class."
      },
      {
        term_en: "Polymorphism",
        meaning_si: "\u0DB6\u0DC4\u0DD4\u0DBB\u0DD6\u0DB4\u0DAD\u0DCF\u0DC0",
        meaning_ta: "\u0BAA\u0BB2\u0BCD\u0BB2\u0BC1\u0BB0\u0BC1\u0BA4\u0BCD\u0BA4\u0BCB\u0BB1\u0BCD\u0BB1\u0BAE\u0BCD",
        explanation: "Ability of different classes to respond to the same interface or method call in class-specific ways."
      },
      {
        term_en: "Database Normalization",
        meaning_si: "\u0DAF\u0DAD\u0DCA\u0DAD \u0DC3\u0DB8\u0DD4\u0DAF\u0DCF\u0DBA \u0DC3\u0DCF\u0DB8\u0DCF\u0DB1\u0DCA\u200D\u0DBA\u0D9A\u0DBB\u0DAB\u0DBA",
        meaning_ta: "\u0BA4\u0BB0\u0BB5\u0BC1\u0BA4\u0BCD\u0BA4\u0BB3 \u0B87\u0BAF\u0BB2\u0BCD\u0BAA\u0BBE\u0B95\u0BCD\u0B95\u0BAE\u0BCD",
        explanation: "Organizing relational tables to reduce data redundancy and improve data integrity."
      },
      {
        term_en: "Normalization",
        meaning_si: "\u0DC3\u0DCF\u0DB8\u0DCF\u0DB1\u0DCA\u200D\u0DBA\u0D9A\u0DBB\u0DAB\u0DBA",
        meaning_ta: "\u0B87\u0BAF\u0BB2\u0BCD\u0BAA\u0BBE\u0B95\u0BCD\u0B95\u0BAE\u0BCD (Normalization)",
        explanation: "Structuring relational tables through normal forms (1NF, 2NF, 3NF) to prevent update anomalies."
      },
      {
        term_en: "Primary Key",
        meaning_si: "\u0DB4\u0DCA\u200D\u0DBB\u0DCF\u0DAE\u0DB8\u0DD2\u0D9A \u0DBA\u0DAD\u0DD4\u0DBB",
        meaning_ta: "\u0BAE\u0BC1\u0BA4\u0BA9\u0BCD\u0BAE\u0BC8 \u0BB5\u0BBF\u0B9A\u0BC8",
        explanation: "Column or combination of columns that uniquely identifies every row in a relational database table."
      },
      {
        term_en: "Foreign Key",
        meaning_si: "\u0DC0\u0DD2\u0DAF\u0DDA\u0DC1\u0DD3\u0DBA \u0DBA\u0DAD\u0DD4\u0DBB",
        meaning_ta: "\u0B85\u0BAF\u0BB2\u0BCD \u0BB5\u0BBF\u0B9A\u0BC8",
        explanation: "Attribute referencing the primary key of another table to enforce referential integrity."
      },
      {
        term_en: "Data Redundancy",
        meaning_si: "\u0DAF\u0DAD\u0DCA\u0DAD \u0D85\u0DAD\u0DD2\u0DBB\u0DD2\u0D9A\u0DCA\u0DAD\u0DAD\u0DCF\u0DC0",
        meaning_ta: "\u0BA4\u0BB0\u0BB5\u0BC1 \u0BAE\u0BBF\u0B95\u0BC8\u0BAE\u0BC8",
        explanation: "Unnecessary duplication of identical data across multiple places in a database."
      },
      {
        term_en: "Redundancy",
        meaning_si: "\u0D85\u0DAD\u0DD2\u0DBB\u0DD2\u0D9A\u0DCA\u0DAD\u0DAD\u0DCF\u0DC0",
        meaning_ta: "\u0BAE\u0BBF\u0B95\u0BC8\u0BAE\u0BC8",
        explanation: "Duplication of data or system components beyond what is strictly necessary."
      },
      {
        term_en: "Data Integrity",
        meaning_si: "\u0DAF\u0DAD\u0DCA\u0DAD \u0D85\u0D9B\u0DAB\u0DCA\u0DA9\u0DAD\u0DCF\u0DC0",
        meaning_ta: "\u0BA4\u0BB0\u0BB5\u0BC1 \u0B92\u0BB0\u0BC1\u0BAE\u0BC8\u0BAA\u0BCD\u0BAA\u0BBE\u0B9F\u0BC1",
        explanation: "Accuracy, consistency, and reliability of data throughout its lifecycle."
      },
      {
        term_en: "Relational Database",
        meaning_si: "\u0DC3\u0DB8\u0DCA\u0DB6\u0DB1\u0DCA\u0DB0\u0DAD\u0DCF \u0DAF\u0DAD\u0DCA\u0DAD \u0DC3\u0DB8\u0DD4\u0DAF\u0DCF\u0DBA",
        meaning_ta: "\u0B89\u0BB1\u0BB5\u0BC1\u0BA8\u0BBF\u0BB2\u0BC8\u0BA4\u0BCD \u0BA4\u0BB0\u0BB5\u0BC1\u0BA4\u0BCD\u0BA4\u0BB3\u0BAE\u0BCD",
        explanation: "Database storing structured data in linked tables (relations) of rows and columns."
      },
      {
        term_en: "SQL",
        meaning_si: "\u0DC0\u0DCA\u200D\u0DBA\u0DD4\u0DC4\u0D9C\u0DAD \u0DC0\u0DD2\u0DB8\u0DC3\u0DD4\u0DB8\u0DCA \u0DB7\u0DCF\u0DC2\u0DCF\u0DC0",
        meaning_ta: "\u0B95\u0B9F\u0BCD\u0B9F\u0BAE\u0BC8\u0B95\u0BCD\u0B95\u0BAA\u0BCD\u0BAA\u0B9F\u0BCD\u0B9F \u0BB5\u0BBF\u0BA9\u0BB5\u0BB2\u0BCD \u0BAE\u0BCA\u0BB4\u0BBF (SQL)",
        explanation: "Standard programming language used to query, define, and manipulate relational databases."
      },
      {
        term_en: "Transaction",
        meaning_si: "\u0D9C\u0DB1\u0DD4\u0DAF\u0DD9\u0DB1\u0DD4\u0DC0",
        meaning_ta: "\u0BAA\u0BB0\u0BBF\u0BB5\u0BB0\u0BCD\u0BA4\u0BCD\u0BA4\u0BA9\u0BC8 (Transaction)",
        explanation: "Logical unit of database work that executes completely or rolls back cleanly (ACID properties)."
      },
      {
        term_en: "Algorithm",
        meaning_si: "\u0D87\u0DBD\u0DCA\u0D9C\u0DDC\u0DBB\u0DD2\u0DAD\u0DB8\u0DBA",
        meaning_ta: "\u0BAA\u0B9F\u0BBF\u0BAE\u0BC1\u0BB1\u0BC8\u0BA4\u0BCD \u0BA4\u0BC0\u0BB0\u0BCD\u0BB5\u0BC1 (Algorithm)",
        explanation: "Finite, unambiguous sequence of step-by-step instructions to solve a computational problem."
      },
      {
        term_en: "Data Structure",
        meaning_si: "\u0DAF\u0DAD\u0DCA\u0DAD \u0DC0\u0DCA\u200D\u0DBA\u0DD4\u0DC4\u0DBA",
        meaning_ta: "\u0BA4\u0BB0\u0BB5\u0BC1\u0B95\u0BCD \u0B95\u0B9F\u0BCD\u0B9F\u0BAE\u0BC8\u0BAA\u0BCD\u0BAA\u0BC1",
        explanation: "Specialized format for organizing, storing, and accessing data efficiently in memory."
      },
      {
        term_en: "Binary Tree",
        meaning_si: "\u0DAF\u0DCA\u0DC0\u0DD2\u0DB8\u0DBA \u0D9C\u0DC3",
        meaning_ta: "\u0B87\u0BB0\u0BC1\u0BAE \u0BAE\u0BB0\u0BAE\u0BCD (Binary Tree)",
        explanation: "Hierarchical tree data structure in which each node has at most two children."
      },
      {
        term_en: "Recursion",
        meaning_si: "\u0DB4\u0DD4\u0DB1\u0DBB\u0DCF\u0DC0\u0DBB\u0DCA\u0DAD\u0DB1\u0DBA",
        meaning_ta: "\u0BAE\u0BC0\u0BB3\u0BCD\u0B9A\u0BC1\u0BB0\u0BC1\u0BB3\u0BCD (Recursion)",
        explanation: "Technique where a function solves a problem by calling itself on smaller subproblems."
      },
      {
        term_en: "Operating System",
        meaning_si: "\u0DB8\u0DD9\u0DC4\u0DD9\u0DBA\u0DD4\u0DB8\u0DCA \u0DB4\u0DAF\u0DCA\u0DB0\u0DAD\u0DD2\u0DBA",
        meaning_ta: "\u0B87\u0BAF\u0B95\u0BCD\u0B95 \u0BAE\u0BC1\u0BB1\u0BC8\u0BAE\u0BC8",
        explanation: "System software managing computer hardware, memory, processes, and user applications."
      },
      {
        term_en: "Process Scheduling",
        meaning_si: "\u0D9A\u0DCA\u200D\u0DBB\u0DD2\u0DBA\u0DCF\u0DC0\u0DBD\u0DD2 \u0D9A\u0DCF\u0DBD\u0DC3\u0DA7\u0DC4\u0DB1\u0DCA\u0D9C\u0DAD \u0D9A\u0DD2\u0DBB\u0DD3\u0DB8",
        meaning_ta: "\u0B9A\u0BC6\u0BAF\u0BB2\u0BCD\u0BAE\u0BC1\u0BB1\u0BC8 \u0BA4\u0BBF\u0B9F\u0BCD\u0B9F\u0BAE\u0BBF\u0B9F\u0BB2\u0BCD",
        explanation: "OS mechanism deciding which ready process gets CPU execution time and in what order."
      },
      {
        term_en: "Deadlock",
        meaning_si: "\u0D85\u0DC0\u0DC4\u0DD2\u0DBB\u0DAD\u0DCF\u0DC0 (Deadlock)",
        meaning_ta: "\u0BAE\u0BC1\u0B9F\u0B95\u0BCD\u0B95\u0BAE\u0BCD (Deadlock)",
        explanation: "State where two or more processes wait indefinitely for resources held by one another."
      },
      {
        term_en: "Virtual Memory",
        meaning_si: "\u0D85\u0DAD\u0DAE\u0DCA\u200D\u0DBA \u0DB8\u0DAD\u0D9A\u0DBA",
        meaning_ta: "\u0BAE\u0BC6\u0BAF\u0BCD\u0BA8\u0BBF\u0B95\u0BB0\u0BCD \u0BA8\u0BBF\u0BA9\u0BC8\u0BB5\u0B95\u0BAE\u0BCD",
        explanation: "Memory management technique extending physical RAM using disk storage via paging."
      },
      {
        term_en: "OSI Model",
        meaning_si: "OSI \u0DC3\u0DCA\u0DAD\u0DBB \u0D86\u0D9A\u0DD8\u0DAD\u0DD2\u0DBA",
        meaning_ta: "OSI \u0BAA\u0BBF\u0BA3\u0BC8\u0BAF \u0B85\u0B9F\u0BC1\u0B95\u0BCD\u0B95\u0BC1 \u0BAE\u0BBE\u0BA4\u0BBF\u0BB0\u0BBF",
        explanation: "Seven-layer conceptual framework standardizing how network protocols communicate."
      },
      {
        term_en: "HTTP",
        meaning_si: "\u0D85\u0DB0\u0DD2\u0DB4\u0DD9\u0DC5 \u0DC4\u0DD4\u0DC0\u0DB8\u0DCF\u0DBB\u0DD4 \u0DB4\u0DCA\u200D\u0DBB\u0DDC\u0DA7\u0DDD\u0D9A\u0DDD\u0DBD\u0DBA",
        meaning_ta: "\u0BAE\u0BC0\u0BAF\u0BC1\u0BB0\u0BC8 \u0BAA\u0BB0\u0BBF\u0BAE\u0BBE\u0BB1\u0BCD\u0BB1 \u0BA8\u0BC6\u0BB1\u0BBF\u0BAE\u0BC1\u0BB1\u0BC8 (HTTP)",
        explanation: "Application-layer request-response protocol powering communication on the World Wide Web."
      },
      {
        term_en: "REST",
        meaning_si: "RESTful \u0DC0\u0DD9\u0DB6\u0DCA \u0DC3\u0DDA\u0DC0\u0DCF \u0D9C\u0DD8\u0DC4 \u0DB1\u0DD2\u0DBB\u0DCA\u0DB8\u0DCF\u0DAB\u0DBA",
        meaning_ta: "REST \u0B95\u0B9F\u0BCD\u0B9F\u0BAE\u0BC8\u0BAA\u0BCD\u0BAA\u0BC1 \u0BAA\u0BBE\u0BA3\u0BBF",
        explanation: "Stateless architectural style for designing networked APIs over standard HTTP methods."
      },
      {
        term_en: "API",
        meaning_si: "\u0DBA\u0DD9\u0DAF\u0DD4\u0DB8\u0DCA \u0D9A\u0DCA\u200D\u0DBB\u0DB8\u0DBD\u0DDA\u0D9B\u0DB1 \u0D85\u0DAD\u0DD4\u0DBB\u0DD4\u0DB8\u0DD4\u0DC4\u0DD4\u0DAB\u0DAD",
        meaning_ta: "\u0BAA\u0BAF\u0BA9\u0BCD\u0BAA\u0BBE\u0B9F\u0BCD\u0B9F\u0BC1 \u0BA8\u0BBF\u0BB0\u0BB2\u0BBE\u0B95\u0BCD\u0B95 \u0B87\u0B9F\u0BC8\u0BAE\u0BC1\u0B95\u0BAE\u0BCD (API)",
        explanation: "Defined contract enabling different software components or services to communicate cleanly."
      },
      {
        term_en: "Authentication",
        meaning_si: "\u0DC3\u0DAD\u0DCA\u200D\u0DBA\u0DCF\u0DB4\u0DB1\u0DBA / \u0D85\u0DB1\u0DB1\u0DCA\u200D\u0DBA\u0DAD\u0DCF \u0DAD\u0DC4\u0DC0\u0DD4\u0DBB\u0DD4 \u0D9A\u0DD2\u0DBB\u0DD3\u0DB8",
        meaning_ta: "\u0B85\u0B99\u0BCD\u0B95\u0BC0\u0B95\u0BBE\u0BB0 \u0B9A\u0BB0\u0BBF\u0BAA\u0BBE\u0BB0\u0BCD\u0BAA\u0BCD\u0BAA\u0BC1",
        explanation: "Verifying the identity of a user or system before granting access."
      },
      {
        term_en: "Encryption",
        meaning_si: "\u0DC3\u0D82\u0D9A\u0DDA\u0DAD\u0DCF\u0D82\u0D9A\u0DB1\u0DBA",
        meaning_ta: "\u0BAE\u0BB1\u0BC8\u0BAF\u0BBE\u0B95\u0BCD\u0B95\u0BAE\u0BCD",
        explanation: "Converting readable plaintext into unreadable ciphertext to protect confidentiality."
      },
      {
        term_en: "Debugging",
        meaning_si: "\u0DAF\u0DDD\u0DC2 \u0DB1\u0DD2\u0DBB\u0DCF\u0D9A\u0DBB\u0DAB\u0DBA",
        meaning_ta: "\u0BAA\u0BBF\u0BB4\u0BC8 \u0BA4\u0BBF\u0BB0\u0BC1\u0BA4\u0BCD\u0BA4\u0BAE\u0BCD",
        explanation: "Locating, analyzing, and fixing errors or unexpected behaviors in software code."
      },
      {
        term_en: "Testing",
        meaning_si: "\u0DB8\u0DD8\u0DAF\u0DD4\u0D9A\u0DCF\u0D82\u0D9C \u0DB4\u0DBB\u0DD3\u0D9A\u0DCA\u0DC2\u0DCF\u0DC0",
        meaning_ta: "\u0BAE\u0BC6\u0BA9\u0BCD\u0BAA\u0BCA\u0BB0\u0BC1\u0BB3\u0BCD \u0B9A\u0BCB\u0BA4\u0BA9\u0BC8",
        explanation: "Executing software under controlled conditions to detect defects and verify requirements."
      }
    ];
    NON_TECHNICAL_STOPWORDS = /* @__PURE__ */ new Set([
      "chapter",
      "lecture",
      "slide",
      "slides",
      "unit",
      "module",
      "section",
      "page",
      "week",
      "part",
      "topic",
      "introduction",
      "introduction to",
      "overview",
      "summary",
      "conclusion",
      "university",
      "faculty",
      "department",
      "dept",
      "course",
      "course code",
      "course title",
      "credit value",
      "subject",
      "semester",
      "lecturer",
      "probationary",
      "professor",
      "instructor",
      "student",
      "students",
      "assignment",
      "exam",
      "intended learning",
      "learning outcomes",
      "vavuniya",
      "colombo",
      "moratuwa",
      "peradeniya",
      "the",
      "this",
      "that"
    ]);
    PLACEHOLDER_PATTERNS = ["\u0DC0\u0DD2\u0DC2\u0DBA \u0DB4\u0DAF\u0DBA", "\u0BA4\u0BCA\u0BB4\u0BBF\u0BB2\u0BCD\u0BA8\u0BC1\u0B9F\u0BCD\u0BAA\u0B9A\u0BCD \u0B9A\u0BCA\u0BB2\u0BCD", "placeholder", "n/a", "unknown"];
  }
});

// src/utils/summaryFormat.ts
function isBulletContinuation(afterDash) {
  const trimmed = afterDash.trim();
  if (trimmed.length < 3) return false;
  if (/^\d+(\.\d+)?(\s|$)/.test(trimmed) && trimmed.length < 18) return false;
  return true;
}
function splitInlineDashes(line, forceIfLong) {
  const parts = line.split(/[ \t]+-[ \t]+/);
  if (parts.length <= 1) return [line];
  const hasMultipleDashes = parts.length >= 3;
  const result = [];
  let buffer = parts[0];
  for (let i = 1; i < parts.length; i += 1) {
    const next = parts[i];
    const prevTrimmed = buffer.trimEnd();
    const prevEndsBoundary = /[.!?।:)]$/.test(prevTrimmed);
    const prevIsHeading = /^#{1,4}[ \t]+/.test(prevTrimmed);
    const shouldSplit = isBulletContinuation(next) && (prevIsHeading && (hasMultipleDashes || next.trim().length >= 28 || prevTrimmed.length + next.length > 90) || hasMultipleDashes || prevEndsBoundary && (next.trim().length >= 16 || forceIfLong));
    if (shouldSplit) {
      result.push(buffer.trim());
      buffer = `- ${next.trim()}`;
    } else {
      buffer = `${buffer} - ${next}`;
    }
  }
  if (buffer.trim()) {
    result.push(buffer.trim());
  }
  return result;
}
function splitInlineNumberedList(line) {
  if (!/(?:^|\s)1\.\s+\S/.test(line) || !/\s2\.\s+\S/.test(line)) {
    return [line];
  }
  const withBreaks = line.replace(
    /((?:^#{1,4}[ \t]+[^\n]+?|[.!?।:)]))[ \t]+(\d{1,2}\.[ \t]+(?=\S))/g,
    "$1\n$2"
  );
  const afterHeading = withBreaks.replace(/^(#{1,4}[ \t]+[^0-9\n]{3,80}?)[ \t]+(1\.[ \t]+)/, "$1\n\n$2");
  return afterHeading.split("\n").map((s) => s.trim()).filter(Boolean);
}
function splitOverlongHeading(line) {
  const match = line.match(/^(#{1,4})[ \t]+(.+)$/);
  if (!match) return [line];
  const hashes = match[1];
  const rest = match[2].trim();
  if (rest.length <= 120) return [line];
  const boundaryMatch = rest.match(/^(.{6,95}?(?:[.!?।]|\)|:))[ \t]+(.{20,})$/);
  if (boundaryMatch) {
    const heading = boundaryMatch[1].replace(/:$/, "").trim();
    const body = boundaryMatch[2].trim();
    return [`${hashes} ${heading}`, "", body];
  }
  return [rest];
}
function normalizeSummaryMarkdown(text2) {
  if (!text2) return "";
  let normalized = String(text2).replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  normalized = normalized.replace(/([^\n#])[ \t]+(#{2,4}[ \t]+)/g, "$1\n\n$2");
  normalized = normalized.replace(/[ \t]+•[ \t]+/g, "\n- ");
  const rawLines = normalized.split("\n");
  const out = [];
  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (out.length > 0 && out[out.length - 1] !== "") {
        out.push("");
      }
      continue;
    }
    const isHeading = /^#{1,4}[ \t]+/.test(trimmed);
    const dashSplit = splitInlineDashes(trimmed, isHeading || trimmed.length > 140);
    for (const part of dashSplit) {
      const numberedSplit = splitInlineNumberedList(part);
      for (const seg of numberedSplit) {
        const safeParts = splitOverlongHeading(seg);
        for (const s of safeParts) {
          if (s === "") {
            if (out.length > 0 && out[out.length - 1] !== "") out.push("");
            continue;
          }
          if (/^#{1,4}[ \t]+/.test(s) && out.length > 0 && out[out.length - 1] !== "") {
            out.push("");
          }
          out.push(s);
          if (/^#{1,4}[ \t]+/.test(s)) {
            out.push("");
          }
        }
      }
    }
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
var init_summaryFormat = __esm({
  "src/utils/summaryFormat.ts"() {
  }
});

// server/lectureLogic.ts
import crypto2 from "node:crypto";
function isUniversityEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  const atIndex = normalized.indexOf("@");
  if (atIndex <= 0 || atIndex !== normalized.lastIndexOf("@")) return false;
  const domain = normalized.slice(atIndex + 1);
  if (!domain || !domain.includes(".")) return false;
  return domain === "stu.vau.ac.lk" || domain.endsWith(".ac.lk");
}
function detectSourceLanguage(text2) {
  if (!text2) return "English";
  const sinhalaChars = (text2.match(/[\u0D80-\u0DFF]/g) || []).length;
  const tamilChars = (text2.match(/[\u0B80-\u0BFF]/g) || []).length;
  const latinChars = (text2.match(/[A-Za-z]/g) || []).length;
  const total = sinhalaChars + tamilChars + latinChars;
  if (total === 0) return "English";
  const siRatio = sinhalaChars / total;
  const taRatio = tamilChars / total;
  if (sinhalaChars >= 15 && siRatio >= 0.15 && sinhalaChars >= tamilChars) {
    return "Sinhala";
  }
  if (tamilChars >= 15 && taRatio >= 0.15 && tamilChars > sinhalaChars) {
    return "Tamil";
  }
  if (sinhalaChars > latinChars && sinhalaChars >= tamilChars) {
    return "Sinhala";
  }
  if (tamilChars > latinChars && tamilChars > sinhalaChars) {
    return "Tamil";
  }
  return "English";
}
function matchesTargetLanguageScript(text2, targetLanguage) {
  const sample = String(text2 || "").trim();
  if (!sample) return false;
  const sinhalaChars = (sample.match(/[\u0D80-\u0DFF]/g) || []).length;
  const tamilChars = (sample.match(/[\u0B80-\u0BFF]/g) || []).length;
  const latinChars = (sample.match(/[A-Za-z]/g) || []).length;
  if (targetLanguage === "Simple English" || targetLanguage === "English") {
    const nonLatinIndic = sinhalaChars + tamilChars;
    if (latinChars < 10) return false;
    return nonLatinIndic === 0 || latinChars / (latinChars + nonLatinIndic) >= 0.78;
  }
  const regex = targetLanguage === "Tamil" ? /[\u0B80-\u0BFF]/g : targetLanguage === "Sinhala" ? /[\u0D80-\u0DFF]/g : null;
  if (!regex) return true;
  const targetChars = (sample.match(regex) || []).length;
  const otherIndicChars = targetLanguage === "Tamil" ? sinhalaChars : tamilChars;
  if (targetChars < 12) return false;
  if (otherIndicChars > targetChars * 0.25) return false;
  return targetChars / (targetChars + latinChars) >= 0.25 || targetChars >= latinChars * 0.4;
}
function matchesSummaryVersionScript(summaryText, keyPoints, targetLanguage) {
  if (!matchesTargetLanguageScript(summaryText, targetLanguage)) return false;
  const nonEmptyPoints = (keyPoints || []).map((p) => String(p || "").trim()).filter(Boolean);
  if (nonEmptyPoints.length === 0) return true;
  const combinedPoints = nonEmptyPoints.join(" ");
  return matchesTargetLanguageScript(combinedPoints, targetLanguage);
}
function computeContentHash(text2) {
  return crypto2.createHash("sha256").update(text2.trim(), "utf8").digest("hex");
}
function chunkText(text2, maxChars = CHUNK_MAX_CHARS) {
  const cleaned = text2.trim();
  if (cleaned.length <= maxChars) return [cleaned];
  const paragraphs = cleaned.split("\n\n").map((p) => p.trim()).filter(Boolean);
  const chunks = [];
  let current = "";
  for (const para of paragraphs) {
    if (para.length > maxChars) {
      if (current) {
        chunks.push(current.trim());
        current = "";
      }
      for (let i = 0; i < para.length; i += maxChars) {
        chunks.push(para.slice(i, i + maxChars).trim());
      }
      continue;
    }
    if (current.length + para.length + 2 <= maxChars) {
      current = current ? `${current}

${para}` : para;
    } else {
      chunks.push(current.trim());
      current = para;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [cleaned.slice(0, maxChars)];
}
function estimateProcessingCost(text2, summaryLength, includeGlossary, provider = "demo", model = "demo-offline-v1") {
  const chunks = chunkText(text2);
  const inputTokens = Math.max(1, Math.ceil(text2.length / 4));
  let outputTokens = summaryLength === "short" ? 450 : summaryLength === "medium" ? 750 : 1200;
  if (includeGlossary) outputTokens += 260;
  if (chunks.length > 1) outputTokens += chunks.length * 200;
  const costUsd = inputTokens / 1e6 * 0.1 + outputTokens / 1e6 * 0.4;
  return {
    estimated_chunks: chunks.length,
    estimated_input_tokens: inputTokens,
    estimated_output_tokens: outputTokens,
    estimated_cost_usd: Number(costUsd.toFixed(6)),
    provider,
    model
  };
}
function cleanSinglePageText(rawText) {
  if (!rawText) return "";
  let text2 = rawText.normalize("NFC").replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\0/g, "");
  text2 = text2.replace(/([A-Za-z]{2,})-\n([a-z]{2,})/g, "$1$2");
  const cleanedLines = [];
  for (const line of text2.split("\n")) {
    let ln = line.replace(/[ \t]+/g, " ").trim();
    if (!ln) {
      if (cleanedLines.length > 0 && cleanedLines[cleanedLines.length - 1] !== "") {
        cleanedLines.push("");
      }
      continue;
    }
    if (PAGE_NUMBER_LINE_RE.test(ln)) continue;
    ln = ln.replace(BULLET_PREFIX_RE, "- ");
    cleanedLines.push(ln);
  }
  return cleanedLines.join("\n").trim();
}
function stripRepeatedHeadersFooters(pages) {
  if (pages.length < 4) return pages;
  const counts = /* @__PURE__ */ new Map();
  for (const page of pages) {
    const uniqueLines = new Set(
      page.text.split("\n").map((l) => l.trim()).filter(Boolean)
    );
    for (const ln of uniqueLines) {
      if (ln.length <= 95 && !ln.startsWith("- ")) {
        counts.set(ln, (counts.get(ln) ?? 0) + 1);
      }
    }
  }
  const threshold = Math.max(3, Math.floor(pages.length * 0.4));
  const boilerplate = /* @__PURE__ */ new Set();
  for (const [ln, count2] of counts.entries()) {
    if (count2 >= threshold) boilerplate.add(ln);
  }
  if (boilerplate.size === 0) return pages;
  return pages.map((page) => ({
    ...page,
    text: page.text.split("\n").filter((ln) => !boilerplate.has(ln.trim())).join("\n").trim()
  }));
}
function assemblePageSections(pages) {
  const filtered = stripRepeatedHeadersFooters(pages);
  const sections = [];
  let pagesWithText = 0;
  for (const page of filtered) {
    if (!page.text) continue;
    const header = `--- Slide/Page ${page.pageNum}${page.usedOcr ? " (OCR) ---" : " ---"}`;
    sections.push(`${header}
${page.text}`);
    if (page.text.replace(/\s+/g, "").length >= 15) {
      pagesWithText += 1;
    }
  }
  return {
    assembled: sections.join("\n\n").trim(),
    pagesWithText
  };
}
function isMetadataOnly(text2) {
  const lines = text2.split("\n").map((l) => l.trim()).filter(Boolean);
  const contentLines = [];
  for (const ln of lines) {
    const low = ln.toLowerCase();
    if (ln.startsWith("--- ") && ln.endsWith(" ---")) continue;
    if (/^(chapter|lecture|unit|week|slide)\s*\d*$/.test(low)) continue;
    if (/^[a-z]{2,6}\s*\d{3,4}/.test(low)) continue;
    if (/^(dr|prof|mr|mrs|ms|miss)\b/.test(low) && (low.includes("lecturer") || low.includes("university") || low.includes("|"))) {
      continue;
    }
    if (ln.split(/\s+/).length >= 5) contentLines.push(ln);
  }
  return contentLines.length < 2;
}
function analyzeTextDensity(text2, pageCount, pagesWithText) {
  const words = text2.match(/\S+/g) || [];
  const wordCount = words.length;
  const charCount = text2.trim().length;
  const avgCharsPerPage = charCount / Math.max(1, pageCount);
  const isLowText = wordCount < 40 || charCount < 220 || isMetadataOnly(text2) || pageCount >= 3 && (pagesWithText / pageCount < 0.4 || avgCharsPerPage < 55);
  const warning = isLowText ? `Very little lecture content could be extracted (${wordCount} words across ${pagesWithText} of ${pageCount} pages \u2014 mostly title/header lines or scanned slides). Please paste your lecture text below or upload a text-based PDF/DOCX/notes instead of generating a sparse summary.` : null;
  return { wordCount, isLowText, warning };
}
function calculateSusScore(answers) {
  let total = 0;
  answers.forEach((val, idx) => {
    total += idx % 2 === 0 ? val - 1 : 5 - val;
  });
  return Number((total * 2.5).toFixed(2));
}
function sanitizeQuickRevisionData(rawData) {
  const mcqs = [];
  const rawMcqs = Array.isArray(rawData.mcqs) ? rawData.mcqs : [];
  for (const item of rawMcqs) {
    if (!item || typeof item !== "object") continue;
    const rec = item;
    const q = String(rec.question ?? "").trim();
    const opts = Array.isArray(rec.options) ? rec.options.map((o) => String(o ?? "").trim()).filter(Boolean).slice(0, 4) : [];
    if (!q || opts.length < 2) continue;
    let idx = Number.parseInt(String(rec.correct_index ?? 0), 10);
    if (!Number.isFinite(idx) || idx < 0 || idx >= opts.length) idx = 0;
    const exp = String(rec.explanation ?? "").trim() || null;
    mcqs.push({ question: q, options: opts, correct_index: idx, explanation: exp });
  }
  const flashcards = [];
  const rawCards = Array.isArray(rawData.flashcards) ? rawData.flashcards : [];
  for (const item of rawCards) {
    if (!item || typeof item !== "object") continue;
    const rec = item;
    const front = String(rec.front ?? "").trim();
    const back = String(rec.back ?? "").trim();
    if (front && back) flashcards.push({ front, back });
  }
  const short_questions = [];
  const rawSq = Array.isArray(rawData.short_questions) ? rawData.short_questions : [];
  for (const item of rawSq) {
    if (!item || typeof item !== "object") continue;
    const rec = item;
    const question = String(rec.question ?? "").trim();
    const answer = String(rec.answer ?? "").trim();
    if (question && answer) short_questions.push({ question, answer });
  }
  return {
    mcqs: mcqs.slice(0, 8),
    flashcards: flashcards.slice(0, 8),
    short_questions: short_questions.slice(0, 8)
  };
}
function isNoiseLine(raw) {
  const line = raw.trim().replace(/^[●•\-*\s]+/, "");
  if (line.length < 12) return true;
  const low = line.toLowerCase();
  if (line.startsWith("--- ") && line.endsWith(" ---")) return true;
  if (/^(chapter|lecture|unit|week|slide)\s*\d*$/.test(low)) return true;
  if (/^[a-z]{2,6}\s*\d{3,4}/.test(low)) return true;
  if (/^(dr|prof|mr|mrs|ms|miss)\b/.test(low) && (low.includes("lecturer") || low.includes("university") || low.includes("|"))) {
    return true;
  }
  if (low.startsWith("course code:") || low.startsWith("credit value:") || low.startsWith("theory:")) {
    return true;
  }
  return false;
}
function extractSectionConcepts(textBlock, perSectionLimit = 3) {
  const rawSections = textBlock.split(/(?=^--- Slide\/Page \d+|^## |^Section \d+:)/m);
  const concepts = [];
  for (const sec of rawSections) {
    const lines = sec.split("\n").map((ln) => ln.trim().replace(/^[●•\-*#\s]+/, "").trim()).filter((ln) => ln && !isNoiseLine(ln));
    if (lines.length === 0) continue;
    const secText = lines.join(" ");
    const secSentences = secText.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 16);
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
function demoGenerateJson(userPrompt) {
  const taskMatch = /TASK_TYPE:\s*(\w+)/.exec(userPrompt);
  const taskType = taskMatch ? taskMatch[1] : "SUMMARIZE";
  const langMatch = /TARGET_LANGUAGE:\s*([^\n]+)/.exec(userPrompt);
  const targetLang = langMatch ? langMatch[1].trim() : "Tamil";
  const promptTokens = Math.max(50, Math.floor(userPrompt.length / 4));
  const completionTokens = 240;
  if (taskType === "CHUNK_EXTRACT") {
    const bodyMatch2 = /LECTURE_CONTENT:\s*([\s\S]*)$/.exec(userPrompt);
    const content2 = bodyMatch2 ? bodyMatch2[1].trim() : userPrompt;
    let chunkConcepts = extractSectionConcepts(content2, 4);
    if (chunkConcepts.length === 0) {
      chunkConcepts = content2.split(/[.\n!?]+/).map((s) => s.trim()).filter((s) => s.length > 15);
    }
    return {
      data: {
        topics: chunkConcepts.slice(0, 3),
        chunk_summary: chunkConcepts.slice(0, 4).join(" ") || content2.slice(0, 320),
        key_points: chunkConcepts.length > 0 ? chunkConcepts : [content2.slice(0, 200)],
        formulas_and_examples: []
      },
      promptTokens,
      completionTokens,
      modelUsed: "demo-offline-v1",
      provider: "demo"
    };
  }
  if (taskType === "HELPER_TRANSLATE") {
    const msgMatch = /SINHALA_MESSAGE:\s*([\s\S]*)$/.exec(userPrompt);
    const msg = msgMatch ? msgMatch[1].trim() : "";
    const lower = msg.toLowerCase();
    let data;
    if (lower.includes("assignment") || lower.includes("submit")) {
      data = {
        tamil_meaning: "\u0BA8\u0BBE\u0BB3\u0BC8 assignment-\u0B90 \u0B8E\u0BA4\u0BCD\u0BA4\u0BA9\u0BC8 \u0BAE\u0BA3\u0BBF\u0B95\u0BCD\u0B95\u0BC1 \u0B9A\u0BAE\u0BB0\u0BCD\u0BAA\u0BCD\u0BAA\u0BBF\u0B95\u0BCD\u0B95 \u0BB5\u0BC7\u0BA3\u0BCD\u0B9F\u0BC1\u0BAE\u0BCD?",
        suggested_sinhala_reply: "\u0DB8\u0DA7 \u0DC4\u0DBB\u0DD2\u0DBA\u0DA7\u0DB8 \u0DAF\u0DB1\u0DCA\u0DB1\u0DDA \u0DB1\u0DD0\u0DC4\u0DD0, \u0DB6\u0DBD\u0DBD\u0DCF \u0D9A\u0DD2\u0DBA\u0DB1\u0DCA\u0DB1\u0DB8\u0DCA.",
        reply_tamil_pronunciation: "\u0BAE\u0B9F \u0BB9\u0BB0\u0BBF\u0BAF\u0B9F\u0BAE \u0BA4\u0BA9\u0BCD\u0BA9\u0BC7 \u0BA8\u0BC6\u0BB9\u0BC6, \u0BAA\u0BB2\u0BB2\u0BBE \u0B95\u0BBF\u0BAF\u0BA9\u0BCD\u0BA9\u0BAE\u0BCD."
      };
    } else if (lower.includes("notes")) {
      data = {
        tamil_meaning: "\u0B87\u0BA9\u0BCD\u0BB1\u0BC8\u0BAF lecture notes \u0B8E\u0BA9\u0B95\u0BCD\u0B95\u0BC1 \u0B85\u0BA9\u0BC1\u0BAA\u0BCD\u0BAA \u0BAE\u0BC1\u0B9F\u0BBF\u0BAF\u0BC1\u0BAE\u0BBE?",
        suggested_sinhala_reply: "\u0D94\u0DC0\u0DCA, \u0DB8\u0DB8 \u0DA7\u0DD2\u0D9A\u0D9A\u0DD2\u0DB1\u0DCA \u0D91\u0DC0\u0DB1\u0DCA\u0DB1\u0DB8\u0DCA.",
        reply_tamil_pronunciation: "\u0B92\u0BB5\u0BCD, \u0BAE\u0BAE \u0B9F\u0BBF\u0B95\u0B95\u0BBF\u0BA9\u0BCD \u0B8E\u0BB5\u0BA9\u0BCD\u0BA9\u0BAE\u0BCD."
      };
    } else if (lower.includes("\u0DAD\u0DDA\u0DBB\u0DD4\u0DAB\u0DDA \u0DB1\u0DD0\u0DC4\u0DD0")) {
      data = {
        tamil_meaning: "\u0B8E\u0BA9\u0B95\u0BCD\u0B95\u0BC1 \u0B87\u0BA4\u0BC1 \u0BAA\u0BC1\u0BB0\u0BBF\u0BAF\u0BB5\u0BBF\u0BB2\u0BCD\u0BB2\u0BC8 \u2014 \u0BA4\u0BAF\u0BB5\u0BC1\u0B9A\u0BC6\u0BAF\u0BCD\u0BA4\u0BC1 \u0BAE\u0BC0\u0BA3\u0BCD\u0B9F\u0BC1\u0BAE\u0BCD \u0BB5\u0BBF\u0BB3\u0B95\u0BCD\u0B95 \u0BAE\u0BC1\u0B9F\u0BBF\u0BAF\u0BC1\u0BAE\u0BBE?",
        suggested_sinhala_reply: "\u0D85\u0DB4\u0DD2 \u0DB8\u0DDA\u0D9A \u0D91\u0D9A\u0DA7 \u0DB6\u0DBD\u0DB8\u0DD4\u0DAF?",
        reply_tamil_pronunciation: "\u0B85\u0BAA\u0BBF \u0BAE\u0BC7\u0B95 \u0B8E\u0B95\u0B9F \u0BAA\u0BB2\u0BAE\u0BC1\u0BA4?"
      };
    } else {
      data = {
        tamil_meaning: `\u0B9A\u0B95 \u0BAE\u0BBE\u0BA3\u0BB5\u0BB0\u0BCD \u0B9A\u0BC6\u0BAF\u0BCD\u0BA4\u0BBF\u0BAF\u0BBF\u0BA9\u0BCD \u0BA4\u0BAE\u0BBF\u0BB4\u0BCD \u0BAA\u0BCA\u0BB0\u0BC1\u0BB3\u0BCD: "${msg}" (\u0B87\u0BA4\u0BC8 LMS / \u0BB5\u0B95\u0BC1\u0BAA\u0BCD\u0BAA\u0BC1 \u0B95\u0BC1\u0BB1\u0BBF\u0BAA\u0BCD\u0BAA\u0BC1\u0B95\u0BB3\u0BC1\u0B9F\u0BA9\u0BCD \u0B9A\u0BB0\u0BBF\u0BAA\u0BBE\u0BB0\u0BCD\u0B95\u0BCD\u0B95\u0BB5\u0BC1\u0BAE\u0BCD).`,
        suggested_sinhala_reply: "\u0DC4\u0DBB\u0DD2, \u0DB8\u0DB8 \u0D92\u0D9A \u0DB6\u0DBD\u0DBD\u0DCF \u0D9A\u0DD2\u0DBA\u0DB1\u0DCA\u0DB1\u0DB8\u0DCA.",
        reply_tamil_pronunciation: "\u0BB9\u0BB0\u0BBF, \u0BAE\u0BAE \u0B8F\u0B95 \u0BAA\u0BB2\u0BB2\u0BBE \u0B95\u0BBF\u0BAF\u0BA9\u0BCD\u0BA9\u0BAE\u0BCD."
      };
    }
    return {
      data,
      promptTokens,
      completionTokens: 120,
      modelUsed: "demo-offline-v1",
      provider: "demo"
    };
  }
  if (taskType === "HELPER_PHRASES") {
    const sitMatch = /SITUATION:\s*([^\n]+)/.exec(userPrompt);
    const sit = sitMatch ? sitMatch[1].trim() : "Everyday";
    return {
      data: {
        phrases: [
          {
            sinhala_phrase: "\u0DB8\u0DA7 \u0DB8\u0DDA \u0D9A\u0DDC\u0DA7\u0DC3 \u0D86\u0DB4\u0DC4\u0DD4 \u0DB4\u0DD0\u0DC4\u0DD0\u0DAF\u0DD2\u0DBD\u0DD2 \u0D9A\u0DBB\u0DB1\u0DCA\u0DB1 \u0DB4\u0DD4\u0DC5\u0DD4\u0DC0\u0DB1\u0DCA\u0DAF?",
            tamil_pronunciation: "\u0BAE\u0B9F \u0BAE\u0BC7 \u0B95\u0BCA\u0B9F\u0B9A \u0B86\u0BAA\u0BB9\u0BC1 \u0BAA\u0BC6\u0BB9\u0BC6\u0BA4\u0BBF\u0BB2\u0BBF \u0B95\u0BB0\u0BA9\u0BCD\u0BA9 \u0BAA\u0BC1\u0BB3\u0BC1\u0BB5\u0BA9\u0BCD\u0BA4?",
            tamil_meaning: `(${sit}) \u0B87\u0BA8\u0BCD\u0BA4\u0BAA\u0BCD \u0BAA\u0B95\u0BC1\u0BA4\u0BBF\u0BAF\u0BC8 \u0B8E\u0BA9\u0B95\u0BCD\u0B95\u0BC1 \u0BAE\u0BC0\u0BA3\u0BCD\u0B9F\u0BC1\u0BAE\u0BCD \u0BB5\u0BBF\u0BB3\u0B95\u0BCD\u0B95 \u0BAE\u0BC1\u0B9F\u0BBF\u0BAF\u0BC1\u0BAE\u0BBE?`
          },
          {
            sinhala_phrase: "\u0D85\u0DB4\u0DD2 \u0DB8\u0DDA\u0D9A \u0D91\u0D9A\u0DA7 \u0DB6\u0DBD\u0DB8\u0DD4\u0DAF?",
            tamil_pronunciation: "\u0B85\u0BAA\u0BBF \u0BAE\u0BC7\u0B95 \u0B8E\u0B95\u0B9F \u0BAA\u0BB2\u0BAE\u0BC1\u0BA4?",
            tamil_meaning: `(${sit}) \u0BA8\u0BBE\u0BAE\u0BCD \u0B87\u0BA4\u0BC8 \u0B92\u0BA9\u0BCD\u0BB1\u0BBE\u0B95\u0BAA\u0BCD \u0BAA\u0BBE\u0BB0\u0BCD\u0B95\u0BCD\u0B95\u0BB2\u0BBE\u0BAE\u0BBE?`
          }
        ]
      },
      promptTokens,
      completionTokens: 140,
      modelUsed: "demo-offline-v1",
      provider: "demo"
    };
  }
  if (taskType === "QUICK_REVISION") {
    const bodyMatch2 = /LECTURE_CONTENT:\s*([\s\S]*)$/.exec(userPrompt);
    const content2 = bodyMatch2 ? bodyMatch2[1].trim() : userPrompt;
    let concepts = extractSectionConcepts(content2, 3);
    if (concepts.length === 0) {
      concepts = content2.split(/[.\n!?]+/).map((s) => s.trim()).filter((s) => s.length > 16);
    }
    if (concepts.length === 0) concepts = [content2.slice(0, 180)];
    const terms = extractGroundedGlossaryTerms(content2, 6);
    const mcqs = concepts.slice(0, 5).map((concept, idx) => ({
      question: `(${targetLang}) Which statement accurately reflects concept ${idx + 1} from this lecture?`,
      options: [
        concept.slice(0, 140),
        "It is unrelated to the lecture syllabus.",
        "It replaces all hardware components automatically.",
        "None of the lecture notes mention this topic."
      ],
      correct_index: 0,
      explanation: `Directly stated in the lecture: ${concept.slice(0, 120)}`
    }));
    const flashcards = terms.length >= 3 ? terms.map((t) => ({
      front: t.term_en,
      back: targetLang === "Tamil" ? t.meaning_ta : targetLang === "Sinhala" ? t.meaning_si : t.explanation
    })) : [
      ...terms.map((t) => ({
        front: t.term_en,
        back: targetLang === "Tamil" ? t.meaning_ta : targetLang === "Sinhala" ? t.meaning_si : t.explanation
      })),
      ...concepts.slice(0, 4).map((c, idx) => ({
        front: `Key Concept ${idx + 1}`,
        back: c.slice(0, 180)
      }))
    ];
    const short_questions = concepts.slice(0, 5).map((concept, idx) => ({
      question: `Briefly explain concept ${idx + 1} covered in this lecture.`,
      answer: concept.slice(0, 220)
    }));
    return {
      data: {
        mcqs,
        flashcards: flashcards.slice(0, 6),
        short_questions
      },
      promptTokens,
      completionTokens: 260,
      modelUsed: "demo-offline-v1",
      provider: "demo"
    };
  }
  const origMatch = /ORIGINAL_SOURCE:\s*([\s\S]*)$/.exec(userPrompt);
  const bodyMatch = /LECTURE_CONTENT:\s*([\s\S]*)$/.exec(userPrompt);
  const content = origMatch ? origMatch[1].trim() : bodyMatch ? bodyMatch[1].trim() : userPrompt;
  const lengthMatch = /SUMMARY_LENGTH:\s*(\w+)/i.exec(userPrompt);
  const lengthMode = lengthMatch ? lengthMatch[1].toLowerCase() : "detailed";
  const isShort = lengthMode === "short" || userPrompt.slice(0, 250).toLowerCase().includes("short");
  const isMedium = lengthMode === "medium";
  let sectionCandidates = extractSectionConcepts(content, isShort ? 2 : isMedium ? 3 : 4);
  if (sectionCandidates.length === 0) {
    const meaningfulLines = content.split("\n").map((ln) => ln.trim().replace(/^[●•\-*\s]+/, "")).filter((ln) => ln && !isNoiseLine(ln));
    const cleanedBody = meaningfulLines.length > 0 ? meaningfulLines.join(" ") : content;
    sectionCandidates = cleanedBody.split(/[.\n!?]+/).map((s) => s.trim()).filter((s) => s.length > 16);
    if (sectionCandidates.length === 0) sectionCandidates = [cleanedBody.slice(0, 220)];
  }
  const maxPoints = isShort ? 5 : isMedium ? 12 : 40;
  let topPoints;
  if (sectionCandidates.length > maxPoints) {
    const step = sectionCandidates.length / maxPoints;
    topPoints = Array.from({ length: maxPoints }, (_, i) => sectionCandidates[Math.floor(i * step)]);
  } else {
    topPoints = sectionCandidates;
  }
  let summarySlice;
  if (isShort) {
    const summaryCount = Math.min(topPoints.length, 6);
    const step = topPoints.length / summaryCount;
    summarySlice = Array.from({ length: summaryCount }, (_, i) => topPoints[Math.floor(i * step)]);
  } else {
    summarySlice = topPoints.slice(0, 24);
  }
  const glossary = extractGroundedGlossaryTerms(content, 12);
  let summaryText;
  let keyPoints;
  if (targetLang === "Tamil") {
    summaryText = isShort ? `## \u0BAE\u0BC1\u0B95\u0BCD\u0B95\u0BBF\u0BAF \u0BA4\u0BB2\u0BC8\u0BAA\u0BCD\u0BAA\u0BC1

\u0B87\u0BA8\u0BCD\u0BA4 \u0BB5\u0BBF\u0BB0\u0BBF\u0BB5\u0BC1\u0BB0\u0BC8\u0B95\u0BCD \u0B95\u0BC1\u0BB1\u0BBF\u0BAA\u0BCD\u0BAA\u0BC1\u0B95\u0BB3\u0BBF\u0BA9\u0BCD \u0B9A\u0BC1\u0BB0\u0BC1\u0B95\u0BCD\u0B95\u0BAE\u0BCD:

${summarySlice.slice(0, 5).map((pt, i) => `${i + 1}. ${pt}`).join("\n")}` : `## 1. \u0BAE\u0BC1\u0B95\u0BCD\u0B95\u0BBF\u0BAF \u0BA4\u0BB2\u0BC8\u0BAA\u0BCD\u0BAA\u0BC1

\u0B87\u0BA8\u0BCD\u0BA4 \u0BB5\u0BBF\u0BB0\u0BBF\u0BB5\u0BC1\u0BB0\u0BC8\u0B95\u0BCD \u0B95\u0BC1\u0BB1\u0BBF\u0BAA\u0BCD\u0BAA\u0BC1\u0B95\u0BB3\u0BBF\u0BA9\u0BCD \u0BAE\u0BC1\u0BB4\u0BC1\u0BAE\u0BC8\u0BAF\u0BBE\u0BA9 \u0B9A\u0BC1\u0BB0\u0BC1\u0B95\u0BCD\u0B95\u0BAE\u0BCD: \u0B85\u0BA9\u0BC8\u0BA4\u0BCD\u0BA4\u0BC1\u0BAA\u0BCD \u0BAA\u0B95\u0BC1\u0BA4\u0BBF\u0B95\u0BB3\u0BBF\u0BB2\u0BC1\u0BAE\u0BCD \u0B89\u0BB3\u0BCD\u0BB3 \u0BAE\u0BC1\u0B95\u0BCD\u0B95\u0BBF\u0BAF \u0B95\u0BCB\u0B9F\u0BCD\u0BAA\u0BBE\u0B9F\u0BC1\u0B95\u0BB3\u0BCD, \u0BB5\u0BB0\u0BC8\u0BAF\u0BB1\u0BC8\u0B95\u0BB3\u0BCD, \u0B9A\u0BC6\u0BAF\u0BB2\u0BCD\u0BAE\u0BC1\u0BB1\u0BC8\u0B95\u0BB3\u0BCD \u0BAE\u0BB1\u0BCD\u0BB1\u0BC1\u0BAE\u0BCD \u0B89\u0BA4\u0BBE\u0BB0\u0BA3\u0B99\u0BCD\u0B95\u0BB3\u0BCD \u0B95\u0BC0\u0BB4\u0BC7 \u0BA4\u0BCA\u0B95\u0BC1\u0B95\u0BCD\u0B95\u0BAA\u0BCD\u0BAA\u0B9F\u0BCD\u0B9F\u0BC1\u0BB3\u0BCD\u0BB3\u0BA9.

## 2. \u0BAE\u0BC1\u0B95\u0BCD\u0B95\u0BBF\u0BAF \u0B95\u0BB0\u0BC1\u0BA4\u0BCD\u0BA4\u0BC1\u0B95\u0BB3\u0BCD

${summarySlice.map((pt) => `- ${pt}`).join("\n")}`;
    keyPoints = topPoints.slice(0, isShort ? 5 : 12).map((pt, i) => `\u0BAE\u0BC1\u0B95\u0BCD\u0B95\u0BBF\u0BAF \u0B95\u0BB0\u0BC1\u0BA4\u0BCD\u0BA4\u0BC1 ${i + 1}: ${pt}`);
  } else if (targetLang === "Sinhala") {
    summaryText = isShort ? `## \u0DB4\u0DCA\u200D\u0DBB\u0DB0\u0DCF\u0DB1 \u0DB8\u0DCF\u0DAD\u0DD8\u0D9A\u0DCF\u0DC0

\u0DB8\u0DD9\u0DB8 \u0DAF\u0DDA\u0DC1\u0DB1 \u0DC3\u0DA7\u0DC4\u0DB1\u0DCA\u0DC0\u0DBD \u0DC3\u0DCF\u0DBB\u0DCF\u0D82\u0DC1\u0DBA:

${summarySlice.slice(0, 5).map((pt, i) => `${i + 1}. ${pt}`).join("\n")}` : `## 1. \u0DB4\u0DCA\u200D\u0DBB\u0DB0\u0DCF\u0DB1 \u0DB8\u0DCF\u0DAD\u0DD8\u0D9A\u0DCF\u0DC0

\u0DB8\u0DD9\u0DB8 \u0DAF\u0DDA\u0DC1\u0DB1 \u0DC3\u0DA7\u0DC4\u0DB1\u0DCA\u0DC0\u0DBD \u0DC3\u0DB8\u0DCA\u0DB4\u0DD6\u0DBB\u0DCA\u0DAB \u0DC3\u0DCF\u0DBB\u0DCF\u0D82\u0DC1\u0DBA: \u0DC3\u0DD2\u0DBA\u0DBD\u0DD4\u0DB8 \u0D9A\u0DDC\u0DA7\u0DC3\u0DCA\u0DC0\u0DBD \u0DB4\u0DCA\u200D\u0DBB\u0DB0\u0DCF\u0DB1 \u0DC3\u0D82\u0D9A\u0DBD\u0DCA\u0DB4, \u0DB1\u0DD2\u0DBB\u0DCA\u0DC0\u0DA0\u0DB1, \u0D9A\u0DCA\u200D\u0DBB\u0DD2\u0DBA\u0DCF\u0DC0\u0DBD\u0DD2 \u0DC3\u0DC4 \u0D8B\u0DAF\u0DCF\u0DC4\u0DBB\u0DAB \u0DB4\u0DC4\u0DAD \u0DB4\u0DBB\u0DD2\u0DAF\u0DD2 \u0DC3\u0D82\u0DC0\u0DD2\u0DB0\u0DCF\u0DB1\u0DBA \u0D9A\u0DBB \u0D87\u0DAD.

## 2. \u0DB4\u0DCA\u200D\u0DBB\u0DB0\u0DCF\u0DB1 \u0D9A\u0DBB\u0DD4\u0DAB\u0DD4

${summarySlice.map((pt) => `- ${pt}`).join("\n")}`;
    keyPoints = topPoints.slice(0, isShort ? 5 : 12).map((pt, i) => `\u0DB4\u0DCA\u200D\u0DBB\u0DB0\u0DCF\u0DB1 \u0D9A\u0DBB\u0DD4\u0DAB ${i + 1}: ${pt}`);
  } else {
    summaryText = isShort ? `## Main Topic

Concise revision overview of the uploaded lecture:

${summarySlice.slice(0, 5).map((pt, i) => `${i + 1}. ${pt}`).join("\n")}` : `## 1. Main Topic

Complete Revision Summary: Key concepts, definitions, processes, and examples from across all lecture sections are organized clearly below.

## 2. Key Points

${summarySlice.map((pt) => `- ${pt}`).join("\n")}`;
    keyPoints = topPoints.slice(0, isShort ? 5 : 12).map((pt, i) => `Key concept ${i + 1}: ${pt}`);
  }
  return {
    data: {
      summary_text: summaryText,
      key_points: keyPoints,
      glossary
    },
    promptTokens,
    completionTokens,
    modelUsed: "demo-offline-v1",
    provider: "demo"
  };
}
function toTimestampIso(value) {
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}
function toEpochMs(value) {
  const ms = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}
function buildDashboardStats(input) {
  const byLanguage = {
    Tamil: 0,
    Sinhala: 0,
    "Simple English": 0
  };
  const seenLangPairs = /* @__PURE__ */ new Set();
  const summaryLangsBySummary = /* @__PURE__ */ new Map();
  for (const row of input.summaryLanguages) {
    const lang = row.targetLanguage;
    const key = `${row.summaryId}:${lang}`;
    if (!seenLangPairs.has(key)) {
      seenLangPairs.add(key);
      if (lang === "Tamil" || lang === "Sinhala" || lang === "Simple English") {
        byLanguage[lang] += 1;
      }
    }
    const list = summaryLangsBySummary.get(row.summaryId) ?? [];
    list.push(row);
    summaryLangsBySummary.set(row.summaryId, list);
  }
  const byLength = { short: 0, detailed: 0 };
  let savedSummaries = 0;
  const latestSummaryByLecture = /* @__PURE__ */ new Map();
  const summaryById = /* @__PURE__ */ new Map();
  for (const s of input.summaries) {
    summaryById.set(s.id, s);
    if (s.summaryLength === "short") {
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
  const lectureById = /* @__PURE__ */ new Map();
  const subjectCounts = /* @__PURE__ */ new Map();
  for (const lec of input.lectures) {
    lectureById.set(lec.id, lec);
    const subj = (lec.subject || "").trim() || "General Studies";
    subjectCounts.set(subj, (subjectCounts.get(subj) ?? 0) + 1);
  }
  const topSubjects = Array.from(subjectCounts.entries()).map(([subject, count2]) => ({ subject, count: count2 })).sort((a, b) => b.count - a.count || a.subject.localeCompare(b.subject)).slice(0, 5);
  const activityWithMs = [];
  for (const lec of input.lectures) {
    const latestSummary = latestSummaryByLecture.get(lec.id);
    const subj = (lec.subject || "").trim() || "General Studies";
    activityWithMs.push({
      ms: toEpochMs(lec.createdAt),
      item: {
        id: `lecture-${lec.id}`,
        type: "lecture",
        title: lec.title,
        subtitle: latestSummary ? `Uploaded lecture \xB7 ${subj}` : `Uploaded \xB7 ${subj}`,
        timestamp: toTimestampIso(lec.createdAt),
        href: latestSummary ? `/summary/${latestSummary.id}` : "/library"
      }
    });
  }
  for (const [summaryId, versions] of summaryLangsBySummary.entries()) {
    if (versions.length <= 1) continue;
    const sorted = [...versions].sort(
      (a, b) => toEpochMs(a.createdAt) - toEpochMs(b.createdAt)
    );
    const summary = summaryById.get(summaryId);
    const lecture = summary ? lectureById.get(summary.lectureId) : void 0;
    for (const v of sorted.slice(1)) {
      activityWithMs.push({
        ms: toEpochMs(v.createdAt),
        item: {
          id: `summary-${summaryId}-${v.targetLanguage}`,
          type: "summary",
          title: lecture?.title || "Lecture summary",
          subtitle: `Translated to ${v.targetLanguage}`,
          timestamp: toTimestampIso(v.createdAt),
          href: `/summary/${summaryId}`
        }
      });
    }
  }
  for (const rev of input.quickRevisions) {
    const summary = summaryById.get(rev.summaryId);
    const lecture = summary ? lectureById.get(summary.lectureId) : void 0;
    activityWithMs.push({
      ms: toEpochMs(rev.createdAt),
      item: {
        id: `revision-${rev.summaryId}-${rev.targetLanguage}`,
        type: "revision",
        title: lecture?.title || "Quick revision kit",
        subtitle: `Revision kit generated \xB7 ${rev.targetLanguage}`,
        timestamp: toTimestampIso(rev.createdAt),
        href: `/summary/${rev.summaryId}`
      }
    });
  }
  for (const comm of input.commTranslations) {
    const snippet = comm.sinhalaInput.trim();
    const shortSnippet = snippet.length > 48 ? `${snippet.slice(0, 48)}\u2026` : snippet;
    activityWithMs.push({
      ms: toEpochMs(comm.createdAt),
      item: {
        id: `helper-${comm.id}`,
        type: "helper",
        title: shortSnippet || "Sinhala message translated",
        subtitle: "Communication helper translation",
        timestamp: toTimestampIso(comm.createdAt),
        href: "/helper"
      }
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
      helper_translations: input.commTranslations.length
    },
    by_language: byLanguage,
    by_length: byLength,
    top_subjects: topSubjects,
    recent_activity: activityWithMs.slice(0, 8).map((entry) => entry.item)
  };
}
var CHUNK_MAX_CHARS, BULLET_PREFIX_RE, PAGE_NUMBER_LINE_RE;
var init_lectureLogic = __esm({
  "server/lectureLogic.ts"() {
    init_glossaryKb();
    CHUNK_MAX_CHARS = 24e3;
    BULLET_PREFIX_RE = /^[\u00b7\u2022\u2023\u25e6\u2043\u2219\u25aa\u25ab\u25cf\u25cb\u25a0\u25a1\uf0b7\uf0a7\uf0d8\uf0fc\u27a2\u27a4\u2794❖➢➔•●▪◦]+\s*/;
    PAGE_NUMBER_LINE_RE = /^(?:(?:page|slide)\s*)?\d{1,4}(?:\s*(?:\/|of)\s*\d{1,4})?$/i;
  }
});

// server/aiService.ts
import { GoogleGenAI } from "@google/genai";
function groupChunksToMax(chunks, maxGroups = MAX_PARALLEL_CHUNKS) {
  if (chunks.length <= maxGroups) return chunks;
  const groups = [];
  const perGroup = Math.ceil(chunks.length / maxGroups);
  for (let i = 0; i < chunks.length; i += perGroup) {
    groups.push(chunks.slice(i, i + perGroup).join("\n\n"));
  }
  return groups;
}
function getActiveGeminiKey() {
  const key = (process.env.GEMINI_API_KEY || "").trim();
  if (!key || key === "MY_GEMINI_API_KEY") return "";
  return key;
}
function getActiveProviderInfo() {
  const key = getActiveGeminiKey();
  const requested = (process.env.AI_PROVIDER || "").trim().toLowerCase();
  if (requested === "demo" || !key) {
    return { provider: "demo", model: "demo-offline-v1" };
  }
  return { provider: "gemini", model: PRIMARY_GEMINI_MODEL };
}
function getAiClient() {
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey: getActiveGeminiKey(),
      httpOptions: { headers: { "User-Agent": "aistudio-build" } }
    });
  }
  return cachedAi;
}
function getAudioAiClient() {
  if (!cachedAudioAi) {
    cachedAudioAi = new GoogleGenAI({
      apiKey: getActiveGeminiKey(),
      apiVersion: "v1beta",
      httpOptions: { headers: { "User-Agent": "aistudio-build" } }
    });
  }
  return cachedAudioAi;
}
function parseJsonResponse(rawText) {
  let cleaned = (rawText || "").trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  }
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
      }
    }
    throw new ServiceError(
      502,
      "Invalid AI JSON response",
      "The AI service returned malformed JSON. Please retry."
    );
  }
}
async function generateJson(systemPrompt, userPrompt, schema, deadlineMs, maxOutputTokens = 3200, preferFallback = false) {
  const { provider, model } = getActiveProviderInfo();
  if (provider === "demo") {
    return demoGenerateJson(userPrompt);
  }
  const ai = getAiClient();
  const isVercel = Boolean("1");
  const candidateModels = model === PRIMARY_GEMINI_MODEL ? preferFallback ? [FALLBACK_GEMINI_MODEL, PRIMARY_GEMINI_MODEL] : [PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL] : [model];
  let lastError = null;
  for (let mIdx = 0; mIdx < candidateModels.length; mIdx++) {
    const activeModel = candidateModels[mIdx];
    const hasFallbackModel = mIdx < candidateModels.length - 1;
    const maxRetries = isVercel ? 2 : 2;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const remainingMs = deadlineMs ? deadlineMs - Date.now() : 9e4;
      if (remainingMs < 3e3) {
        throw new ServiceError(
          504,
          "AI request timed out",
          "Processing this long lecture took too long. Please try summarizing a shorter section or use Short mode."
        );
      }
      const perCallTimeoutMs = Math.max(
        5e3,
        Math.min(remainingMs - 1e3, isVercel ? 42e3 : 9e4)
      );
      try {
        const interaction = await ai.interactions.create(
          {
            model: activeModel,
            input: userPrompt,
            system_instruction: systemPrompt,
            generation_config: {
              thinking_level: "minimal",
              max_output_tokens: maxOutputTokens
            },
            store: false,
            response_format: schema ? {
              type: "text",
              mime_type: "application/json",
              schema
            } : { type: "text", mime_type: "application/json" }
          },
          {
            timeout: perCallTimeoutMs,
            maxRetries: 0
          }
        );
        const text2 = interaction.output_text ?? "";
        const data = parseJsonResponse(text2);
        const usage = interaction.usage;
        const promptTokens = Number(
          usage?.total_input_tokens ?? usage?.input_tokens ?? Math.max(50, Math.floor(userPrompt.length / 4))
        );
        const completionTokens = Number(
          usage?.total_output_tokens ?? usage?.output_tokens ?? Math.max(50, Math.floor(text2.length / 4))
        );
        return {
          data,
          promptTokens,
          completionTokens,
          modelUsed: activeModel,
          provider: "gemini"
        };
      } catch (err) {
        lastError = err;
        const message = err instanceof Error ? err.message : String(err);
        const status = typeof err?.status === "number" ? err.status : 500;
        if (status === 413 || /request too large|payload.*too large|exceeds.*size|maximum.*tokens/i.test(message)) {
          throw new ServiceError(
            413,
            "Lecture text too large",
            "This request is too large for a single AI call. Please try summarizing a shorter section or switch to Short mode."
          );
        }
        if (status === 400 || status === 401 || status === 403) {
          throw new ServiceError(
            502,
            "AI provider authentication or configuration error",
            `Gemini API error: ${message}. Check your GEMINI_API_KEY in Settings > Secrets.`
          );
        }
        if (status === 429) {
          if (hasFallbackModel) {
            break;
          }
          const isDailyQuota = /per day|daily|quota/i.test(message);
          const waitMs2 = (isVercel ? 800 : 1500) * 2 ** attempt;
          const hasBudget2 = !deadlineMs || Date.now() + waitMs2 + 5e3 < deadlineMs;
          if (!isDailyQuota && attempt < maxRetries - 1 && hasBudget2) {
            await new Promise((r) => setTimeout(r, waitMs2));
            continue;
          }
          throw new ServiceError(
            429,
            "AI API rate limit reached",
            isDailyQuota ? "Daily Gemini API quota reached for this key. Please retry after quota resets or use a key with higher quota." : "Gemini rate limit reached. Please try again shortly."
          );
        }
        const waitMs = (isVercel ? 600 : 1e3) * 2 ** attempt;
        const hasBudget = !deadlineMs || Date.now() + waitMs + 5e3 < deadlineMs;
        if (status >= 500 && attempt < maxRetries - 1 && hasBudget) {
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
        if (/timed? ?out|abort/i.test(message)) {
          if (hasFallbackModel && (!deadlineMs || Date.now() + 12e3 < deadlineMs)) {
            break;
          }
          throw new ServiceError(
            504,
            "AI request timed out",
            "Generating this detailed summary took too long on the server. Please try Short mode or split the lecture into smaller sections."
          );
        }
        throw new ServiceError(
          502,
          "AI generation failed",
          `Could not generate response from Gemini API: ${message}`
        );
      }
    }
  }
  throw new ServiceError(
    504,
    "AI service connection failed",
    lastError instanceof Error ? lastError.message : "Unable to reach Gemini API."
  );
}
function languageStyleGuidance(targetLanguage) {
  if (targetLanguage === "Tamil") {
    return "CRITICAL: Write BOTH 'summary_text' (every heading, subheading, paragraph, and bullet) AND EVERY item in 'key_points' in clear, natural, grammatically accurate academic Tamil (valid Tamil Unicode ONLY \u2014 NEVER return English sentences, and NEVER mix Bengali, Hindi, or Sinhala characters). Translate the EXACT meaning of every definition, process step, comparison, cause-effect link, and example faithfully without distorting or omitting key facts. Keep essential English technical terms ONLY inside parentheses on first mention (e.g., \u0BA4\u0BB0\u0BB5\u0BC1\u0BA4\u0BCD\u0BA4\u0BB3 \u0B87\u0BAF\u0BB2\u0BCD\u0BAA\u0BBE\u0B95\u0BCD\u0B95\u0BAE\u0BCD (Database Normalization)). Preserve all mathematical formulas, equations, code snippets, symbols, and numerical examples verbatim.";
  }
  if (targetLanguage === "Sinhala") {
    return "CRITICAL: Write BOTH 'summary_text' (every heading, subheading, paragraph, and bullet) AND EVERY item in 'key_points' in clear, natural, grammatically accurate academic Sinhala (valid Sinhala Unicode ONLY \u2014 NEVER return English sentences, and NEVER mix Tamil, Bengali, or Hindi characters). Translate the EXACT meaning of every definition, process step, comparison, cause-effect link, and example faithfully without distorting or omitting key facts. Keep essential English technical terms ONLY inside parentheses on first mention (e.g., \u0DAF\u0DAD\u0DCA\u0DAD \u0DC3\u0DB8\u0DD4\u0DAF\u0DCF\u0DBA \u0DC3\u0DCF\u0DB8\u0DCF\u0DB1\u0DCA\u200D\u0DBA\u0D9A\u0DBB\u0DAB\u0DBA (Database Normalization)). Preserve all mathematical formulas, equations, code snippets, symbols, and numerical examples verbatim.";
  }
  return "CRITICAL: Write BOTH 'summary_text' (every heading, subheading, paragraph, and bullet) AND EVERY item in 'key_points' in Simple English ONLY (Latin English alphabet \u2014 NEVER return Tamil or Sinhala script sentences). Use clear, direct, student-friendly academic English sentences that preserve the EXACT meaning of every definition, process step, comparison, and example without losing technical precision. Preserve all technical terms, mathematical formulas, equations, symbols, and concrete examples from the lecture verbatim.";
}
async function generateStructuredSummary(params) {
  const { lectureText, sourceLanguage, targetLanguage, summaryLength, includeGlossary } = params;
  const rawChunks = chunkText(lectureText);
  const chunks = groupChunksToMax(rawChunks, MAX_PARALLEL_CHUNKS);
  const deadlineMs = "1" ? Date.now() + 5e4 : void 0;
  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;
  let workingText = lectureText;
  if (chunks.length > 1) {
    const chunkResults = await Promise.all(
      chunks.map(
        (chunk, idx) => generateJson(
          "You are a precise academic lecture analyzer. Read ONLY the provided lecture chunk and extract its actual content without inventing or adding any outside facts. Identify all main topics, subtopics, definitions, formulas/equations, classifications/types, comparisons, and concrete examples present in this chunk. Ignore cover-slide metadata. Return valid JSON only with keys: topics (array of strings), chunk_summary (string), key_points (array of strings), formulas_and_examples (array of strings).",
          `TASK_TYPE: CHUNK_EXTRACT
SOURCE_LANGUAGE: ${sourceLanguage}
CHUNK_INDEX: ${idx + 1}/${chunks.length}
LECTURE_CONTENT:
${chunk}`,
          CHUNK_EXTRACT_JSON_SCHEMA,
          deadlineMs,
          1400,
          true
        )
      )
    );
    const intermediateNotes = [];
    for (let idx = 0; idx < chunkResults.length; idx++) {
      const res = chunkResults[idx];
      totalPromptTokens += res.promptTokens;
      totalCompletionTokens += res.completionTokens;
      const chunkTopics = Array.isArray(res.data.topics) ? res.data.topics.map(String).filter(Boolean) : [];
      const chunkSum = String(res.data.chunk_summary ?? "").trim();
      const chunkPts = Array.isArray(res.data.key_points) ? res.data.key_points.map(String).filter(Boolean) : [];
      const chunkFx = Array.isArray(res.data.formulas_and_examples) ? res.data.formulas_and_examples.map(String).filter(Boolean) : [];
      const parts = [`Section ${idx + 1}:`];
      if (chunkTopics.length) parts.push(`Topics: ${chunkTopics.join("; ")}`);
      if (chunkSum) parts.push(chunkSum);
      if (chunkPts.length) parts.push(chunkPts.map((p) => `- ${p}`).join("\n"));
      if (chunkFx.length) parts.push("Formulas & Examples:\n" + chunkFx.map((f) => `- ${f}`).join("\n"));
      intermediateNotes.push(parts.join("\n"));
    }
    workingText = intermediateNotes.join("\n\n");
  }
  const langGuidance = languageStyleGuidance(targetLanguage);
  const lengthInstruction = summaryLength === "short" ? "MODE: SHORT SUMMARY (5 Important Points).\n- In 'summary_text': Start with a brief '## Main Topic' (localized in the target language) on its own line, followed by a blank line and EXACTLY 5 concise, numbered important points ('1. ' through '5. '), each on its OWN line.\n- CRITICAL FORMATTING: Use real newline characters (\\n) between the heading and every point. Never put headings and points on one line.\n- In 'key_points': Return EXACTLY 5 concise, high-impact exam revision points spanning the lecture." : "MODE: DETAILED SUMMARY (Concise Topic-Wise Explanation).\n- In 'summary_text': Organize the summary TOPIC BY TOPIC using '## ' headings (each on its OWN line followed by a blank line) and concise bullet points ('- ', each starting on its OWN new line) covering core definitions, key comparisons, formulas, and examples (keep each bullet crisp and exam-focused \u2014 no filler paragraphs).\n- CRITICAL FORMATTING: Use real newline characters (\\n) before every '## ' heading and before every '- ' bullet point. Never combine multiple headings or bullets on the same line (even when summarizing continuous audio transcripts).\n- In 'key_points': Return 6 to 10 crisp, high-yield exam revision points across every topic.";
  const glossaryInstruction = includeGlossary ? "Extract 5 to 8 genuine technical/domain terms that ACTUALLY APPEAR in the lecture into 'glossary' (each with term_en, meaning_si in Sinhala Unicode, meaning_ta in Tamil Unicode, and a brief 1-sentence explanation). Exclude generic slide headings, names, and course codes." : "Return 'glossary' as an empty list [].";
  const isIndicTarget = targetLanguage === "Tamil" || targetLanguage === "Sinhala";
  const summaryMaxTokens = summaryLength === "short" ? isIndicTarget ? 2800 : 2200 : isIndicTarget ? 5600 : 4096;
  let finalRes = await generateJson(
    `You are LectureMind, a specialized academic study assistant for Sri Lankan university students.
TARGET_LANGUAGE: ${targetLanguage}
${langGuidance}
${lengthInstruction}
${glossaryInstruction}
Return strict valid JSON ONLY with keys: 'summary_text' (string), 'key_points' (array of strings), 'glossary' (array of objects).`,
    `TASK_TYPE: SUMMARIZE
SOURCE_LANGUAGE: ${sourceLanguage}
TARGET_LANGUAGE: ${targetLanguage}
SUMMARY_LENGTH: ${summaryLength}
INCLUDE_GLOSSARY: ${includeGlossary}
LECTURE_CONTENT:
${workingText}`,
    SUMMARY_JSON_SCHEMA,
    deadlineMs,
    summaryMaxTokens
  );
  totalPromptTokens += finalRes.promptTokens;
  totalCompletionTokens += finalRes.completionTokens;
  const initialPoints = Array.isArray(finalRes.data.key_points) ? finalRes.data.key_points.map((p) => String(p).trim()).filter(Boolean) : [];
  const initialSummaryText = String(finalRes.data.summary_text || "");
  if (finalRes.provider === "gemini" && !matchesSummaryVersionScript(initialSummaryText, initialPoints, targetLanguage) && (!deadlineMs || Date.now() + 18e3 < deadlineMs)) {
    const retryRes = await translateSummaryToLanguage({
      summaryText: initialSummaryText,
      keyPoints: initialPoints,
      targetLanguage,
      summaryLength,
      deadlineMs
    });
    totalPromptTokens += retryRes.promptTokens;
    totalCompletionTokens += retryRes.completionTokens;
    const retryText = String(retryRes.data.summary_text || "").trim();
    const retryPoints = Array.isArray(retryRes.data.key_points) ? retryRes.data.key_points.map((p) => String(p).trim()).filter(Boolean) : [];
    if (matchesTargetLanguageScript(retryText, targetLanguage)) {
      finalRes = {
        ...finalRes,
        data: {
          ...finalRes.data,
          summary_text: retryText,
          key_points: retryPoints.length > 0 ? retryPoints : initialPoints
        }
      };
    }
  }
  const cleanedData = { ...finalRes.data };
  cleanedData.summary_text = normalizeSummaryMarkdown(String(cleanedData.summary_text || ""));
  let rawPoints = Array.isArray(cleanedData.key_points) ? cleanedData.key_points.map((p) => String(p).trim()).filter(Boolean) : [];
  if (summaryLength === "short" && rawPoints.length > 5) rawPoints = rawPoints.slice(0, 5);
  else if (summaryLength === "medium" && rawPoints.length > 10) rawPoints = rawPoints.slice(0, 10);
  cleanedData.key_points = rawPoints;
  const rawGlossary = finalRes.data.glossary;
  if (includeGlossary && Array.isArray(rawGlossary)) {
    cleanedData.glossary = filterGlossaryItems(
      rawGlossary,
      lectureText,
      sourceLanguage === "English"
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
    chunkCount: chunks.length
  };
}
async function translateSummaryToLanguage(params) {
  const {
    summaryText,
    keyPoints,
    targetLanguage,
    sourceText,
    summaryLength = "detailed",
    deadlineMs
  } = params;
  const activeDeadline = deadlineMs ?? ("1" ? Date.now() + 5e4 : void 0);
  const langGuidance = languageStyleGuidance(targetLanguage);
  const isIndicTarget = targetLanguage === "Tamil" || targetLanguage === "Sinhala";
  const maxTokens = isIndicTarget ? 4800 : 3400;
  const baseSystemPrompt = `You are LectureMind's multilingual academic translator. Translate the provided structured lecture summary and EVERY exam revision key point accurately into ${targetLanguage} without dropping facts or altering technical meaning.
1. ${langGuidance}
2. Preserve the EXACT Markdown structure with real newlines (\\n): every '## ' heading on its own line, every numbered or '- ' bullet point on its own line, plus bold terms and formulas.
3. Translate EVERY item in 'key_points' into the same target language \u2014 keep the exact same number of points and faithful meaning.
4. Return strict valid JSON ONLY with keys: summary_text (string), key_points (array of strings).`;
  const cleanedSummary = String(summaryText || "").trim();
  const fallbackBody = cleanedSummary.length >= 40 ? cleanedSummary : String(sourceText || "").slice(0, 12e3).trim();
  const joinedPoints = keyPoints.map((pt, idx) => `${idx + 1}. ${pt}`).join("\n");
  const userPrompt = `TASK_TYPE: TRANSLATE_SUMMARY
TARGET_LANGUAGE: ${targetLanguage}
SUMMARY_LENGTH: ${summaryLength}
LECTURE_CONTENT:
Summary:
${fallbackBody}

Key points:
${joinedPoints}`;
  let result = await generateJson(
    baseSystemPrompt,
    userPrompt,
    TRANSLATE_JSON_SCHEMA,
    activeDeadline,
    maxTokens
  );
  if (result.provider !== "gemini") {
    return result;
  }
  let outText = String(result.data.summary_text || "").trim();
  let outPoints = Array.isArray(result.data.key_points) ? result.data.key_points.map((p) => String(p).trim()).filter(Boolean) : [];
  if (!matchesSummaryVersionScript(outText, outPoints, targetLanguage) && (!activeDeadline || Date.now() + 14e3 < activeDeadline)) {
    const scriptRule = targetLanguage === "Tamil" ? "OUTPUT MUST BE WRITTEN IN TAMIL UNICODE SCRIPT (\u0BA4\u0BAE\u0BBF\u0BB4\u0BCD). Do NOT leave sentences in English or Sinhala." : targetLanguage === "Sinhala" ? "OUTPUT MUST BE WRITTEN IN SINHALA UNICODE SCRIPT (\u0DC3\u0DD2\u0D82\u0DC4\u0DBD). Do NOT leave sentences in English or Tamil." : "OUTPUT MUST BE WRITTEN IN CLEAR SIMPLE ENGLISH (Latin script). Do NOT leave sentences in Tamil or Sinhala.";
    const strictPrompt = `${baseSystemPrompt}
5. RETRY CORRECTION: Your previous output did not fully match ${targetLanguage}. ${scriptRule}`;
    const retryRes = await generateJson(
      strictPrompt,
      userPrompt,
      TRANSLATE_JSON_SCHEMA,
      activeDeadline,
      maxTokens,
      true
    );
    const retryText = String(retryRes.data.summary_text || "").trim();
    const retryPoints = Array.isArray(retryRes.data.key_points) ? retryRes.data.key_points.map((p) => String(p).trim()).filter(Boolean) : [];
    const totalPrompt = result.promptTokens + retryRes.promptTokens;
    const totalCompletion = result.completionTokens + retryRes.completionTokens;
    if (matchesSummaryVersionScript(retryText, retryPoints, targetLanguage) || matchesTargetLanguageScript(retryText, targetLanguage) && !matchesTargetLanguageScript(outText, targetLanguage)) {
      result = {
        ...retryRes,
        data: { summary_text: retryText, key_points: retryPoints.length ? retryPoints : outPoints },
        promptTokens: totalPrompt,
        completionTokens: totalCompletion
      };
      outText = retryText;
      outPoints = retryPoints.length ? retryPoints : outPoints;
    } else {
      result = {
        ...result,
        promptTokens: totalPrompt,
        completionTokens: totalCompletion
      };
    }
  }
  if (!matchesTargetLanguageScript(outText, targetLanguage)) {
    throw new ServiceError(
      502,
      "Translation language mismatch",
      `Could not produce a clean ${targetLanguage} translation right now. Please tap ${targetLanguage} again to retry.`
    );
  }
  return {
    ...result,
    data: {
      summary_text: normalizeSummaryMarkdown(outText),
      key_points: outPoints
    }
  };
}
async function translateSinhalaMessageForStudent(sinhalaMessage) {
  const systemPrompt = "You are LectureMind's Sinhala-to-Tamil campus communication helper for Tamil-speaking university students. Given a Sinhala message from a classmate or lecturer, return strict JSON with:\n- tamil_meaning: natural Tamil translation\n- suggested_sinhala_reply: polite, natural Sinhala reply\n- reply_tamil_pronunciation: how to pronounce the Sinhala reply written clearly in Tamil script.";
  const userPrompt = `TASK_TYPE: HELPER_TRANSLATE
SINHALA_MESSAGE:
${sinhalaMessage}`;
  return generateJson(systemPrompt, userPrompt);
}
async function generatePhrasesForSituation(situation) {
  const systemPrompt = "Generate 2 natural, practical university Sinhala phrases for the given student situation. Return JSON only with key 'phrases' containing an array of objects with keys: sinhala_phrase, tamil_pronunciation (Tamil script phonetics), tamil_meaning.";
  const userPrompt = `TASK_TYPE: HELPER_PHRASES
SITUATION: ${situation}`;
  return generateJson(systemPrompt, userPrompt);
}
async function generateQuickRevisionKit(params) {
  const { lectureText, summaryText, targetLanguage } = params;
  const langGuidance = languageStyleGuidance(targetLanguage);
  const systemPrompt = `You are LectureMind's Quick Revision generator for university students.
Generate MCQs, Flashcards, and Short Questions STRICTLY grounded in the provided lecture content.
1. LANGUAGE: ${langGuidance}
2. Return strict valid JSON ONLY with keys:
   - 'mcqs': array of 5 objects { question, options (4 strings), correct_index (0-3), explanation }
   - 'flashcards': array of 6 objects { front, back }
   - 'short_questions': array of 5 objects { question, answer }`;
  const userPrompt = `TASK_TYPE: QUICK_REVISION
TARGET_LANGUAGE: ${targetLanguage}
SUMMARY_REFERENCE:
${summaryText.slice(0, 6e3)}

LECTURE_CONTENT:
${lectureText.slice(0, 28e3)}`;
  const activeDeadline = "1" ? Date.now() + 5e4 : void 0;
  const res = await generateJson(systemPrompt, userPrompt, void 0, activeDeadline, 2600);
  return { kit: sanitizeQuickRevisionData(res.data), res };
}
async function transcribeAudioWithGemini(audioBytes, mimeType) {
  const { provider } = getActiveProviderInfo();
  if (provider === "demo") {
    return {
      transcribedText: null,
      message: "Optional audio validated. Configure GEMINI_API_KEY in Settings > Secrets to transcribe audio automatically, or paste/upload notes directly."
    };
  }
  const isVercel = Boolean("1");
  const deadlineMs = Date.now() + (isVercel ? 5e4 : 12e4);
  const audioBase64 = audioBytes.toString("base64");
  const promptText = "Transcribe this university lecture audio recording accurately in its spoken language(s) (Sinhala, Tamil, and/or English). Include all spoken explanations and definitions cleanly, and insert clear paragraph breaks between distinct topics. Return only the transcription text without extra commentary.";
  const candidates = [
    { model: "gemini-3.5-transcribe", useAudioClient: true },
    { model: FALLBACK_GEMINI_MODEL, useAudioClient: false }
  ];
  let lastError = null;
  let sawDailyQuota = false;
  let sawRateLimit = false;
  let sawTimeout = false;
  let sawTooLarge = false;
  for (let i = 0; i < candidates.length; i++) {
    const { model, useAudioClient } = candidates[i];
    const remainingMs = deadlineMs - Date.now();
    if (remainingMs < 5e3) {
      sawTimeout = true;
      break;
    }
    const perCallTimeoutMs = Math.max(
      5e3,
      Math.min(remainingMs - 1e3, isVercel ? 28e3 : 6e4)
    );
    try {
      const client = useAudioClient ? getAudioAiClient() : getAiClient();
      const interaction = await client.interactions.create(
        {
          model,
          input: [
            {
              type: "audio",
              data: audioBase64,
              mime_type: mimeType
            },
            {
              type: "text",
              text: promptText
            }
          ],
          store: false
        },
        {
          timeout: perCallTimeoutMs,
          maxRetries: 0
        }
      );
      const txt = (interaction.output_text || "").trim();
      if (txt) {
        return { transcribedText: txt, message: "Full audio transcribed successfully." };
      }
      return {
        transcribedText: null,
        message: "Audio validated, but transcription returned no text."
      };
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      const status = typeof err?.status === "number" ? err.status : 500;
      const isTooLarge = status === 413 || /too large|payload.*too large|exceeds.*size|body.*limit/i.test(message);
      const isDailyQuota = status === 429 && /per day|daily|requests per day/i.test(message);
      const isRateLimit = status === 429 || /rate limit|resource exhausted|too many requests/i.test(message);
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
      errorCode: "too_large",
      message: "This audio clip is too large to transcribe in one request. Please try a shorter recording."
    };
  }
  if (sawDailyQuota && !sawRateLimit) {
    return {
      transcribedText: null,
      errorCode: "quota",
      message: "Daily Gemini API quota reached for audio transcription. Please retry after quota resets or use a key with higher quota."
    };
  }
  if (sawRateLimit) {
    return {
      transcribedText: null,
      errorCode: "rate_limit",
      message: "Temporary Gemini rate limit reached while transcribing. Please wait a moment and retry."
    };
  }
  if (sawTimeout) {
    return {
      transcribedText: null,
      errorCode: "timeout",
      message: "Audio transcription timed out for this clip. Please retry in a moment."
    };
  }
  const finalMsg = lastError instanceof Error ? lastError.message : String(lastError || "Unknown error");
  return {
    transcribedText: null,
    errorCode: "error",
    message: `Audio validated, but transcription could not complete: ${finalMsg}`
  };
}
async function extractTextFromImageWithGemini(imageBytes, mimeType) {
  const { provider } = getActiveProviderInfo();
  if (provider === "demo") {
    throw new ServiceError(
      503,
      "Image OCR unavailable",
      "Image text extraction requires GEMINI_API_KEY to be configured on the server."
    );
  }
  const ai = getAiClient();
  const isVercel = Boolean("1");
  const deadlineMs = Date.now() + (isVercel ? 48e3 : 9e4);
  const imageBase64 = imageBytes.toString("base64");
  const promptText = "Extract ALL readable lecture text from this image accurately, whether printed, typed, slide-based, whiteboard, or handwritten. Preserve the original language(s) (Tamil, Sinhala, and/or English) exactly without translating or summarizing. Keep headings, bullet points, numbered lists, formulas, labels, and tables neatly structured as plain text or simple Markdown. Return ONLY the extracted text without introductory phrases or commentary. If there is no readable text, return an empty string.";
  const candidateModels = [PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL];
  let lastError = null;
  let sawDailyQuota = false;
  let sawRateLimit = false;
  let sawTimeout = false;
  for (let i = 0; i < candidateModels.length; i++) {
    const activeModel = candidateModels[i];
    const remainingMs = deadlineMs - Date.now();
    if (remainingMs < 5e3) {
      sawTimeout = true;
      break;
    }
    const perCallTimeoutMs = Math.max(
      5e3,
      Math.min(remainingMs - 1e3, isVercel ? 26e3 : 5e4)
    );
    try {
      const interaction = await ai.interactions.create(
        {
          model: activeModel,
          input: [
            {
              type: "image",
              data: imageBase64,
              mime_type: mimeType
            },
            {
              type: "text",
              text: promptText
            }
          ],
          generation_config: {
            thinking_level: "minimal",
            max_output_tokens: 4096
          },
          store: false
        },
        {
          timeout: perCallTimeoutMs,
          maxRetries: 0
        }
      );
      const extractedText = (interaction.output_text || "").trim();
      const usage = interaction.usage;
      const promptTokens = Number(
        usage?.total_input_tokens ?? usage?.input_tokens ?? Math.max(100, Math.floor(imageBytes.length / 600))
      );
      const completionTokens = Number(
        usage?.total_output_tokens ?? usage?.output_tokens ?? Math.max(10, Math.floor(extractedText.length / 4))
      );
      return {
        extractedText,
        modelUsed: activeModel,
        promptTokens,
        completionTokens
      };
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      const status = typeof err?.status === "number" ? err.status : 500;
      const isDailyQuota = status === 429 && /per day|daily|requests per day/i.test(message);
      const isRateLimit = status === 429 || /rate limit|resource exhausted|too many requests/i.test(message);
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
      "Daily OCR quota reached",
      "Daily Gemini API quota reached for image text extraction. Please try again after the quota resets or paste the notes directly."
    );
  }
  if (sawRateLimit) {
    throw new ServiceError(
      429,
      "Temporary OCR rate limit",
      "Image text extraction is temporarily rate limited. Please wait a moment and retry."
    );
  }
  if (sawTimeout) {
    throw new ServiceError(
      504,
      "Image OCR timed out",
      "Reading this image took too long. Please try a smaller or clearer image."
    );
  }
  const finalMsg = lastError instanceof Error ? lastError.message : String(lastError || "Unknown error");
  throw new ServiceError(
    502,
    "Image text extraction failed",
    `Could not read text from this image: ${finalMsg}`
  );
}
var SUMMARY_JSON_SCHEMA, PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL, TRANSLATE_JSON_SCHEMA, CHUNK_EXTRACT_JSON_SCHEMA, MAX_PARALLEL_CHUNKS, ServiceError, cachedAi, cachedAudioAi;
var init_aiService = __esm({
  "server/aiService.ts"() {
    init_glossaryKb();
    init_summaryFormat();
    init_lectureLogic();
    SUMMARY_JSON_SCHEMA = {
      type: "object",
      properties: {
        summary_text: { type: "string" },
        key_points: { type: "array", items: { type: "string" } },
        glossary: {
          type: "array",
          items: {
            type: "object",
            properties: {
              term_en: { type: "string" },
              meaning_si: { type: "string" },
              meaning_ta: { type: "string" },
              explanation: { type: "string" }
            },
            required: ["term_en", "meaning_si", "meaning_ta", "explanation"]
          }
        }
      },
      required: ["summary_text", "key_points", "glossary"]
    };
    PRIMARY_GEMINI_MODEL = "gemini-helium";
    FALLBACK_GEMINI_MODEL = "gemini-3.5-flash-lite";
    TRANSLATE_JSON_SCHEMA = {
      type: "object",
      properties: {
        summary_text: { type: "string" },
        key_points: { type: "array", items: { type: "string" } }
      },
      required: ["summary_text", "key_points"]
    };
    CHUNK_EXTRACT_JSON_SCHEMA = {
      type: "object",
      properties: {
        topics: { type: "array", items: { type: "string" } },
        chunk_summary: { type: "string" },
        key_points: { type: "array", items: { type: "string" } },
        formulas_and_examples: { type: "array", items: { type: "string" } }
      },
      required: ["topics", "chunk_summary", "key_points", "formulas_and_examples"]
    };
    MAX_PARALLEL_CHUNKS = 4;
    ServiceError = class extends Error {
      constructor(statusCode, title, message) {
        super(message);
        this.statusCode = statusCode;
        this.title = title;
      }
    };
    cachedAi = null;
    cachedAudioAi = null;
  }
});

// src/constants/fileTypes.ts
function isSupportedDocumentExt(ext) {
  return DOCUMENT_EXT_SET.has(ext.toLowerCase().replace(/^\./, ""));
}
function isPlainTextExt(ext) {
  return PLAIN_TEXT_EXT_SET.has(ext.toLowerCase().replace(/^\./, ""));
}
var PLAIN_TEXT_EXTS, MARKUP_EXTS, OFFICE_ZIP_EXTS, DOCUMENT_EXTS, IMAGE_EXTS, AUDIO_EXTS, IMAGE_MIME_MAP, AUDIO_MIME_MAP, DOCUMENT_EXT_SET, PLAIN_TEXT_EXT_SET, IMAGE_EXT_SET, AUDIO_EXT_SET, LECTURE_ACCEPT_ATTR, AUDIO_ACCEPT_ATTR;
var init_fileTypes = __esm({
  "src/constants/fileTypes.ts"() {
    PLAIN_TEXT_EXTS = [
      "txt",
      "md",
      "markdown",
      "csv",
      "tsv",
      "json",
      "xml",
      "log",
      "yaml",
      "yml"
    ];
    MARKUP_EXTS = ["html", "htm", "rtf"];
    OFFICE_ZIP_EXTS = ["docx", "pptx", "odt", "odp", "xlsx"];
    DOCUMENT_EXTS = [
      "pdf",
      "doc",
      ...OFFICE_ZIP_EXTS,
      ...MARKUP_EXTS,
      ...PLAIN_TEXT_EXTS
    ];
    IMAGE_EXTS = [
      "png",
      "jpg",
      "jpeg",
      "webp",
      "gif",
      "bmp",
      "tif",
      "tiff",
      "heic",
      "heif"
    ];
    AUDIO_EXTS = [
      "mp3",
      "wav",
      "m4a",
      "ogg",
      "oga",
      "opus",
      "aac",
      "flac",
      "webm",
      "weba",
      "aiff",
      "aif",
      "mp4",
      "mpeg",
      "mpga",
      "amr",
      "3gp"
    ];
    IMAGE_MIME_MAP = {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      gif: "image/gif",
      bmp: "image/bmp",
      tif: "image/tiff",
      tiff: "image/tiff",
      heic: "image/heic",
      heif: "image/heif"
    };
    AUDIO_MIME_MAP = {
      mp3: "audio/mpeg",
      mpeg: "audio/mpeg",
      mpga: "audio/mpeg",
      wav: "audio/wav",
      m4a: "audio/mp4",
      mp4: "audio/mp4",
      ogg: "audio/ogg",
      oga: "audio/ogg",
      opus: "audio/ogg",
      aac: "audio/aac",
      flac: "audio/flac",
      webm: "audio/webm",
      weba: "audio/webm",
      aiff: "audio/aiff",
      aif: "audio/aiff",
      amr: "audio/amr",
      "3gp": "audio/3gpp"
    };
    DOCUMENT_EXT_SET = new Set(DOCUMENT_EXTS);
    PLAIN_TEXT_EXT_SET = new Set(PLAIN_TEXT_EXTS);
    IMAGE_EXT_SET = new Set(IMAGE_EXTS);
    AUDIO_EXT_SET = new Set(AUDIO_EXTS);
    LECTURE_ACCEPT_ATTR = [
      ...DOCUMENT_EXTS.map((ext) => `.${ext}`),
      ...IMAGE_EXTS.map((ext) => `.${ext}`),
      "image/*",
      ...AUDIO_EXTS.map((ext) => `.${ext}`),
      "audio/*"
    ].join(",");
    AUDIO_ACCEPT_ATTR = [
      ...AUDIO_EXTS.map((ext) => `.${ext}`),
      "audio/*"
    ].join(",");
  }
});

// src/utils/officeTextParsers.ts
function decodeXmlEntities(input) {
  return input.replace(/&nbsp;/gi, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-fA-F]+);/g, (_match, hex) => {
    const code = Number.parseInt(hex, 16);
    return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : "";
  }).replace(/&#(\d+);/g, (_match, dec) => {
    const code = Number.parseInt(dec, 10);
    return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : "";
  });
}
function stripXmlTags(xml) {
  return xml.replace(/<[^>]+>/g, "");
}
function getNumericEntryIndex(filePath, pattern) {
  const match = pattern.exec(filePath);
  return match ? Number.parseInt(match[1], 10) : Number.MAX_SAFE_INTEGER;
}
async function extractDocxFromZip(zip) {
  const docEntry = zip.file("word/document.xml");
  if (!docEntry) {
    throw new Error("Missing word/document.xml");
  }
  const xml = await docEntry.async("text");
  const blocks = [];
  const bodyMatch = /<w:body>([\s\S]*?)<\/w:body>/.exec(xml);
  const bodyXml = bodyMatch ? bodyMatch[1] : xml;
  const topRegex = /<w:tbl\b[\s\S]*?<\/w:tbl>|<w:p\b[\s\S]*?<\/w:p>/g;
  let match;
  while ((match = topRegex.exec(bodyXml)) !== null) {
    const chunk = match[0];
    if (chunk.startsWith("<w:p")) {
      const styleMatch = /<w:pStyle\s+w:val="([^"]+)"/.exec(chunk);
      const isHeading = Boolean(styleMatch && /heading/i.test(styleMatch[1]));
      const texts = Array.from(chunk.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)).map(
        (m) => decodeXmlEntities(m[1])
      );
      const line = texts.join("").replace(/\s+/g, " ").trim();
      if (line) {
        blocks.push(isHeading ? `## ${line}` : line);
      }
    } else if (chunk.startsWith("<w:tbl")) {
      const rows = chunk.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) || [];
      for (const row of rows) {
        const cells = row.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) || [];
        const cellTexts = cells.map((cell) => {
          const texts = Array.from(cell.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)).map(
            (m) => decodeXmlEntities(m[1])
          );
          return texts.join("").replace(/\s+/g, " ").trim();
        });
        if (cellTexts.some(Boolean)) {
          blocks.push(cellTexts.join(" | "));
        }
      }
    }
  }
  return blocks.join("\n\n").trim();
}
function extractDrawingMlParagraphs(xml) {
  const paragraphs = [];
  const pMatches = xml.match(/<a:p\b[\s\S]*?<\/a:p>/g) || [];
  for (const p of pMatches) {
    const runs = Array.from(p.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)).map(
      (m) => decodeXmlEntities(m[1])
    );
    const line = runs.join("").replace(/\s+/g, " ").trim();
    if (line) {
      paragraphs.push(line);
    }
  }
  return paragraphs;
}
async function extractPptxFromZip(zip) {
  const slidePaths = Object.keys(zip.files).filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name)).sort(
    (a, b) => getNumericEntryIndex(a, /slide(\d+)\.xml$/i) - getNumericEntryIndex(b, /slide(\d+)\.xml$/i)
  );
  if (slidePaths.length === 0) {
    throw new Error("Missing slides in PowerPoint presentation.");
  }
  const sections = [];
  let slidesWithText = 0;
  for (let i = 0; i < slidePaths.length; i++) {
    const slidePath = slidePaths[i];
    const slideNum = getNumericEntryIndex(slidePath, /slide(\d+)\.xml$/i);
    const labelNum = Number.isFinite(slideNum) && slideNum !== Number.MAX_SAFE_INTEGER ? slideNum : i + 1;
    const entry = zip.file(slidePath);
    if (!entry) continue;
    const slideXml = await entry.async("text");
    const lines = extractDrawingMlParagraphs(slideXml);
    const notesPath = `ppt/notesSlides/notesSlide${labelNum}.xml`;
    const notesEntry = zip.file(notesPath);
    if (notesEntry) {
      const notesXml = await notesEntry.async("text");
      const noteLines = extractDrawingMlParagraphs(notesXml).filter(
        (ln) => ln !== String(labelNum)
      );
      if (noteLines.length > 0) {
        lines.push(`Speaker notes: ${noteLines.join(" ")}`);
      }
    }
    const slideBody = lines.join("\n").trim();
    if (slideBody) {
      sections.push(`--- Slide ${labelNum} ---
${slideBody}`);
      if (slideBody.replace(/\s+/g, "").length >= 10) {
        slidesWithText += 1;
      }
    }
  }
  return {
    text: sections.join("\n\n").trim(),
    slideCount: slidePaths.length,
    slidesWithText
  };
}
async function extractOpenDocumentFromZip(zip) {
  const entry = zip.file("content.xml");
  if (!entry) {
    throw new Error("Missing content.xml in OpenDocument file.");
  }
  const xml = await entry.async("text");
  const normalized = xml.replace(/<text:line-break\s*\/>/g, "\n").replace(/<text:tab\s*\/>/g, "	").replace(/<text:s\s+text:c="(\d+)"\s*\/>/g, (_m, c) => " ".repeat(Math.min(16, Number(c) || 1))).replace(/<text:s\s*\/>/g, " ");
  const blocks = [];
  const blockRegex = /<text:(h|p)\b[\s\S]*?<\/text:\1>/g;
  let match;
  while ((match = blockRegex.exec(normalized)) !== null) {
    const tag = match[1];
    const inner = decodeXmlEntities(stripXmlTags(match[0])).replace(/[ \t]+/g, " ").trim();
    if (inner) {
      blocks.push(tag === "h" ? `## ${inner}` : inner);
    }
  }
  return blocks.join("\n\n").trim();
}
async function extractXlsxFromZip(zip) {
  const sharedStrings = [];
  const sharedEntry = zip.file("xl/sharedStrings.xml");
  if (sharedEntry) {
    const ssXml = await sharedEntry.async("text");
    const siMatches = ssXml.match(/<si\b[\s\S]*?<\/si>/g) || [];
    for (const si of siMatches) {
      const texts = Array.from(si.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)).map(
        (m) => decodeXmlEntities(m[1])
      );
      sharedStrings.push(texts.join(""));
    }
  }
  const sheetPaths = Object.keys(zip.files).filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(name)).sort(
    (a, b) => getNumericEntryIndex(a, /sheet(\d+)\.xml$/i) - getNumericEntryIndex(b, /sheet(\d+)\.xml$/i)
  );
  if (sheetPaths.length === 0) {
    throw new Error("Missing worksheets in Excel workbook.");
  }
  const sections = [];
  let sheetsWithText = 0;
  for (let i = 0; i < sheetPaths.length; i++) {
    const sheetPath = sheetPaths[i];
    const entry = zip.file(sheetPath);
    if (!entry) continue;
    const sheetXml = await entry.async("text");
    const rows = sheetXml.match(/<row\b[\s\S]*?<\/row>/g) || [];
    const lines = [];
    for (const row of rows) {
      const cells = row.match(/<c\b[\s\S]*?(?:\/>|<\/c>)/g) || [];
      const rowValues = [];
      for (const cell of cells) {
        if (cell.endsWith("/>")) continue;
        const typeMatch = /\bt="([^"]+)"/.exec(cell);
        const cellType = typeMatch ? typeMatch[1] : "";
        let val = "";
        if (cellType === "inlineStr") {
          const texts = Array.from(cell.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)).map(
            (m) => decodeXmlEntities(m[1])
          );
          val = texts.join("");
        } else {
          const vMatch = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(cell);
          const rawVal = vMatch ? decodeXmlEntities(vMatch[1]) : "";
          if (cellType === "s") {
            const idx = Number.parseInt(rawVal, 10);
            val = Number.isFinite(idx) && sharedStrings[idx] !== void 0 ? sharedStrings[idx] : "";
          } else if (cellType === "b") {
            val = rawVal === "1" ? "TRUE" : "FALSE";
          } else {
            val = rawVal;
          }
        }
        const cleaned = val.replace(/\s+/g, " ").trim();
        if (cleaned) rowValues.push(cleaned);
      }
      if (rowValues.length > 0) {
        lines.push(rowValues.join(" | "));
      }
    }
    if (lines.length > 0) {
      const label = sheetPaths.length > 1 ? `--- Sheet ${i + 1} ---
` : "";
      sections.push(`${label}${lines.join("\n")}`);
      sheetsWithText += 1;
    }
  }
  return {
    text: sections.join("\n\n").trim(),
    sheetCount: sheetPaths.length,
    sheetsWithText
  };
}
function extractHtmlText(html) {
  const withoutHidden = html.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript|svg|head)\b[\s\S]*?<\/\1>/gi, " ");
  const withBreaks = withoutHidden.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(?:p|div|li|tr|h[1-6]|section|article|blockquote|pre|header|footer)>/gi, "\n").replace(/<\/(?:td|th)>/gi, " | ").replace(/<h[1-6][^>]*>/gi, "\n## ");
  const stripped = decodeXmlEntities(withBreaks.replace(/<[^>]+>/g, ""));
  return stripped.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").map((line) => line.replace(/[ \t]+/g, " ").trim()).filter((line, idx, arr) => line !== "" || idx > 0 && arr[idx - 1] !== "").join("\n").trim();
}
function extractRtfText(rtf) {
  if (!rtf) return "";
  let text2 = rtf;
  const ignoredGroups = [
    "fonttbl",
    "colortbl",
    "stylesheet",
    "info",
    "pict",
    "object",
    "xmlnstbl",
    "expandedcolortbl",
    "generator"
  ];
  for (const name of ignoredGroups) {
    const startRe = new RegExp(`\\{\\\\${name}\\b`, "g");
    let match;
    while ((match = startRe.exec(text2)) !== null) {
      let depth = 0;
      let end = match.index;
      for (; end < text2.length; end++) {
        if (text2[end] === "{") depth += 1;
        else if (text2[end] === "}") {
          depth -= 1;
          if (depth === 0) break;
        }
      }
      if (depth === 0) {
        text2 = text2.slice(0, match.index) + text2.slice(end + 1);
        startRe.lastIndex = match.index;
      } else {
        break;
      }
    }
  }
  text2 = text2.replace(/\\par[d]?\b ?/g, "\n").replace(/\\line\b ?/g, "\n").replace(/\\tab\b ?/g, "	").replace(/\\u(-?\d+)\??/g, (_m, n) => {
    let code = Number.parseInt(n, 10);
    if (code < 0) code += 65536;
    return Number.isFinite(code) && code > 0 ? String.fromCharCode(code) : "";
  }).replace(/\\'([0-9a-fA-F]{2})/g, (_m, hex) => String.fromCharCode(Number.parseInt(hex, 16))).replace(/\\([{}\\])/g, "$1").replace(/\\\*\\[a-zA-Z]+[^;{}]*;?/g, "").replace(/\\[a-zA-Z]+-?\d* ?/g, "").replace(/[{}]/g, "");
  return text2.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").map((line) => line.replace(/[ \t]+/g, " ").trim()).filter((line, idx, arr) => line !== "" || idx > 0 && arr[idx - 1] !== "").join("\n").trim();
}
function extractPlainText(raw) {
  return raw.replace(/^\uFEFF/, "").replace(/\0/g, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
}
var init_officeTextParsers = __esm({
  "src/utils/officeTextParsers.ts"() {
  }
});

// server/documentExtractor.ts
import path from "node:path";
function suggestTitle(filename) {
  const stem = path.basename(filename, path.extname(filename));
  const cleaned = stem.replace(/[_-]+/g, " ").trim();
  return cleaned ? cleaned.slice(0, 120) : "Untitled Lecture";
}
function isZipSignature(rawBytes) {
  return rawBytes.length >= 4 && rawBytes.readUInt32BE(0) === 1347093252;
}
function extractLegacyDoc(rawBytes) {
  const text2 = rawBytes.toString("utf16le");
  const utf16Matches = text2.match(/[\x20-\x7e\r\n\t]{12,}/g) || [];
  let parts = utf16Matches.map((p) => p.trim()).filter((p) => p.split(/\s+/).length >= 3);
  if (parts.length === 0) {
    const latin = rawBytes.toString("latin1");
    const asciiMatches = latin.match(/[\x20-\x7e\r\n\t]{20,}/g) || [];
    parts = asciiMatches.map((p) => p.trim()).filter((p) => p.split(/\s+/).length >= 3);
  }
  const cleaned = parts.join("\n").trim();
  if (cleaned.length < 40) {
    throw new ServiceError(
      422,
      "Unreadable legacy .doc file",
      "This legacy binary .doc file could not be parsed cleanly. Please save it as .docx or .pdf, or paste the lecture text directly."
    );
  }
  return cleaned;
}
function buildTextResult(params) {
  const pageCount = params.pageCount ?? 1;
  const pagesWithText = params.pagesWithText ?? 1;
  const ocrPagesUsed = params.ocrPagesUsed ?? 0;
  if (params.shortNote) {
    const wordCount2 = (params.extracted.match(/\S+/g) || []).length;
    const isLowText2 = wordCount2 < 15 || params.extracted.length < 80;
    return {
      filename: params.filename,
      file_size_bytes: params.sizeBytes,
      page_count: pageCount,
      pages_with_text: pagesWithText,
      ocr_pages_used: ocrPagesUsed,
      word_count: wordCount2,
      is_low_text: isLowText2,
      warning: isLowText2 ? "Very little text was found in this file. Please paste additional lecture notes before generating a summary." : null,
      extracted_text: params.extracted,
      suggested_title: suggestTitle(params.filename),
      ...params.promptTokens !== void 0 ? { _usage_prompt_tokens: params.promptTokens } : {},
      ...params.completionTokens !== void 0 ? { _usage_completion_tokens: params.completionTokens } : {},
      ...params.modelUsed ? { _usage_model: params.modelUsed } : {}
    };
  }
  const { wordCount, isLowText, warning } = analyzeTextDensity(
    params.extracted,
    pageCount,
    pagesWithText
  );
  return {
    filename: params.filename,
    file_size_bytes: params.sizeBytes,
    page_count: pageCount,
    pages_with_text: pagesWithText,
    ocr_pages_used: ocrPagesUsed,
    word_count: wordCount,
    is_low_text: isLowText,
    warning,
    extracted_text: params.extracted,
    suggested_title: suggestTitle(params.filename),
    ...params.promptTokens !== void 0 ? { _usage_prompt_tokens: params.promptTokens } : {},
    ...params.completionTokens !== void 0 ? { _usage_completion_tokens: params.completionTokens } : {},
    ...params.modelUsed ? { _usage_model: params.modelUsed } : {}
  };
}
async function extractLectureFile(file) {
  const filename = file.originalname || "lecture.txt";
  const ext = path.extname(filename).toLowerCase();
  const cleanExt = ext.replace(/^\./, "");
  const contentType = (file.mimetype || "").toLowerCase().split(";")[0].trim();
  const isImage = contentType !== "image/svg+xml" && (IMAGE_EXT_SET.has(cleanExt) || contentType.startsWith("image/"));
  if (!isImage && !isSupportedDocumentExt(cleanExt)) {
    throw new ServiceError(
      400,
      "Unsupported file type",
      "Supported lecture formats: PDF, Word (.docx, .doc), PowerPoint (.pptx), Excel (.xlsx), OpenDocument (.odt, .odp), RTF, HTML, Markdown, CSV, JSON, XML, TXT, images (PNG, JPG, WebP, GIF, BMP, TIFF, HEIC), and audio recordings."
    );
  }
  const rawBytes = file.buffer;
  const sizeBytes = rawBytes.length;
  const maxBytes = 25 * 1024 * 1024;
  if (sizeBytes === 0) {
    throw new ServiceError(400, "Empty file", "The uploaded file is empty.");
  }
  if (sizeBytes > maxBytes) {
    throw new ServiceError(413, "File too large", "Maximum allowed file size is 25 MB.");
  }
  if (isImage) {
    const mimeType = IMAGE_MIME_MAP[cleanExt] || (contentType.startsWith("image/") && contentType !== "image/svg+xml" ? contentType : "image/jpeg");
    const ocr = await extractTextFromImageWithGemini(rawBytes, mimeType);
    if (!ocr.extractedText || ocr.extractedText.replace(/\s+/g, "").length < 5) {
      throw new ServiceError(
        422,
        "No readable text in image",
        "No readable lecture text was detected in this image. Please upload a clearer, well-lit photo or screenshot."
      );
    }
    return buildTextResult({
      filename,
      sizeBytes,
      extracted: ocr.extractedText,
      pageCount: 1,
      pagesWithText: 1,
      ocrPagesUsed: 1,
      promptTokens: ocr.promptTokens,
      completionTokens: ocr.completionTokens,
      modelUsed: ocr.modelUsed,
      shortNote: true
    });
  }
  if (isPlainTextExt(cleanExt)) {
    const text2 = extractPlainText(rawBytes.toString("utf8"));
    if (!text2) {
      throw new ServiceError(400, "No readable text", "The file contains no readable text content.");
    }
    return buildTextResult({ filename, sizeBytes, extracted: text2, shortNote: true });
  }
  if (cleanExt === "html" || cleanExt === "htm") {
    const text2 = extractHtmlText(rawBytes.toString("utf8"));
    if (!text2) {
      throw new ServiceError(
        422,
        "No readable text in HTML",
        "The HTML file contains no readable lecture content."
      );
    }
    return buildTextResult({ filename, sizeBytes, extracted: text2, shortNote: true });
  }
  if (cleanExt === "rtf") {
    const text2 = extractRtfText(rawBytes.toString("utf8"));
    if (!text2) {
      throw new ServiceError(
        422,
        "No readable text in RTF",
        "The RTF file contains no readable lecture content."
      );
    }
    return buildTextResult({ filename, sizeBytes, extracted: text2, shortNote: true });
  }
  if (cleanExt === "docx") {
    if (!isZipSignature(rawBytes)) {
      throw new ServiceError(
        400,
        "Invalid DOCX file",
        "File signature does not match a valid .docx document."
      );
    }
    let extracted = "";
    try {
      const { default: JSZip } = await import("jszip");
      const zip = await JSZip.loadAsync(rawBytes);
      extracted = await extractDocxFromZip(zip);
    } catch (err) {
      throw new ServiceError(
        400,
        "Invalid DOCX file",
        `Could not read Word document: ${err instanceof Error ? err.message : String(err)}`
      );
    }
    if (!extracted) {
      throw new ServiceError(
        422,
        "No text found in DOCX",
        "This Word document contains no extractable paragraphs or tables."
      );
    }
    return buildTextResult({ filename, sizeBytes, extracted });
  }
  if (cleanExt === "pptx") {
    if (!isZipSignature(rawBytes)) {
      throw new ServiceError(
        400,
        "Invalid PPTX file",
        "File signature does not match a valid .pptx presentation."
      );
    }
    try {
      const { default: JSZip } = await import("jszip");
      const zip = await JSZip.loadAsync(rawBytes);
      const result = await extractPptxFromZip(zip);
      if (!result.text) {
        throw new ServiceError(
          422,
          "No text found in PPTX",
          "This PowerPoint deck contains no extractable slide text. If slides are images, upload screenshots or paste the notes."
        );
      }
      return buildTextResult({
        filename,
        sizeBytes,
        extracted: result.text,
        pageCount: result.slideCount,
        pagesWithText: result.slidesWithText
      });
    } catch (err) {
      if (err instanceof ServiceError) throw err;
      throw new ServiceError(
        400,
        "Invalid PPTX file",
        `Could not read PowerPoint presentation: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }
  if (cleanExt === "odt" || cleanExt === "odp") {
    if (!isZipSignature(rawBytes)) {
      throw new ServiceError(
        400,
        `Invalid ${cleanExt.toUpperCase()} file`,
        `File signature does not match a valid .${cleanExt} document.`
      );
    }
    try {
      const { default: JSZip } = await import("jszip");
      const zip = await JSZip.loadAsync(rawBytes);
      const extracted = await extractOpenDocumentFromZip(zip);
      if (!extracted) {
        throw new ServiceError(
          422,
          `No text found in ${cleanExt.toUpperCase()}`,
          "This OpenDocument file contains no extractable text."
        );
      }
      return buildTextResult({ filename, sizeBytes, extracted });
    } catch (err) {
      if (err instanceof ServiceError) throw err;
      throw new ServiceError(
        400,
        `Invalid ${cleanExt.toUpperCase()} file`,
        `Could not read OpenDocument file: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }
  if (cleanExt === "xlsx") {
    if (!isZipSignature(rawBytes)) {
      throw new ServiceError(
        400,
        "Invalid XLSX file",
        "File signature does not match a valid .xlsx workbook."
      );
    }
    try {
      const { default: JSZip } = await import("jszip");
      const zip = await JSZip.loadAsync(rawBytes);
      const result = await extractXlsxFromZip(zip);
      if (!result.text) {
        throw new ServiceError(
          422,
          "No text found in XLSX",
          "This Excel workbook contains no readable cells."
        );
      }
      return buildTextResult({
        filename,
        sizeBytes,
        extracted: result.text,
        pageCount: result.sheetCount,
        pagesWithText: result.sheetsWithText,
        shortNote: true
      });
    } catch (err) {
      if (err instanceof ServiceError) throw err;
      throw new ServiceError(
        400,
        "Invalid XLSX file",
        `Could not read Excel workbook: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }
  if (cleanExt === "doc") {
    const extracted = extractLegacyDoc(rawBytes);
    return buildTextResult({ filename, sizeBytes, extracted });
  }
  const head = rawBytes.subarray(0, 32).toString("latin1").trimStart();
  if (!head.startsWith("%PDF-")) {
    throw new ServiceError(
      400,
      "Invalid PDF file",
      "File signature does not match a valid PDF document."
    );
  }
  let pageCount = 0;
  let perPageTexts = [];
  try {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(rawBytes));
    try {
      const result = await extractText(pdf, { mergePages: false });
      pageCount = result.totalPages || 0;
      perPageTexts = Array.isArray(result.text) ? result.text : [String(result.text || "")];
    } finally {
      const destroyFn = pdf.destroy;
      if (typeof destroyFn === "function") {
        await destroyFn.call(pdf).catch(() => void 0);
      }
    }
  } catch (err) {
    throw new ServiceError(
      400,
      "Corrupted or encrypted PDF",
      `Could not read PDF file: ${err instanceof Error ? err.message : String(err)}`
    );
  }
  if (pageCount === 0) {
    throw new ServiceError(400, "Empty PDF", "The uploaded PDF contains zero pages.");
  }
  const rawPages = perPageTexts.map((txt, idx) => ({
    pageNum: idx + 1,
    text: cleanSinglePageText(txt),
    usedOcr: false
  }));
  const { assembled, pagesWithText } = assemblePageSections(rawPages);
  if (!assembled || assembled.replace(/\s+/g, "").length < 15) {
    throw new ServiceError(
      422,
      "No selectable text found in PDF",
      "This PDF appears to be scanned images and no readable text could be extracted. Please upload page screenshots as images (for OCR), paste lecture text directly, or upload a text-based PDF/DOCX."
    );
  }
  return buildTextResult({
    filename,
    sizeBytes,
    extracted: assembled,
    pageCount,
    pagesWithText
  });
}
async function validateOptionalAudio(file) {
  const filename = file.originalname || "audio.mp3";
  const ext = path.extname(filename).toLowerCase();
  const cleanExt = ext.replace(/^\./, "");
  const contentType = (file.mimetype || "").toLowerCase();
  if (!AUDIO_EXT_SET.has(cleanExt) && !contentType.startsWith("audio/")) {
    throw new ServiceError(
      400,
      "Unsupported audio format",
      "Supported audio formats: .mp3, .wav, .m4a, .ogg, .opus, .aac, .flac, .webm, .aiff, .mp4, .amr, and .3gp."
    );
  }
  const sizeBytes = file.buffer.length;
  if (sizeBytes === 0) {
    throw new ServiceError(400, "Empty audio file", "The uploaded audio file is empty.");
  }
  if (sizeBytes > 50 * 1024 * 1024) {
    throw new ServiceError(413, "Audio file too large", "Maximum audio size is 50 MB.");
  }
  const mimeType = AUDIO_MIME_MAP[cleanExt] || (contentType.startsWith("audio/") ? contentType.split(";")[0].trim() : "audio/mpeg");
  const { transcribedText, message, errorCode } = await transcribeAudioWithGemini(file.buffer, mimeType);
  return {
    filename,
    file_size_bytes: sizeBytes,
    suggested_title: suggestTitle(filename),
    status: transcribedText ? "transcribed" : "attached_optional",
    transcribed_text: transcribedText,
    message,
    ...errorCode ? { error_code: errorCode } : {}
  };
}
var init_documentExtractor = __esm({
  "server/documentExtractor.ts"() {
    init_fileTypes();
    init_officeTextParsers();
    init_lectureLogic();
    init_aiService();
  }
});

// src/db/users.ts
import { eq as eq2 } from "drizzle-orm";
async function getOrCreateFirebaseUser(params) {
  const email = params.email.trim().toLowerCase();
  const displayName = (params.fullName || "").trim() || email.split("@")[0]?.replace(/[._]+/g, " ").trim() || "Student";
  try {
    if (params.emailVerified) {
      const [byEmail] = await db.select().from(users).where(eq2(users.email, email)).limit(1);
      if (byEmail && byEmail.uid !== params.uid) {
        const [updated] = await db.update(users).set({
          uid: params.uid,
          fullName: byEmail.fullName || displayName
        }).where(eq2(users.id, byEmail.id)).returning();
        return updated;
      }
    }
    const result = await db.insert(users).values({
      uid: params.uid,
      email,
      fullName: displayName,
      registrationNo: null,
      passwordHash: null,
      role: "student"
    }).onConflictDoUpdate({
      target: users.uid,
      set: { email }
    }).returning();
    return result[0];
  } catch (error) {
    console.error("Database user upsert failed:", error);
    throw new Error("Database query failed. Please try again later.", { cause: error });
  }
}
async function findUserByEmail(email) {
  try {
    const [row] = await db.select().from(users).where(eq2(users.email, email.trim().toLowerCase())).limit(1);
    return row ?? null;
  } catch (error) {
    console.error("Database user lookup failed:", error);
    throw new Error("Database query failed. Please try again later.", { cause: error });
  }
}
async function findUserById(id) {
  try {
    const [row] = await db.select().from(users).where(eq2(users.id, id)).limit(1);
    return row ?? null;
  } catch (error) {
    console.error("Database user lookup failed:", error);
    throw new Error("Database query failed. Please try again later.", { cause: error });
  }
}
async function findUserByRegNo(registrationNo) {
  try {
    const [row] = await db.select().from(users).where(eq2(users.registrationNo, registrationNo.trim().toUpperCase())).limit(1);
    return row ?? null;
  } catch (error) {
    console.error("Database user lookup failed:", error);
    throw new Error("Database query failed. Please try again later.", { cause: error });
  }
}
var init_users = __esm({
  "src/db/users.ts"() {
    init_db();
    init_schema();
  }
});

// src/lib/firebase-admin.ts
import crypto3 from "node:crypto";
import fs from "node:fs";
import path2 from "node:path";
function resolveProjectId() {
  const fromEnv = (process.env["FIREBASE_PROJECT_ID"] || "").trim();
  if (fromEnv) return fromEnv;
  const candidates = [
    path2.resolve(process.cwd(), "firebase-applet-config.json"),
    path2.resolve(process.cwd(), "..", "firebase-applet-config.json")
  ];
  for (const filePath of candidates) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
      if (parsed.projectId) return parsed.projectId;
    } catch {
    }
  }
  return void 0;
}
function decodeBase64UrlJson(segment) {
  const raw = Buffer.from(segment, "base64url").toString("utf8");
  return JSON.parse(raw);
}
async function fetchGoogleJwk(kid, forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedJwks && cachedJwks.expiresAtMs > now) {
    const hit = cachedJwks.keysByKid.get(kid);
    if (hit) return hit;
  }
  const response = await fetch(GOOGLE_JWKS_URL, { method: "GET" });
  if (!response.ok) {
    throw new Error(`Failed to fetch Firebase public keys (${response.status}).`);
  }
  const body = await response.json();
  const keysByKid = /* @__PURE__ */ new Map();
  for (const jwk of body.keys || []) {
    if (jwk.kid) {
      keysByKid.set(jwk.kid, jwk);
    }
  }
  const cacheControl = response.headers.get("cache-control") || "";
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const ttlSeconds = maxAgeMatch ? Math.min(Number.parseInt(maxAgeMatch[1], 10) || 3600, 21600) : 3600;
  cachedJwks = {
    keysByKid,
    expiresAtMs: now + ttlSeconds * 1e3
  };
  return keysByKid.get(kid) ?? null;
}
async function verifyFirebaseIdToken(token) {
  const projectId = resolveProjectId();
  if (!projectId) {
    throw new Error("Firebase project ID is not configured.");
  }
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed Firebase ID token.");
  }
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson(headerB64);
  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Invalid Firebase token header.");
  }
  const payload = decodeBase64UrlJson(payloadB64);
  const nowSec = Math.floor(Date.now() / 1e3);
  const exp = Number(payload.exp);
  const iat = Number(payload.iat);
  const sub = typeof payload.sub === "string" ? payload.sub.trim() : "";
  const iss = typeof payload.iss === "string" ? payload.iss : "";
  const aud = typeof payload.aud === "string" ? payload.aud : "";
  const expectedIss = `https://securetoken.google.com/${projectId}`;
  if (iss !== expectedIss) {
    throw new Error("Invalid Firebase token issuer.");
  }
  if (aud !== projectId) {
    throw new Error("Invalid Firebase token audience.");
  }
  if (!Number.isFinite(exp) || exp <= nowSec) {
    throw new Error("Firebase ID token has expired.");
  }
  if (!Number.isFinite(iat) || iat > nowSec + 300) {
    throw new Error("Invalid Firebase token issued-at time.");
  }
  if (!sub || sub.length > 128) {
    throw new Error("Invalid Firebase token subject.");
  }
  let jwk = await fetchGoogleJwk(header.kid, false);
  if (!jwk) {
    jwk = await fetchGoogleJwk(header.kid, true);
  }
  if (!jwk) {
    throw new Error("Matching Firebase signing key not found.");
  }
  const publicKey = crypto3.createPublicKey({ key: jwk, format: "jwk" });
  const signingInput = Buffer.from(`${headerB64}.${payloadB64}`, "utf8");
  const signature = Buffer.from(signatureB64, "base64url");
  const valid = crypto3.verify("RSA-SHA256", signingInput, publicKey, signature);
  if (!valid) {
    throw new Error("Invalid Firebase token signature.");
  }
  return {
    uid: sub,
    email: typeof payload.email === "string" ? payload.email : void 0,
    email_verified: payload.email_verified === true,
    name: typeof payload.name === "string" ? payload.name : void 0,
    iss,
    aud,
    exp,
    iat
  };
}
var GOOGLE_JWKS_URL, cachedJwks;
var init_firebase_admin = __esm({
  "src/lib/firebase-admin.ts"() {
    GOOGLE_JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
    cachedJwks = null;
  }
});

// src/middleware/auth.ts
var requireAuth;
var init_auth2 = __esm({
  "src/middleware/auth.ts"() {
    init_firebase_admin();
    init_users();
    init_auth();
    requireAuth = async (req, res, next) => {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401).json({ detail: "Authentication required. Please log in." });
        return;
      }
      const token = authHeader.slice("Bearer ".length).trim();
      if (!token) {
        res.status(401).json({ detail: "Authentication required. Please log in." });
        return;
      }
      const payload = decodeAccessToken(token);
      if (payload && payload.sub) {
        const userId = Number.parseInt(String(payload.sub), 10);
        if (!Number.isFinite(userId)) {
          res.status(401).json({ detail: "Invalid session token." });
          return;
        }
        try {
          const user = await findUserById(userId);
          if (!user) {
            res.status(401).json({ detail: "User account not found." });
            return;
          }
          req.currentUser = user;
          next();
          return;
        } catch (error) {
          console.error("Error loading authenticated user:", error);
          res.status(500).json({ error: "Database query failed. Please try again later." });
          return;
        }
      }
      let decoded = null;
      try {
        decoded = await verifyFirebaseIdToken(token);
      } catch {
        decoded = null;
      }
      if (!decoded) {
        res.status(401).json({ detail: "Session expired or invalid token. Please log in again." });
        return;
      }
      if (!decoded.email) {
        res.status(401).json({ detail: "Google account must provide an email address." });
        return;
      }
      try {
        req.user = decoded;
        req.currentUser = await getOrCreateFirebaseUser({
          uid: decoded.uid,
          email: decoded.email,
          fullName: decoded.name ?? null,
          emailVerified: Boolean(decoded.email_verified)
        });
        next();
      } catch (error) {
        console.error("Error syncing authenticated user:", error);
        res.status(500).json({ error: "Database query failed. Please try again later." });
      }
    };
  }
});

// server.ts
var server_exports = {};
__export(server_exports, {
  createApp: () => createApp
});
import "dotenv/config";
import crypto4 from "node:crypto";
import express from "express";
import multer from "multer";
import { and as and2, asc, desc, eq as eq3, inArray as inArray2, or } from "drizzle-orm";
function toIso(value) {
  return value instanceof Date ? value.toISOString() : String(value);
}
function getPgErrorCode(error) {
  if (!error || typeof error !== "object") return void 0;
  const err = error;
  return err.code || err.cause?.code;
}
function safeParseJson(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}
async function recordUsage(userId, operation, provider, model, promptTokens, completionTokens) {
  const cost = promptTokens / 1e6 * 0.1 + completionTokens / 1e6 * 0.4;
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
      usageDate: todayDateString()
    });
    return roundedCost;
  } catch (error) {
    console.error("Database usage log insert failed:", error);
    throw new Error("Database query failed. Please try again later.", { cause: error });
  }
}
async function serializeSummaryDetail(lecture, summary, activeLanguage) {
  try {
    const [versionsList, glossaryList, quickRevisionsList] = await Promise.all([
      db.select().from(summaryLanguages).where(eq3(summaryLanguages.summaryId, summary.id)).orderBy(asc(summaryLanguages.id)),
      db.select().from(glossaryTerms).where(eq3(glossaryTerms.lectureId, lecture.id)).orderBy(asc(glossaryTerms.id)),
      db.select().from(quickRevisions).where(eq3(quickRevisions.summaryId, summary.id)).orderBy(asc(quickRevisions.id))
    ]);
    const versions = {};
    for (const ver of versionsList) {
      const keyPoints = safeParseJson(ver.keyPointsJson, []);
      versions[ver.language] = {
        language: ver.language,
        summary_text: ver.summaryText,
        key_points: Array.isArray(keyPoints) ? keyPoints.map(String) : [],
        model_used: ver.modelUsed,
        tokens_used: ver.tokensUsed,
        created_at: toIso(ver.createdAt)
      };
    }
    let chosenLang = activeLanguage;
    if (!chosenLang || !versions[chosenLang]) {
      chosenLang = Object.keys(versions)[0] || "Tamil";
    }
    const glossary = glossaryList.map((g) => ({
      id: g.id,
      term_en: g.termEn,
      meaning_si: g.meaningSi,
      meaning_ta: g.meaningTa,
      explanation: g.explanation
    }));
    const quick_revisions = {};
    for (const qr of quickRevisionsList) {
      quick_revisions[qr.language] = {
        language: qr.language,
        mcqs: safeParseJson(qr.mcqsJson, []),
        flashcards: safeParseJson(qr.flashcardsJson, []),
        short_questions: safeParseJson(qr.shortQuestionsJson, []),
        model_used: qr.modelUsed,
        tokens_used: qr.tokensUsed,
        created_at: toIso(qr.createdAt)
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
      quick_revisions
    };
  } catch (error) {
    console.error("Database summary serialization failed:", error);
    throw new Error("Database query failed. Please try again later.", { cause: error });
  }
}
async function findOwnedSummaryAndLecture(summaryId, userId) {
  if (!Number.isInteger(summaryId) || summaryId <= 0) return null;
  const rows = await db.select({ summary: summaries, lecture: lectures }).from(summaries).innerJoin(lectures, eq3(summaries.lectureId, lectures.id)).where(and2(eq3(summaries.id, summaryId), eq3(lectures.userId, userId))).limit(1);
  return rows[0] ?? null;
}
function createApp() {
  const app = express();
  app.use(express.json({ limit: "5mb" }));
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });
  app.get("/api/v1/health", (_req, res) => {
    const { provider, model } = getActiveProviderInfo();
    res.json({
      status: "ok",
      app: "LectureMind API",
      ai_provider: provider,
      ai_model: model
    });
  });
  app.post("/api/v1/auth/register", rateLimit("auth_register", 10, 300), async (req, res, next) => {
    try {
      const body = req.body || {};
      const email = String(body.email || "").trim().toLowerCase();
      const regNo = String(body.registration_no || "").trim().toUpperCase();
      const fullName = String(body.full_name || "").trim();
      const password = String(body.password || "");
      if (!isUniversityEmail(email)) {
        res.status(422).json({
          error: "Validation error",
          detail: "Please use a university email address (@stu.vau.ac.lk or .ac.lk)."
        });
        return;
      }
      if (regNo.length < 3 || regNo.length > 50) {
        res.status(422).json({
          error: "Validation error",
          detail: "Registration number must be between 3 and 50 characters."
        });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(422).json({
          error: "Validation error",
          detail: "Password must be at least 8 characters."
        });
        return;
      }
      const [existingEmail, existingReg] = await Promise.all([
        findUserByEmail(email),
        findUserByRegNo(regNo)
      ]);
      if (existingEmail) {
        res.status(409).json({
          error: "Email already registered",
          detail: "An account with this university email already exists."
        });
        return;
      }
      if (existingReg) {
        res.status(409).json({
          error: "Registration number already used",
          detail: "An account with this registration number already exists."
        });
        return;
      }
      const displayName = fullName || email.split("@")[0].replace(/[._]+/g, " ").trim() || "Student";
      const [created] = await db.insert(users).values({
        uid: `local:${crypto4.randomUUID()}`,
        fullName: displayName,
        registrationNo: regNo,
        email,
        passwordHash: hashPassword(password),
        role: "student"
      }).returning();
      const token = createAccessToken(created.id, { email: created.email, role: created.role });
      res.status(201).json({
        access_token: token,
        token_type: "bearer",
        user: await buildUserOut(created)
      });
    } catch (error) {
      if (getPgErrorCode(error) === "23505") {
        res.status(409).json({
          error: "Account already exists",
          detail: "An account with this university email or registration number already exists."
        });
        return;
      }
      next(error);
    }
  });
  app.post("/api/v1/auth/login", rateLimit("auth_login", 15, 300), async (req, res, next) => {
    try {
      const body = req.body || {};
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      if (!isUniversityEmail(email)) {
        res.status(422).json({
          error: "Validation error",
          detail: "Please use a university email address (@stu.vau.ac.lk or .ac.lk)."
        });
        return;
      }
      const user = await findUserByEmail(email);
      if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
        res.status(401).json({
          error: "Invalid credentials",
          detail: user && !user.passwordHash ? "This account uses Google Sign-In. Please continue with Google." : "Incorrect university email or password."
        });
        return;
      }
      const token = createAccessToken(user.id, { email: user.email, role: user.role });
      res.json({
        access_token: token,
        token_type: "bearer",
        user: await buildUserOut(user)
      });
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/v1/auth/reset-password", rateLimit("auth_reset", 5, 900), async (req, res, next) => {
    try {
      const body = req.body || {};
      const email = String(body.email || "").trim().toLowerCase();
      const regNo = String(body.registration_no || "").trim().toUpperCase();
      const newPassword = String(body.new_password || "");
      if (!isUniversityEmail(email)) {
        res.status(422).json({
          error: "Validation error",
          detail: "Please use a university email address (@stu.vau.ac.lk or .ac.lk)."
        });
        return;
      }
      if (newPassword.length < 8 || newPassword.length > 128) {
        res.status(422).json({
          error: "Validation error",
          detail: "New password must be at least 8 characters."
        });
        return;
      }
      const user = await findUserByEmail(email);
      if (!user || !user.registrationNo || user.registrationNo.trim().toUpperCase() !== regNo) {
        res.status(400).json({
          error: "Verification failed",
          detail: "University email and registration number do not match an existing account."
        });
        return;
      }
      await db.update(users).set({ passwordHash: hashPassword(newPassword) }).where(eq3(users.id, user.id));
      res.json({
        message: "Password updated successfully. You can now log in with your new password."
      });
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/v1/auth/logout", (_req, res) => {
    res.json({ message: "Logged out successfully." });
  });
  app.get("/api/v1/auth/me", requireAuth, async (req, res, next) => {
    try {
      res.json(await buildUserOut(req.currentUser));
    } catch (error) {
      next(error);
    }
  });
  app.post(
    "/api/v1/lectures/extract",
    requireAuth,
    rateLimit("lecture_extract", 10, 60),
    upload.single("file"),
    async (req, res, next) => {
      try {
        if (!req.file) {
          throw new ServiceError(400, "Missing file", "Please attach a lecture file to upload.");
        }
        const result = await extractLectureFile(req.file);
        const {
          _usage_prompt_tokens,
          _usage_completion_tokens,
          _usage_model,
          ...publicResult
        } = result;
        if (publicResult.ocr_pages_used > 0) {
          const { provider, model } = getActiveProviderInfo();
          await recordUsage(
            req.currentUser.id,
            "image_ocr",
            provider,
            _usage_model || model,
            _usage_prompt_tokens || 0,
            _usage_completion_tokens || Math.max(1, Math.floor((publicResult.extracted_text || "").length / 4))
          );
        }
        res.json({
          ...publicResult,
          detected_language: detectSourceLanguage(publicResult.extracted_text)
        });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/v1/lectures/audio-optional",
    requireAuth,
    rateLimit("lecture_audio", 120, 300),
    upload.single("file"),
    async (req, res, next) => {
      try {
        if (!req.file) {
          throw new ServiceError(400, "Missing audio file", "Please attach an audio file.");
        }
        const result = await validateOptionalAudio(req.file);
        if (result.status === "transcribed") {
          const { provider, model } = getActiveProviderInfo();
          await recordUsage(
            req.currentUser.id,
            "audio_transcribe",
            provider,
            model,
            0,
            Math.max(1, Math.floor((result.transcribed_text || "").length / 4))
          );
        }
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  app.post("/api/v1/summaries/estimate", requireAuth, (req, res) => {
    const body = req.body || {};
    const text2 = String(body.text || "");
    if (text2.trim().length < 10) {
      res.status(422).json({
        error: "Validation error",
        detail: "Please provide at least 10 characters to estimate cost."
      });
      return;
    }
    const summaryLength = String(body.summary_length || "detailed").toLowerCase();
    const includeGlossary = body.include_glossary !== false;
    const { provider, model } = getActiveProviderInfo();
    res.json(estimateProcessingCost(text2, summaryLength, includeGlossary, provider, model));
  });
  app.post(
    "/api/v1/summaries/generate",
    requireAuth,
    rateLimit("ai_summarize", 6, 60),
    async (req, res, next) => {
      try {
        const user = req.currentUser;
        const body = req.body || {};
        const title = String(body.title || "Untitled Lecture").trim() || "Untitled Lecture";
        const subject = String(body.subject || "General Studies").trim() || "General Studies";
        const sourceLanguageInput = String(body.source_language || "Auto");
        const summaryLanguage = String(body.summary_language || "Tamil");
        const summaryLength = String(body.summary_length || "detailed").toLowerCase();
        const includeGlossary = body.include_glossary !== false;
        const inputType = String(body.input_type || "text");
        const originalFilename = body.original_filename ? String(body.original_filename) : null;
        const fileSizeBytes = typeof body.file_size_bytes === "number" ? body.file_size_bytes : null;
        const pageCount = typeof body.page_count === "number" ? body.page_count : null;
        const contentText = String(body.content_text || "");
        if (!VALID_SUMMARY_LANGUAGES.has(summaryLanguage)) {
          throw new ServiceError(422, "Invalid summary language", "Choose Tamil, Sinhala, or Simple English.");
        }
        if (contentText.length < 40) {
          throw new ServiceError(422, "Insufficient lecture text", "Please provide at least 40 characters of lecture content.");
        }
        if (contentText.length > 15e4) {
          throw new ServiceError(413, "Lecture text too long", "Maximum lecture length per summary is 150,000 characters.");
        }
        const wordCount = (contentText.match(/\S+/g) || []).length;
        if (wordCount < 12 || inputType === "pdf" && pageCount && pageCount >= 3 && wordCount < 35) {
          throw new ServiceError(
            422,
            "Insufficient lecture text",
            "Very little lecture text could be extracted from this PDF. Please paste your lecture text directly."
          );
        }
        const contentHash = computeContentHash(contentText);
        const { provider: activeProvider } = getActiveProviderInfo();
        const cachedMatches = await db.select({
          lecture: lectures,
          summary: summaries,
          version: summaryLanguages
        }).from(uploadedMaterials).innerJoin(lectures, eq3(uploadedMaterials.lectureId, lectures.id)).innerJoin(summaries, eq3(summaries.lectureId, lectures.id)).innerJoin(
          summaryLanguages,
          and2(
            eq3(summaryLanguages.summaryId, summaries.id),
            eq3(summaryLanguages.language, summaryLanguage)
          )
        ).where(
          and2(
            eq3(lectures.userId, user.id),
            eq3(uploadedMaterials.contentHash, contentHash),
            eq3(summaries.summaryLength, summaryLength),
            eq3(summaries.includeGlossary, includeGlossary)
          )
        ).orderBy(desc(summaries.id)).limit(1);
        if (cachedMatches.length > 0) {
          const hit = cachedMatches[0];
          const isStaleDemo = hit.version.modelUsed === "demo-offline-v1" && activeProvider !== "demo";
          const cachedPoints = safeParseJson(hit.version.keyPointsJson, []);
          const isWrongScript = activeProvider !== "demo" && !matchesSummaryVersionScript(hit.version.summaryText, cachedPoints, summaryLanguage);
          if (!isStaleDemo && !isWrongScript) {
            res.status(201).json(await serializeSummaryDetail(hit.lecture, hit.summary, summaryLanguage));
            return;
          }
        }
        const detectedSourceLang = !sourceLanguageInput || sourceLanguageInput === "Auto" ? detectSourceLanguage(contentText) : sourceLanguageInput;
        const aiRes = await generateStructuredSummary({
          lectureText: contentText,
          sourceLanguage: detectedSourceLang,
          targetLanguage: summaryLanguage,
          summaryLength,
          includeGlossary
        });
        const [lecture] = await db.insert(lectures).values({
          userId: user.id,
          title,
          subject,
          sourceLanguage: detectedSourceLang
        }).returning();
        await db.insert(uploadedMaterials).values({
          lectureId: lecture.id,
          inputType,
          originalFilename,
          fileSizeBytes,
          pageCount,
          extractedText: contentText,
          contentHash
        });
        const costUsd = await recordUsage(
          user.id,
          "summarize",
          aiRes.provider,
          aiRes.modelUsed,
          aiRes.promptTokens,
          aiRes.completionTokens
        );
        const [summary] = await db.insert(summaries).values({
          lectureId: lecture.id,
          summaryLength,
          includeGlossary,
          chunkCount: aiRes.chunkCount,
          estimatedCostUsd: costUsd,
          isSavedToLibrary: false
        }).returning();
        const keyPoints = Array.isArray(aiRes.data.key_points) ? aiRes.data.key_points.map(String) : [];
        await db.insert(summaryLanguages).values({
          summaryId: summary.id,
          language: summaryLanguage,
          summaryText: String(aiRes.data.summary_text || "").trim(),
          keyPointsJson: JSON.stringify(keyPoints),
          modelUsed: aiRes.modelUsed,
          tokensUsed: aiRes.promptTokens + aiRes.completionTokens
        });
        if (includeGlossary && Array.isArray(aiRes.data.glossary)) {
          const rowsToInsert = aiRes.data.glossary.map((g) => ({
            lectureId: lecture.id,
            termEn: String(g.term_en || "").trim(),
            meaningSi: String(g.meaning_si || "").trim(),
            meaningTa: String(g.meaning_ta || "").trim(),
            explanation: String(g.explanation || "").trim() || null
          })).filter((g) => g.termEn && g.meaningSi && g.meaningTa);
          if (rowsToInsert.length > 0) {
            await db.insert(glossaryTerms).values(rowsToInsert);
          }
        }
        res.status(201).json(await serializeSummaryDetail(lecture, summary, summaryLanguage));
      } catch (err) {
        next(err);
      }
    }
  );
  app.get("/api/v1/summaries/:summaryId", requireAuth, async (req, res, next) => {
    try {
      const summaryId = Number.parseInt(String(req.params.summaryId), 10);
      const found = await findOwnedSummaryAndLecture(summaryId, req.currentUser.id);
      if (!found) {
        res.status(404).json({
          error: "Summary not found",
          detail: "The requested lecture summary could not be found."
        });
        return;
      }
      const lang = typeof req.query.language === "string" ? req.query.language : void 0;
      res.json(await serializeSummaryDetail(found.lecture, found.summary, lang));
    } catch (error) {
      next(error);
    }
  });
  app.post(
    "/api/v1/summaries/:summaryId/translate",
    requireAuth,
    rateLimit("ai_translate", 10, 60),
    async (req, res, next) => {
      try {
        const summaryId = Number.parseInt(String(req.params.summaryId), 10);
        const targetLanguage = String(req.body?.target_language || "");
        if (!VALID_SUMMARY_LANGUAGES.has(targetLanguage)) {
          throw new ServiceError(422, "Invalid target language", "Choose Tamil, Sinhala, or Simple English.");
        }
        const found = await findOwnedSummaryAndLecture(summaryId, req.currentUser.id);
        if (!found) {
          throw new ServiceError(404, "Summary not found", "The requested lecture summary could not be found.");
        }
        const { summary, lecture } = found;
        const { provider: activeProvider } = getActiveProviderInfo();
        const [existing] = await db.select().from(summaryLanguages).where(
          and2(
            eq3(summaryLanguages.summaryId, summary.id),
            eq3(summaryLanguages.language, targetLanguage)
          )
        ).limit(1);
        const existingPoints = existing ? safeParseJson(existing.keyPointsJson, []) : [];
        const isStaleDemo = existing && existing.modelUsed === "demo-offline-v1" && activeProvider !== "demo";
        const isWrongScript = existing && activeProvider !== "demo" && !matchesSummaryVersionScript(existing.summaryText, existingPoints, targetLanguage);
        if (existing && !isStaleDemo && !isWrongScript) {
          res.json({
            language: existing.language,
            summary_text: existing.summaryText,
            key_points: existingPoints,
            model_used: existing.modelUsed,
            tokens_used: existing.tokensUsed,
            created_at: toIso(existing.createdAt)
          });
          return;
        }
        const allVersions = await db.select().from(summaryLanguages).where(eq3(summaryLanguages.summaryId, summary.id)).orderBy(asc(summaryLanguages.id));
        const baseVersion = allVersions.find(
          (v) => v.language !== targetLanguage && v.language === "Simple English" && matchesTargetLanguageScript(v.summaryText, v.language)
        ) || allVersions.find(
          (v) => v.language !== targetLanguage && matchesTargetLanguageScript(v.summaryText, v.language)
        ) || allVersions[0];
        if (!baseVersion) {
          throw new ServiceError(400, "No source summary", "No base summary version exists to translate.");
        }
        const basePoints = safeParseJson(baseVersion.keyPointsJson, []);
        const [material] = await db.select().from(uploadedMaterials).where(eq3(uploadedMaterials.lectureId, lecture.id)).limit(1);
        const aiRes = await translateSummaryToLanguage({
          summaryText: baseVersion.summaryText,
          keyPoints: basePoints,
          targetLanguage,
          sourceText: material?.extractedText || null,
          summaryLength: summary.summaryLength
        });
        await recordUsage(
          req.currentUser.id,
          "translate_summary",
          aiRes.provider,
          aiRes.modelUsed,
          aiRes.promptTokens,
          aiRes.completionTokens
        );
        const translatedPoints = Array.isArray(aiRes.data.key_points) ? aiRes.data.key_points.map((p) => String(p).trim()).filter(Boolean) : [];
        const translatedText = String(aiRes.data.summary_text || "").trim();
        const tokensUsed = aiRes.promptTokens + aiRes.completionTokens;
        const [saved] = await db.insert(summaryLanguages).values({
          summaryId: summary.id,
          language: targetLanguage,
          summaryText: translatedText,
          keyPointsJson: JSON.stringify(translatedPoints),
          modelUsed: aiRes.modelUsed,
          tokensUsed
        }).onConflictDoUpdate({
          target: [summaryLanguages.summaryId, summaryLanguages.language],
          set: {
            summaryText: translatedText,
            keyPointsJson: JSON.stringify(translatedPoints),
            modelUsed: aiRes.modelUsed,
            tokensUsed
          }
        }).returning();
        res.json({
          language: saved.language,
          summary_text: saved.summaryText,
          key_points: translatedPoints,
          model_used: saved.modelUsed,
          tokens_used: saved.tokensUsed,
          created_at: toIso(saved.createdAt)
        });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/v1/summaries/:summaryId/quick-revision",
    requireAuth,
    rateLimit("ai_quick_revision", 10, 60),
    async (req, res, next) => {
      try {
        const summaryId = Number.parseInt(String(req.params.summaryId), 10);
        const targetLanguage = String(req.body?.target_language || "");
        if (!VALID_SUMMARY_LANGUAGES.has(targetLanguage)) {
          throw new ServiceError(422, "Invalid target language", "Choose Tamil, Sinhala, or Simple English.");
        }
        const found = await findOwnedSummaryAndLecture(summaryId, req.currentUser.id);
        if (!found) {
          throw new ServiceError(404, "Summary not found", "The requested lecture summary could not be found.");
        }
        const { summary, lecture } = found;
        const { provider: activeProvider } = getActiveProviderInfo();
        const [existing] = await db.select().from(quickRevisions).where(
          and2(
            eq3(quickRevisions.summaryId, summary.id),
            eq3(quickRevisions.language, targetLanguage)
          )
        ).limit(1);
        const isStaleDemo = existing && existing.modelUsed === "demo-offline-v1" && activeProvider !== "demo";
        if (existing && !isStaleDemo) {
          res.json({
            language: existing.language,
            mcqs: safeParseJson(existing.mcqsJson, []),
            flashcards: safeParseJson(existing.flashcardsJson, []),
            short_questions: safeParseJson(existing.shortQuestionsJson, []),
            model_used: existing.modelUsed,
            tokens_used: existing.tokensUsed,
            created_at: toIso(existing.createdAt)
          });
          return;
        }
        const [[material], allVersions] = await Promise.all([
          db.select().from(uploadedMaterials).where(eq3(uploadedMaterials.lectureId, lecture.id)).limit(1),
          db.select().from(summaryLanguages).where(eq3(summaryLanguages.summaryId, summary.id)).orderBy(asc(summaryLanguages.id))
        ]);
        const langVer = allVersions.find((v) => v.language === targetLanguage) || allVersions[0];
        const summaryRef = langVer?.summaryText || "";
        const { kit, res: aiRes } = await generateQuickRevisionKit({
          lectureText: material?.extractedText || summaryRef,
          summaryText: summaryRef,
          targetLanguage
        });
        await recordUsage(
          req.currentUser.id,
          "quick_revision",
          aiRes.provider,
          aiRes.modelUsed,
          aiRes.promptTokens,
          aiRes.completionTokens
        );
        const tokensUsed = aiRes.promptTokens + aiRes.completionTokens;
        const [saved] = await db.insert(quickRevisions).values({
          summaryId: summary.id,
          language: targetLanguage,
          mcqsJson: JSON.stringify(kit.mcqs),
          flashcardsJson: JSON.stringify(kit.flashcards),
          shortQuestionsJson: JSON.stringify(kit.short_questions),
          modelUsed: aiRes.modelUsed,
          tokensUsed
        }).onConflictDoUpdate({
          target: [quickRevisions.summaryId, quickRevisions.language],
          set: {
            mcqsJson: JSON.stringify(kit.mcqs),
            flashcardsJson: JSON.stringify(kit.flashcards),
            shortQuestionsJson: JSON.stringify(kit.short_questions),
            modelUsed: aiRes.modelUsed,
            tokensUsed
          }
        }).returning();
        res.json({
          language: saved.language,
          mcqs: kit.mcqs,
          flashcards: kit.flashcards,
          short_questions: kit.short_questions,
          model_used: saved.modelUsed,
          tokens_used: saved.tokensUsed,
          created_at: toIso(saved.createdAt)
        });
      } catch (err) {
        next(err);
      }
    }
  );
  app.patch("/api/v1/summaries/:summaryId/save", requireAuth, async (req, res, next) => {
    try {
      const summaryId = Number.parseInt(String(req.params.summaryId), 10);
      const found = await findOwnedSummaryAndLecture(summaryId, req.currentUser.id);
      if (!found) {
        res.status(404).json({
          error: "Summary not found",
          detail: "Cannot save a summary that does not exist."
        });
        return;
      }
      await db.update(summaries).set({ isSavedToLibrary: true }).where(eq3(summaries.id, found.summary.id));
      res.json({ summary_id: found.summary.id, is_saved_to_library: true });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/v1/glossary/search", requireAuth, async (req, res, next) => {
    try {
      const q = String(req.query.q || "").trim().toLowerCase();
      const rows = await db.select({ term: glossaryTerms, lecture: lectures }).from(glossaryTerms).innerJoin(lectures, eq3(glossaryTerms.lectureId, lectures.id)).where(eq3(lectures.userId, req.currentUser.id)).orderBy(desc(glossaryTerms.id));
      const items = rows.filter(({ term }) => {
        if (!q) return true;
        return term.termEn.toLowerCase().includes(q) || term.meaningSi.toLowerCase().includes(q) || term.meaningTa.toLowerCase().includes(q);
      }).slice(0, 50).map(({ term, lecture }) => ({
        id: term.id,
        lecture_id: term.lectureId,
        lecture_title: lecture.title,
        subject: lecture.subject,
        term_en: term.termEn,
        meaning_si: term.meaningSi,
        meaning_ta: term.meaningTa,
        explanation: term.explanation
      }));
      res.json({ items });
    } catch (error) {
      next(error);
    }
  });
  app.post(
    "/api/v1/helper/translate",
    requireAuth,
    rateLimit("ai_helper", 12, 60),
    async (req, res, next) => {
      try {
        const user = req.currentUser;
        const text2 = String(req.body?.sinhala_message || "").trim();
        if (!text2 || text2.length > 2e3) {
          throw new ServiceError(422, "Invalid message", "Please enter a Sinhala message (1\u20132000 chars).");
        }
        const [cached] = await db.select().from(commTranslations).where(
          and2(
            eq3(commTranslations.userId, user.id),
            eq3(commTranslations.sinhalaInput, text2)
          )
        ).orderBy(desc(commTranslations.id)).limit(1);
        if (cached) {
          res.json({
            id: cached.id,
            sinhala_input: cached.sinhalaInput,
            tamil_meaning: cached.tamilMeaning,
            suggested_sinhala_reply: cached.suggestedSinhalaReply,
            reply_tamil_pronunciation: cached.replyTamilPronunciation,
            cached: true
          });
          return;
        }
        const aiRes = await translateSinhalaMessageForStudent(text2);
        await recordUsage(
          user.id,
          "helper_translate",
          aiRes.provider,
          aiRes.modelUsed,
          aiRes.promptTokens,
          aiRes.completionTokens
        );
        const [record] = await db.insert(commTranslations).values({
          userId: user.id,
          sinhalaInput: text2,
          tamilMeaning: String(aiRes.data.tamil_meaning || "").trim(),
          suggestedSinhalaReply: String(aiRes.data.suggested_sinhala_reply || "").trim() || null,
          replyTamilPronunciation: String(aiRes.data.reply_tamil_pronunciation || "").trim() || null
        }).returning();
        res.json({
          id: record.id,
          sinhala_input: record.sinhalaInput,
          tamil_meaning: record.tamilMeaning,
          suggested_sinhala_reply: record.suggestedSinhalaReply,
          reply_tamil_pronunciation: record.replyTamilPronunciation,
          cached: false
        });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get("/api/v1/helper/phrases", requireAuth, async (req, res, next) => {
    try {
      const situation = String(req.query.situation || "Assignment");
      const userId = req.currentUser.id;
      const rows = await db.select().from(commPhrases).where(
        and2(
          eq3(commPhrases.situation, situation),
          or(eq3(commPhrases.isCurated, true), eq3(commPhrases.userId, userId))
        )
      ).orderBy(desc(commPhrases.isCurated), desc(commPhrases.id));
      res.json({
        situation,
        phrases: rows.map((p) => ({
          id: p.id,
          situation: p.situation,
          sinhala_phrase: p.sinhalaPhrase,
          tamil_pronunciation: p.tamilPronunciation,
          tamil_meaning: p.tamilMeaning,
          is_curated: p.isCurated
        }))
      });
    } catch (error) {
      next(error);
    }
  });
  app.post(
    "/api/v1/helper/phrases/generate",
    requireAuth,
    rateLimit("ai_helper", 12, 60),
    async (req, res, next) => {
      try {
        const user = req.currentUser;
        const situation = String(req.body?.situation || "Everyday");
        if (!VALID_SITUATIONS.has(situation)) {
          throw new ServiceError(422, "Invalid situation", "Choose a valid university situation.");
        }
        const aiRes = await generatePhrasesForSituation(situation);
        await recordUsage(
          user.id,
          "helper_phrases",
          aiRes.provider,
          aiRes.modelUsed,
          aiRes.promptTokens,
          aiRes.completionTokens
        );
        const existingRows = await db.select({ sinhalaPhrase: commPhrases.sinhalaPhrase }).from(commPhrases).where(
          and2(
            eq3(commPhrases.situation, situation),
            or(eq3(commPhrases.isCurated, true), eq3(commPhrases.userId, user.id))
          )
        );
        const existingSet = new Set(existingRows.map((p) => p.sinhalaPhrase.trim()));
        const rawPhrases = Array.isArray(aiRes.data.phrases) ? aiRes.data.phrases : [];
        const toInsert = [];
        for (const item of rawPhrases) {
          const si = String(item.sinhala_phrase || "").trim();
          const pron = String(item.tamil_pronunciation || "").trim();
          const ta = String(item.tamil_meaning || "").trim();
          if (!si || !ta || existingSet.has(si)) continue;
          existingSet.add(si);
          toInsert.push({
            situation,
            sinhalaPhrase: si,
            tamilPronunciation: pron,
            tamilMeaning: ta,
            isCurated: false,
            userId: user.id
          });
        }
        const inserted = toInsert.length > 0 ? await db.insert(commPhrases).values(toInsert).returning() : [];
        res.json({
          situation,
          phrases: inserted.map((phrase) => ({
            id: phrase.id,
            situation: phrase.situation,
            sinhala_phrase: phrase.sinhalaPhrase,
            tamil_pronunciation: phrase.tamilPronunciation,
            tamil_meaning: phrase.tamilMeaning,
            is_curated: false
          }))
        });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get("/api/v1/helper/history", requireAuth, async (req, res, next) => {
    try {
      const rows = await db.select().from(commTranslations).where(eq3(commTranslations.userId, req.currentUser.id)).orderBy(desc(commTranslations.id)).limit(20);
      res.json({
        items: rows.map((t) => ({
          id: t.id,
          user_id: t.userId,
          sinhala_input: t.sinhalaInput,
          tamil_meaning: t.tamilMeaning,
          suggested_sinhala_reply: t.suggestedSinhalaReply,
          reply_tamil_pronunciation: t.replyTamilPronunciation,
          created_at: toIso(t.createdAt)
        }))
      });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/v1/dashboard/stats", requireAuth, async (req, res, next) => {
    try {
      const userId = req.currentUser.id;
      const [userLectures, userComms] = await Promise.all([
        db.select({
          id: lectures.id,
          title: lectures.title,
          subject: lectures.subject,
          createdAt: lectures.createdAt
        }).from(lectures).where(eq3(lectures.userId, userId)).orderBy(desc(lectures.createdAt)),
        db.select({
          id: commTranslations.id,
          sinhalaInput: commTranslations.sinhalaInput,
          createdAt: commTranslations.createdAt
        }).from(commTranslations).where(eq3(commTranslations.userId, userId)).orderBy(desc(commTranslations.createdAt)).limit(25)
      ]);
      const lectureIds = userLectures.map((l) => l.id);
      const [userSummaries, userGlossary] = lectureIds.length > 0 ? await Promise.all([
        db.select({
          id: summaries.id,
          lectureId: summaries.lectureId,
          summaryLength: summaries.summaryLength,
          isSavedToLibrary: summaries.isSavedToLibrary,
          createdAt: summaries.createdAt
        }).from(summaries).where(inArray2(summaries.lectureId, lectureIds)),
        db.select({ lectureId: glossaryTerms.lectureId }).from(glossaryTerms).where(inArray2(glossaryTerms.lectureId, lectureIds))
      ]) : [[], []];
      const summaryIds = userSummaries.map((s) => s.id);
      const [userSummaryLangs, userQuickRevisions] = summaryIds.length > 0 ? await Promise.all([
        db.select({
          summaryId: summaryLanguages.summaryId,
          targetLanguage: summaryLanguages.language,
          createdAt: summaryLanguages.createdAt
        }).from(summaryLanguages).where(inArray2(summaryLanguages.summaryId, summaryIds)),
        db.select({
          summaryId: quickRevisions.summaryId,
          targetLanguage: quickRevisions.language,
          createdAt: quickRevisions.createdAt
        }).from(quickRevisions).where(inArray2(quickRevisions.summaryId, summaryIds))
      ]) : [[], []];
      const stats = buildDashboardStats({
        lectures: userLectures,
        summaries: userSummaries,
        summaryLanguages: userSummaryLangs,
        quickRevisions: userQuickRevisions,
        glossaryTerms: userGlossary,
        commTranslations: userComms
      });
      res.json(stats);
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/v1/library", requireAuth, async (req, res, next) => {
    try {
      const q = String(req.query.q || "").trim().toLowerCase();
      const language = String(req.query.language || "").trim();
      const subject = String(req.query.subject || "").trim().toLowerCase();
      const savedOnly = String(req.query.saved_only || "") === "true";
      const userLectures = await db.select().from(lectures).where(eq3(lectures.userId, req.currentUser.id)).orderBy(desc(lectures.createdAt));
      const filteredLectures = userLectures.filter(
        (l) => !subject ? true : l.subject.toLowerCase().includes(subject)
      );
      if (filteredLectures.length === 0) {
        res.json({ items: [], total: 0 });
        return;
      }
      const lectureIds = filteredLectures.map((l) => l.id);
      const [allSummaries, allGlossary] = await Promise.all([
        db.select().from(summaries).where(inArray2(summaries.lectureId, lectureIds)).orderBy(desc(summaries.id)),
        db.select().from(glossaryTerms).where(inArray2(glossaryTerms.lectureId, lectureIds))
      ]);
      const latestSummaryByLecture = /* @__PURE__ */ new Map();
      for (const s of allSummaries) {
        if (!latestSummaryByLecture.has(s.lectureId)) {
          latestSummaryByLecture.set(s.lectureId, s);
        }
      }
      const summaryIds = Array.from(latestSummaryByLecture.values()).map((s) => s.id);
      const allVersions = summaryIds.length > 0 ? await db.select().from(summaryLanguages).where(inArray2(summaryLanguages.summaryId, summaryIds)) : [];
      const versionsBySummary = /* @__PURE__ */ new Map();
      for (const v of allVersions) {
        const list = versionsBySummary.get(v.summaryId) || [];
        list.push(v);
        versionsBySummary.set(v.summaryId, list);
      }
      const glossaryByLecture = /* @__PURE__ */ new Map();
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
        if (language && language !== "All" && !availableLangs.includes(language)) continue;
        const glossary = glossaryByLecture.get(lec.id) || [];
        if (q) {
          const inTitle = lec.title.toLowerCase().includes(q);
          const inSubj = lec.subject.toLowerCase().includes(q);
          const inSum = versions.some((v) => v.summaryText.toLowerCase().includes(q));
          const inGloss = glossary.some(
            (g) => g.termEn.toLowerCase().includes(q) || g.meaningSi.toLowerCase().includes(q) || g.meaningTa.toLowerCase().includes(q)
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
          created_at: toIso(lec.createdAt)
        });
      }
      res.json({ items, total: items.length });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/v1/library/:lectureId", requireAuth, async (req, res, next) => {
    try {
      const lectureId = Number.parseInt(String(req.params.lectureId), 10);
      if (!Number.isInteger(lectureId) || lectureId <= 0) {
        res.status(404).json({
          error: "Lecture not found",
          detail: "The requested lecture does not exist in your revision library."
        });
        return;
      }
      const [lecture] = await db.select().from(lectures).where(and2(eq3(lectures.id, lectureId), eq3(lectures.userId, req.currentUser.id))).limit(1);
      const [latestSummary] = lecture ? await db.select().from(summaries).where(eq3(summaries.lectureId, lecture.id)).orderBy(desc(summaries.id)).limit(1) : [];
      if (!lecture || !latestSummary) {
        res.status(404).json({
          error: "Lecture not found",
          detail: "The requested lecture does not exist in your revision library."
        });
        return;
      }
      res.json(await serializeSummaryDetail(lecture, latestSummary));
    } catch (error) {
      next(error);
    }
  });
  app.delete("/api/v1/library/:lectureId", requireAuth, async (req, res, next) => {
    try {
      const lectureId = Number.parseInt(String(req.params.lectureId), 10);
      if (!Number.isInteger(lectureId) || lectureId <= 0) {
        res.status(404).json({
          error: "Lecture not found",
          detail: "Cannot delete a lecture that does not exist or belongs to another user."
        });
        return;
      }
      const deleted = await db.delete(lectures).where(and2(eq3(lectures.id, lectureId), eq3(lectures.userId, req.currentUser.id))).returning({ id: lectures.id });
      if (deleted.length === 0) {
        res.status(404).json({
          error: "Lecture not found",
          detail: "Cannot delete a lecture that does not exist or belongs to another user."
        });
        return;
      }
      res.json({ deleted: true, lecture_id: lectureId });
    } catch (error) {
      next(error);
    }
  });
  app.post("/api/v1/evaluation/submit", requireAuth, async (req, res, next) => {
    try {
      const user = req.currentUser;
      const body = req.body || {};
      const lectureId = body.lecture_id != null ? Number(body.lecture_id) : null;
      if (lectureId !== null) {
        if (!Number.isInteger(lectureId) || lectureId <= 0) {
          res.status(404).json({
            error: "Lecture not found",
            detail: "Referenced lecture does not exist for your account."
          });
          return;
        }
        const [lec] = await db.select({ id: lectures.id }).from(lectures).where(and2(eq3(lectures.id, lectureId), eq3(lectures.userId, user.id))).limit(1);
        if (!lec) {
          res.status(404).json({
            error: "Lecture not found",
            detail: "Referenced lecture does not exist for your account."
          });
          return;
        }
      }
      const susAnswers = Array.isArray(body.sus_answers) ? body.sus_answers.map(Number) : [];
      if (susAnswers.length !== 10 || susAnswers.some((v) => !Number.isInteger(v) || v < 1 || v > 5)) {
        res.status(422).json({
          error: "Validation error",
          detail: "All 10 SUS answers must be integers between 1 and 5."
        });
        return;
      }
      const ratingKeys = [
        "accuracy_rating",
        "clarity_rating",
        "completeness_rating",
        "usefulness_rating",
        "translation_quality_rating",
        "glossary_correctness_rating",
        "helper_usefulness_rating"
      ];
      for (const k of ratingKeys) {
        const val = Number(body[k]);
        if (!Number.isInteger(val) || val < 1 || val > 5) {
          res.status(422).json({
            error: "Validation error",
            detail: `${k} must be an integer between 1 and 5.`
          });
          return;
        }
      }
      const susScore = calculateSusScore(susAnswers);
      const [record] = await db.insert(evaluationResponses).values({
        userId: user.id,
        lectureId,
        evaluatorType: body.evaluator_type === "bilingual_reviewer" ? "bilingual_reviewer" : "student",
        accuracyRating: Number(body.accuracy_rating),
        clarityRating: Number(body.clarity_rating),
        completenessRating: Number(body.completeness_rating),
        usefulnessRating: Number(body.usefulness_rating),
        translationQualityRating: Number(body.translation_quality_rating),
        glossaryCorrectnessRating: Number(body.glossary_correctness_rating),
        helperUsefulnessRating: Number(body.helper_usefulness_rating),
        susAnswersJson: JSON.stringify(susAnswers),
        susScore,
        baselineComparisonJson: body.baseline_comparison ? JSON.stringify(body.baseline_comparison) : null,
        keyPointCoveragePct: body.key_point_coverage_pct != null ? Number(body.key_point_coverage_pct) : null,
        translationErrorCount: body.translation_error_count != null ? Number(body.translation_error_count) : null,
        comments: body.comments ? String(body.comments).slice(0, 2e3) : null
      }).returning();
      res.status(201).json({
        id: record.id,
        sus_score: record.susScore,
        created_at: toIso(record.createdAt)
      });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/v1/evaluation/summary", requireAuth, async (_req, res, next) => {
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
            total_translation_errors: 0
          }
        });
        return;
      }
      const mean = (vals) => Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
      const baselineBuckets = {
        lecturemind: [],
        google_translate: [],
        plain_ai: []
      };
      for (const r of rows) {
        if (!r.baselineComparisonJson) continue;
        const parsed = safeParseJson(r.baselineComparisonJson, {});
        for (const k of Object.keys(baselineBuckets)) {
          if (typeof parsed[k] === "number") baselineBuckets[k].push(parsed[k]);
        }
      }
      const coverageVals = rows.map((r) => r.keyPointCoveragePct).filter((v) => v !== null);
      const errorVals = rows.map((r) => r.translationErrorCount).filter((v) => v !== null);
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
          helper_usefulness_rating: mean(rows.map((r) => r.helperUsefulnessRating))
        },
        baseline_averages: Object.fromEntries(
          Object.entries(baselineBuckets).filter(([, vals]) => vals.length > 0).map(([k, vals]) => [k, mean(vals)])
        ),
        evaluator_breakdown: {
          student: rows.filter((r) => r.evaluatorType === "student").length,
          bilingual_reviewer: rows.filter((r) => r.evaluatorType === "bilingual_reviewer").length
        },
        reviewer_metrics: {
          coverage_samples: coverageVals.length,
          average_key_point_coverage_pct: coverageVals.length > 0 ? mean(coverageVals) : null,
          error_samples: errorVals.length,
          average_translation_error_count: errorVals.length > 0 ? mean(errorVals) : null,
          total_translation_errors: errorVals.reduce((a, b) => a + b, 0)
        }
      });
    } catch (error) {
      next(error);
    }
  });
  app.get("/api/v1/evaluation/export", requireAuth, async (_req, res, next) => {
    try {
      const rows = await db.select().from(evaluationResponses).orderBy(asc(evaluationResponses.id));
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
          baseline_comparison: r.baselineComparisonJson ? safeParseJson(r.baselineComparisonJson, null) : null,
          key_point_coverage_pct: r.keyPointCoveragePct,
          translation_error_count: r.translationErrorCount,
          comments: r.comments,
          created_at: toIso(r.createdAt)
        }))
      });
    } catch (error) {
      next(error);
    }
  });
  app.use("/api", (err, _req, res, _next) => {
    if (err instanceof ServiceError) {
      res.status(err.statusCode).json({ error: err.title, detail: err.message });
      return;
    }
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        res.status(413).json({
          error: "File too large",
          detail: "The uploaded file exceeds the allowed size limit. Please upload a smaller file or paste the lecture text directly."
        });
        return;
      }
      res.status(400).json({
        error: "Upload error",
        detail: err.message || "Could not process the uploaded file."
      });
      return;
    }
    const errWithType = err;
    if (errWithType?.type === "entity.too.large" || errWithType?.status === 413) {
      res.status(413).json({
        error: "Request too large",
        detail: "The submitted lecture content is too large. Please try a shorter section."
      });
      return;
    }
    console.error("Unhandled API error:", err);
    const pgCode = getPgErrorCode(err);
    if (pgCode) {
      res.status(500).json({
        error: "Database error",
        detail: "Database query failed. Please try again later."
      });
      return;
    }
    const safeMessage = err instanceof Error && err.message.startsWith("Database ") ? err.message : "An unexpected error occurred. Please try again.";
    res.status(500).json({ error: "Internal server error", detail: safeMessage });
  });
  return app;
}
var PORT, VALID_SUMMARY_LANGUAGES, VALID_SITUATIONS, upload;
var init_server = __esm({
  "server.ts"() {
    init_auth();
    init_aiService();
    init_documentExtractor();
    init_lectureLogic();
    init_db();
    init_schema();
    init_users();
    init_auth2();
    PORT = Number.parseInt(process.env.PORT || "3000", 10) || 3e3;
    VALID_SUMMARY_LANGUAGES = /* @__PURE__ */ new Set(["Tamil", "Sinhala", "Simple English"]);
    VALID_SITUATIONS = /* @__PURE__ */ new Set(["Assignment", "Notes", "Doubt", "Thanks", "Lecturer", "Everyday"]);
    upload = multer({
      storage: multer.memoryStorage(),
      limits: { fileSize: 50 * 1024 * 1024 }
    });
    if (false) {
      void startServer();
    }
  }
});

// server/vercelEntry.ts
var cachedApp = null;
async function getApp() {
  if (!cachedApp) {
    const { createApp: createApp2 } = await Promise.resolve().then(() => (init_server(), server_exports));
    cachedApp = createApp2();
  }
  return cachedApp;
}
async function handler(req, res) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (error) {
    console.error("Vercel serverless initialization error:", error);
    const errName = error instanceof Error ? error.name : "InitError";
    const rawMsg = error instanceof Error ? error.message : "Server initialization failed.";
    const safeMsg = rawMsg.replace(/postgres(?:ql)?:\/\/\S+/gi, "[DATABASE_URL]").replace(/AIza[0-9A-Za-z_-]{20,}/g, "[API_KEY]").slice(0, 220);
    if (!res.headersSent) {
      res.status(500).json({
        error: "Server initialization failed",
        detail: `${errName}: ${safeMsg}`
      });
    }
  }
}
export {
  handler as default
};
