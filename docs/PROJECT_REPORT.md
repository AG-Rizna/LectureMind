# LectureMind — AI-Powered Multilingual Lecture Revision System
## Final Project Report Documentation

---

## 1. Project Overview

**LectureMind** is a full-stack, university-level web application designed to help undergraduate students — particularly Tamil-speaking and Sinhala-speaking students studying in English-medium programs — understand, summarize, revise, and communicate around academic lectures.

Students can upload lecture documents (PDF, DOCX, legacy DOC, plain TXT), paste raw notes, or upload audio recordings. LectureMind extracts readable text (using browser-side document parsing and chunked audio transcription for large files), detects the source language automatically, and generates structured study summaries, topic-wise explanations, grounded trilingual technical glossaries (English, Sinhala, Tamil), and interactive Quick Revision kits (MCQs, flashcards, and short Q&A) in **Tamil**, **Sinhala**, or **Simple English**.

---

## 2. Main Objectives

1. **Reduce language barriers in higher education** by translating and simplifying English, Sinhala, or Tamil lecture content into the student's preferred study language while preserving accurate technical terminology.
2. **Accelerate exam revision** through concise short summaries, topic-wise detailed breakdowns, key concepts, grounded glossaries, multiple-choice quizzes, flashcards, and short-answer questions derived strictly from uploaded lecture materials.
3. **Support multilingual campus communication** via the Sinhala Communication Helper, enabling Tamil-speaking students to interpret Sinhala classmate/lecturer messages and respond naturally with Tamil-script pronunciation guides.
4. **Provide a reliable, responsive, data-driven study workspace** where students can manage uploaded lectures, track real study coverage across languages and subjects, and access saved materials on desktop, tablet, or mobile.
5. **Enable formal academic evaluation** through an integrated Student Evaluation & Baseline Study module supporting Likert quality ratings, blinded baseline comparisons, System Usability Scale (SUS) scoring, and CSV/JSON dataset exports.

---

## 3. System Features

### 3.1 Authentication & Security
- Two-panel responsive Login, Registration, and Forgot Password pages.
- University email validation (`*.ac.lk` / `stu.vau.ac.lk`) and registration number tracking.
- Password visibility toggle, inline validation, and clear success/error feedback.
- Firebase Authentication support including Google Sign-In alongside traditional email/password authentication.
- Protected routes ensuring all study materials, summaries, and dashboard analytics are strictly scoped to the authenticated user.

### 3.2 Student Dashboard
- Personalized welcome header with persistent **Preferred AI Language** selector (`Tamil`, `Sinhala`, `Simple English`), synced across sessions and automatically applied to new summaries.
- Real-time KPI summary row backed by live PostgreSQL queries (`GET /api/v1/dashboard/stats`):
  - Uploaded Lectures
  - AI Summaries (with saved count)
  - Glossary Terms (grounded EN · SI · TA)
  - Quick Revision Kits (with helper translation count)
- **Quick Upload** dropzone allowing drag-and-drop or file selection directly from the dashboard, seamlessly handing the file off to the AI processing studio.
- **Learning Progress Overview** displaying real distributions for Summary Language Coverage, Summary Depth (Short vs. Detailed), and Top Subjects.
- **Recently Accessed Study Materials** and **Recent Learning Activity** feeds generated chronologically from actual user database records.

### 3.3 AI Lecture Processing
- Supports **PDF, DOCX, DOC, TXT** (up to 25 MB) and **audio recordings** (`MP3, WAV, M4A, OGG, OPUS, AAC, FLAC, WebM`, etc., up to 50 MB).
- **Browser-side document extraction** for PDF/DOCX/TXT (`src/utils/clientDocumentExtractor.ts`) so large lecture files never hit serverless request payload limits.
- **Browser-side audio chunking** (`src/utils/clientAudioSplitter.ts`) downmixing and resampling recordings to 12 kHz mono 16-bit PCM WAV chunks (~110 seconds, ~2.64 MB per request) to stay safely within serverless limits and transcribe long lectures reliably.
- Automatic text cleaning (removes repeated headers/footers and standalone page numbers), low-text density warnings for scanned PDFs, and automatic source language detection.
- Choice of **Short (5 key points)** or **Detailed (Topic-wise)** summaries with optional grounded trilingual technical glossary.

