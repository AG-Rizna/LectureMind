import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  fullName: text('full_name').notNull(),
  registrationNo: text('registration_no').unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('student'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const lectures = pgTable('lectures', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  subject: text('subject').notNull(),
  sourceLanguage: text('source_language').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const uploadedMaterials = pgTable('uploaded_materials', {
  id: serial('id').primaryKey(),
  lectureId: integer('lecture_id')
    .references(() => lectures.id, { onDelete: 'cascade' })
    .notNull(),
  inputType: text('input_type').notNull(),
  originalFilename: text('original_filename'),
  fileSizeBytes: integer('file_size_bytes'),
  pageCount: integer('page_count'),
  extractedText: text('extracted_text').notNull(),
  contentHash: text('content_hash').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const summaries = pgTable('summaries', {
  id: serial('id').primaryKey(),
  lectureId: integer('lecture_id')
    .references(() => lectures.id, { onDelete: 'cascade' })
    .notNull(),
  summaryLength: text('summary_length').notNull(),
  includeGlossary: boolean('include_glossary').notNull().default(true),
  chunkCount: integer('chunk_count').notNull().default(1),
  estimatedCostUsd: doublePrecision('estimated_cost_usd').notNull().default(0),
  isSavedToLibrary: boolean('is_saved_to_library').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const summaryLanguages = pgTable(
  'summary_languages',
  {
    id: serial('id').primaryKey(),
    summaryId: integer('summary_id')
      .references(() => summaries.id, { onDelete: 'cascade' })
      .notNull(),
    language: text('language').notNull(),
    summaryText: text('summary_text').notNull(),
    keyPointsJson: text('key_points_json').notNull(),
    modelUsed: text('model_used').notNull(),
    tokensUsed: integer('tokens_used').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('summary_languages_summary_lang_idx').on(table.summaryId, table.language)],
);

export const quickRevisions = pgTable(
  'quick_revisions',
  {
    id: serial('id').primaryKey(),
    summaryId: integer('summary_id')
      .references(() => summaries.id, { onDelete: 'cascade' })
      .notNull(),
    language: text('language').notNull(),
    mcqsJson: text('mcqs_json').notNull(),
    flashcardsJson: text('flashcards_json').notNull(),
    shortQuestionsJson: text('short_questions_json').notNull(),
    modelUsed: text('model_used').notNull(),
    tokensUsed: integer('tokens_used').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('quick_revisions_summary_lang_idx').on(table.summaryId, table.language)],
);

export const glossaryTerms = pgTable('glossary_terms', {
  id: serial('id').primaryKey(),
  lectureId: integer('lecture_id')
    .references(() => lectures.id, { onDelete: 'cascade' })
    .notNull(),
  termEn: text('term_en').notNull(),
  meaningSi: text('meaning_si').notNull(),
  meaningTa: text('meaning_ta').notNull(),
  explanation: text('explanation'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const commTranslations = pgTable('comm_translations', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  sinhalaInput: text('sinhala_input').notNull(),
  tamilMeaning: text('tamil_meaning').notNull(),
  suggestedSinhalaReply: text('suggested_sinhala_reply'),
  replyTamilPronunciation: text('reply_tamil_pronunciation'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const commPhrases = pgTable('comm_phrases', {
  id: serial('id').primaryKey(),
  situation: text('situation').notNull(),
  sinhalaPhrase: text('sinhala_phrase').notNull(),
  tamilPronunciation: text('tamil_pronunciation').notNull(),
  tamilMeaning: text('tamil_meaning').notNull(),
  isCurated: boolean('is_curated').notNull().default(false),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const evaluationResponses = pgTable('evaluation_responses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  lectureId: integer('lecture_id').references(() => lectures.id, { onDelete: 'set null' }),
  evaluatorType: text('evaluator_type').notNull().default('student'),
  accuracyRating: integer('accuracy_rating').notNull(),
  clarityRating: integer('clarity_rating').notNull(),
  completenessRating: integer('completeness_rating').notNull(),
  usefulnessRating: integer('usefulness_rating').notNull(),
  translationQualityRating: integer('translation_quality_rating').notNull(),
  glossaryCorrectnessRating: integer('glossary_correctness_rating').notNull(),
  helperUsefulnessRating: integer('helper_usefulness_rating').notNull(),
  susAnswersJson: text('sus_answers_json').notNull(),
  susScore: doublePrecision('sus_score').notNull(),
  baselineComparisonJson: text('baseline_comparison_json'),
  keyPointCoveragePct: doublePrecision('key_point_coverage_pct'),
  translationErrorCount: integer('translation_error_count'),
  comments: text('comments'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const apiUsageLogs = pgTable('api_usage_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  operation: text('operation').notNull(),
  provider: text('provider').notNull(),
  model: text('model').notNull(),
  promptTokens: integer('prompt_tokens').notNull().default(0),
  completionTokens: integer('completion_tokens').notNull().default(0),
  estimatedCostUsd: doublePrecision('estimated_cost_usd').notNull().default(0),
  usageDate: text('usage_date').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  lectures: many(lectures),
  commTranslations: many(commTranslations),
  commPhrases: many(commPhrases),
  evaluationResponses: many(evaluationResponses),
  apiUsageLogs: many(apiUsageLogs),
}));

export const lecturesRelations = relations(lectures, ({ one, many }) => ({
  user: one(users, { fields: [lectures.userId], references: [users.id] }),
  uploadedMaterials: many(uploadedMaterials),
  summaries: many(summaries),
  glossaryTerms: many(glossaryTerms),
}));

export const summariesRelations = relations(summaries, ({ one, many }) => ({
  lecture: one(lectures, { fields: [summaries.lectureId], references: [lectures.id] }),
  versions: many(summaryLanguages),
  quickRevisions: many(quickRevisions),
}));