### 3.4 Multilingual Learning & Revision Experience
- Full Unicode font support via **Noto Sans Tamil** and **Noto Sans Sinhala** with generous line-height (`1.7`–`1.75`) for comfortable reading of Tamil and Sinhala scripts.
- Target-script verification (`matchesTargetLanguageScript`) ensuring generated or cached summaries genuinely match the requested Tamil, Sinhala, or Simple English script.
- Instant non-destructive language switching inside any saved summary.
- **Quick Revision Kit** with interactive multiple-choice quiz scoring/explanations, flip flashcards, and expandable short-answer questions grounded in the uploaded lecture.
- **Revision Library** with debounced search, segmented language filters, `Saved only` toggle, and inline delete confirmation.

### 3.5 Sinhala Communication Helper
- Translates Sinhala messages into Tamil with suggested Sinhala replies and Tamil-script pronunciation guides (`SAY` / `MEANS`).
- Categorized campus situation phrases (`Assignment`, `Notes`, `Doubt`, `Thanks`, `Lecturer`, `Everyday`), a searchable **More University Phrases** slide-over drawer, and private browser-stored **Custom / Saved** phrases.

### 3.6 Academic Evaluation & Baseline Study
- 7-criterion summary & translation quality rating form (1–5 Likert scale).
- Blinded 3-way baseline comparison (LectureMind vs. Direct Google Translate vs. Plain Single-Prompt AI) with reveal toggle.
- Integrated 10-item **System Usability Scale (SUS)** calculator with live score preview and grade classification.
- Optional bilingual reviewer metrics (key-point coverage % and translation error count).
- One-click CSV and JSON dataset export for academic reporting.

---

## 4. UI/UX Improvements

The visual upgrade preserves LectureMind's identity while transitioning from heavy cyan gradients/glassmorphism to a crisp, accessible, university-grade light design system:

| Design Token | Hex | Role |
|---|---|---|
| Primary Deep Teal | `#087F8C` | Primary actions, active navigation, progress indicators, brand mark |
| Secondary Aqua | `#45C6C8` | Interactive hover accents, secondary progress bars |
| Accent Soft Cyan | `#B8ECEB` | Subtle borders, focus rings, highlight washes |
| Canvas Background | `#F2FAFA` | Very light aqua workspace background |
| Card Surface | `#FFFFFF` | Flat crisp cards with soft teal-tinted shadows |
| Main Text | `#172B3A` | High-contrast dark navy body and headings |
| Secondary Text | `#64748B` | Captions, metadata, timestamps, labels |

Key UX refinements:
- **Left Sidebar Navigation Architecture**: Fixed `248px` sidebar on desktop with slim sticky top bar (`New summary` primary CTA + profile menu), converting cleanly to a slide-over drawer on tablets and mobile phones with backdrop scrim, Escape key support, and route-change auto-close.
- **Typography & Script Legibility**: `Plus Jakarta Sans` (headings), `DM Sans` (body), `JetBrains Mono` (code/token estimates), `Noto Sans Tamil`, and `Noto Sans Sinhala`, with `tabular-nums` on all numeric metrics and `text-wrap: balance` on display titles.
- **Reduced Visual Noise**: Replaced cluttered static pill badges with clean inline metadata separated by `·` bullets, unified interactive language/category selectors into crisp segmented controls, and adopted single-elevation white cards.
- **Accessibility & Responsiveness**: Verified touch targets (`>= 40–44px`), visible keyboard focus rings, ARIA labels/roles (`tablist`, `aria-pressed`, `aria-live`), `prefers-reduced-motion` support, and responsive layouts across desktop (`1440px`), laptop, tablet, and mobile (`390px`).

---

## 5. System Architecture

```text
+-------------------------------------------------------------------+
|                        Browser Client (React 19)                  |
|  - Vite SPA + Tailwind CSS v4 + React Router                      |
|  - Client PDF/DOCX/TXT Extractor (unpdf / jszip)                  |
|  - Client Audio Resampler & WAV Splitter (Web Audio API)          |
|  - Shared Constants & Hooks (languages, preferred language)       |
|  - Firebase Client SDK (Email/Password + Google Sign-In)          |
+----------------------------------+--------------------------------+
                                   | HTTPS / Bearer Token (REST JSON)
                                   v
+-------------------------------------------------------------------+
|                 Express Backend / Vercel Serverless               |
|  - Native Node RS256 JWKS Token Verification                      |
|  - Rate Limiting & Input Validation                               |
|  - Pure Domain Logic (server/lectureLogic.ts)                     |
|  - AI Orchestration (server/aiService.ts)                         |
|  - Document & Audio Extraction Fallbacks                          |
+----------------+---------------------------------+----------------+
                 |                                 |
                 v                                 v
+--------------------------------+  +-------------------------------+
|     PostgreSQL (Drizzle ORM)   |  |        Gemini API (Server)    |
|  - Local: Cloud SQL Postgres   |  |  - Summarization & Glossary   |
|  - Prod: Supabase Postgres     |  |  - Translation & Script Check |
|  - 11 relational tables        |  |  - Audio Transcription        |
|  - Strictly user-scoped reads  |  |  - Quick Revision Kits        |
+--------------------------------+  +-------------------------------+
```

### Scalability & Modularity for Future Enhancements
- Centralized language registry (`src/constants/languages.ts`) makes adding additional languages (e.g., Hindi, Arabic, French) a single configuration change across selectors and progress breakdowns.
- Pure, framework-independent business logic (`server/lectureLogic.ts`) isolates dashboard aggregation, chunking, script verification, SUS scoring, and density checks for easy unit testing and future microservice extraction.
- Normalized relational schema separates `lectures`, `summaries`, `summary_languages`, `quick_revisions`, `glossary_terms`, `comm_translations`, and `evaluation_responses`, allowing future spaced-repetition, analytics, or recommendation tables to attach cleanly by foreign key.

---

## 6. Technologies Used

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router, Lucide Icons, Axios
- **Client Media & Parsing**: `unpdf`, `jszip`, Web Audio API (12 kHz mono PCM WAV encoder/splitter)
- **Backend**: Node.js, Express 4, Multer, Drizzle ORM, `pg` (PostgreSQL driver)
- **Authentication**: Firebase Authentication (Email/Password + Google Sign-In) with native `node:crypto` RS256 JWKS verification on the backend
- **Database**: PostgreSQL (Cloud SQL locally; Supabase PostgreSQL in production)
- **AI Services**: Google Gemini API via `@google/genai` SDK (server-side only)
- **Testing & Build**: `node:test` via `tsx`, ESLint, Vite production build, esbuild serverless bundle (`server/vercelApp.mjs`)
- **Deployment**: Vercel (serverless API + static SPA bundle)

---

## 7. AI Integration

- **Server-Side Isolation**: All Gemini API calls run exclusively on the backend (`server/aiService.ts`). API keys are never exposed to the browser bundle.
- **Structured Output Pipeline**: Summarization and trilingual technical glossary generation are requested in structured JSON with `thinking_level: 'minimal'` for fast latency within serverless timeouts.
- **Model Fallback & Quota Resilience**:
  - Text summarization automatically falls back between models on rate limit or transient errors.
  - Audio transcription falls back from `gemini-3.5-transcribe` (`v1beta`) to `gemini-3.5-flash-lite` (`v1`), separating transient `rate_limit` errors (pacing + automatic retry) from true daily `quota` limits (clean partial-progress reporting).
- **Script Verification & Cache Integrity**: Generated and cached Tamil/Sinhala summaries are validated via Unicode script-ratio checks (`matchesTargetLanguageScript`) to prevent returning wrong-language output.
- **Grounding & Academic Integrity**: Glossary terms are filtered against extracted source lecture text to minimize hallucinated definitions, and a subtle disclaimer banner reminds students to cross-check AI summaries against official lecture materials.

---

## 8. Security Considerations

- **Protected Credentials**: Secrets (`GEMINI_API_KEY`, `DATABASE_URL`, etc.) live strictly in server-side environment variables and are excluded from version control and client bundles.
- **Authentication & Authorization**: Every private API route verifies the caller's Firebase ID token / session token via RS256 JWKS signature checking (`requireAuth`). All database reads, updates, deletes, and dashboard statistics are strictly scoped to `req.currentUser.id`.
- **Upload Validation**: Enforces file-extension allowlists, file-size limits (25 MB documents, 50 MB audio split client-side to < 3.5 MB chunks), and character caps (150,000 characters per summary request).
- **Rate Limiting**: Per-endpoint throttling protects authentication, AI generation, and audio transcription endpoints against abuse.
- **Safe Rendering**: All AI outputs and user text render through React's safe JSX bindings (custom inline Markdown tokenizer for `**bold**` and `` `code` `` without `dangerouslySetInnerHTML`).
- **CSV Export Escaping**: Neutralizes quotes and delimiters when exporting evaluation datasets.

---

## 9. Testing

### Automated Unit Testing (`node:test`)
Run via `npx --yes tsx --test server/lectureLogic.test.ts` covering:
- University email validation (`*.ac.lk` / `stu.vau.ac.lk`)
- Automatic source language detection (English, Sinhala, Tamil)
- Text chunking and boundary preservation
- PDF page cleaning, repeated header/footer removal, and section assembly
- Low-text density detection for scanned slides
- System Usability Scale (SUS) calculation accuracy
- Grounded glossary extraction and stopword filtering
- Quick revision sanitization (MCQs, flashcards, short Q&A)
- Structured JSON offline/demo generator outputs
- Target-language Unicode script verification
- Stereo-to-12 kHz mono WAV audio resampling and chunk sizing (`< 2.7 MB`)
- Real dashboard stats aggregation (empty state, deduplicated language counts, length split, sorted top subjects, chronological activity ordering)

### Build, Lint & Serverless Bundle Verification
- `npm run build` (`compile_applet`) verifies TypeScript compilation and Vite bundling.
- `npm run lint` (`lint_applet`) checks syntax, undefined references, and hook/lint rules.
- Serverless bundle check ensures `server/vercelApp.mjs` imports zero forbidden runtime packages (`firebase-admin`, `jwks-rsa`, `jose`, `vite`).

### Browser & Responsive Verification
Verified in headless Chromium across desktop (`1440×900`) and mobile (`390×844`) viewports:
- Login, Registration, and Forgot Password split layouts and form validation.
- Dashboard real KPI cards, Quick Upload handoff to New Summary, and Preferred AI Language sync across reloads.
- Sidebar navigation (desktop) and slide-over mobile drawer (open, navigate, close).
- Revision Library filtering and search, New Summary studio, Communication Helper tabs and drawer, Evaluation form and live SUS preview.
- Absence of console errors, unexpected network failures, or horizontal overflow on mobile.

---

## 10. Limitations

1. **API Quota & Latency**: Free-tier Gemini API keys impose daily request caps (especially on large multi-chunk audio recordings and long multi-chapter PDFs).
2. **Scanned Image-Only PDFs**: While text-based PDFs and DOCX files extract cleanly in the browser, purely scanned or handwritten slide images may yield low text density unless OCR/manual paste is used.
3. **Legacy `.doc` Format**: Older binary `.doc` files over 3.5 MB cannot be uploaded through serverless endpoints and should be converted to `.docx` or `.pdf`.
4. **Offline Custom Phrases Scope**: Custom/bookmarked phrases in the Sinhala Communication Helper are currently stored in browser `localStorage` per user account rather than synced across devices.
5. **AI Translation Nuance**: Colloquial Tamil/Sinhala nuances and highly specialized domain idioms can occasionally require review against official course notes.

---

## 11. Future Enhancements

The current modular architecture cleanly supports future development without altering existing workflows:

- **AI-Generated Flashcards with Spaced Repetition**: Track review intervals and mastery status per flashcard in PostgreSQL.
- **Smart Revision Timetable**: Generate exam-week study schedules weighted by subject lecture count and exam dates.
- **Student Performance Analytics**: Aggregate quiz scores over time to highlight weak topics and revision consistency.
- **Personalized Learning Recommendations**: Suggest which lectures or glossary terms to revisit based on missed MCQs and recent activity.
- **Voice-Based Learning Assistant**: Interactive spoken Q&A and audio playback for Tamil and Sinhala explanations.
- **Additional Language Support**: Extend `SUPPORTED_LANGUAGES` to support more regional and international academic languages.
- **Cross-Device Synced Custom Phrasebook**: Migrate helper bookmarks from `localStorage` to a PostgreSQL table.
