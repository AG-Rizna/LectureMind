# LectureMind

**Multilingual Lecture Summarization and Sinhala–Tamil Communication Support System**

---

**SOFTWARE PROJECT REPORT – TICT3153**

- **Prepared by:** A.G.Rizna
- **Registration number:** 2022/ICTS/75
- **Department:** Department of ICT
- **Faculty:** Faculty of Technological Studies
- **University:** University of Vavuniya
- **Live Application:** https://lecture-mind-kappa.vercel.app/
- **GitHub Repository:** https://github.com/AG-Rizna/LectureMind

*(Optional Project Logo / Visual: LectureMind Violet-Indigo → Royal Blue → Emerald-Mint Brand Mark)*

---

## 1. Objectives & Scope

### Project Objectives

- Reduce language barriers in Sri Lankan higher education by transforming English, Sinhala, and Tamil lecture materials into clear, faithful summaries in the student's preferred study language (**Tamil**, **Sinhala**, or **Simple English**).
- Accelerate exam preparation through structured topic-wise bullet summaries, key points, grounded trilingual technical glossaries (EN · SI · TA), and interactive Quick Revision kits (MCQs, flashcards, and short Q&A).
- Support everyday multilingual campus communication through a Sinhala Communication Helper that translates Sinhala messages into Tamil with suggested replies and Tamil-script pronunciation guides.
- Provide a secure, responsive, data-driven university study workspace with personal revision history, printable/downloadable Unicode PDF summaries, and a built-in System Usability Scale (SUS) evaluation module.

### Project Scope

#### Functional Scope

- **Account Management & Security**: University email (`*.ac.lk` / `stu.vau.ac.lk`) registration, login, password recovery, Google Sign-In via Firebase Authentication, and user-scoped protected routes.
- **Multilingual Lecture Processing**: Upload PDF, DOCX, DOC, TXT documents (up to 25 MB), paste raw notes, or upload audio recordings (up to 50 MB) with automatic source language detection, Short (5 points) or Detailed (topic-wise) modes, and browser-side chunking.
- **Study Output, Revision & Export**: Instant non-destructive switching between Tamil, Sinhala, and Simple English summaries, Markdown formatting normalization, grounded trilingual glossaries, Quick Revision kits, Copy Summary, clean Print Summary layout, and high-DPI Indic Unicode PDF download.
- **Library, Helper & Evaluation**: Searchable Revision Library with language filters and saved toggle, Sinhala Communication Helper with curated campus phrasebook, live PostgreSQL Dashboard analytics, and a formal Evaluation Study (Likert ratings, 3-way blinded comparison, SUS calculator, CSV/JSON export).

#### Non-Functional Scope

- **Security & Privacy**: Server-side-only API key isolation (`GEMINI_API_KEY`, `DATABASE_URL`), native Node.js RS256 JWKS token verification, strict per-user data scoping, per-endpoint rate limiting, safe JSX rendering, and CSV escaping.
- **Performance & Reliability**: Minimal-thinking Gemini generation, parallel multi-chunk extraction (`gemini-3.5-flash-lite` + `gemini-helium`), automatic model fallback on rate limits, client-side PDF/DOCX/audio processing to avoid serverless payload caps, and zero-error graceful fallbacks.
- **Usability & Accessibility**: Responsive left-sidebar workspace adapting smoothly from desktop (`1440px`) to mobile (`390px`), `Noto Sans Tamil` and `Noto Sans Sinhala` Unicode fonts with generous line-height, ARIA labels/roles, keyboard focus rings, and `prefers-reduced-motion` support.
- **Maintainability & Compatibility**: Modular TypeScript architecture with decoupled pure business logic (`server/lectureLogic.ts`, `src/utils/summaryFormat.ts`), automated `node:test` unit tests (17 passing), and cross-browser print/PDF compatibility.

---

## 2. Technology Stack

| Layer | Technology Used | Role / Purpose |
|---|---|---|
| **Front-end** | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router, Lucide Icons, Axios | Responsive single-page application (SPA), accessible UI components, routing, state management, and REST API communication |
| **Back-end** | Node.js 22, Express 4, Multer, `esbuild` (`server/vercelApp.mjs`) | REST API server, input validation, rate limiting, RS256 JWKS auth verification, AI orchestration, and serverless bundling |
| **Database** | PostgreSQL with Drizzle ORM & `pg` driver (11 relational tables) | Persistent user-scoped storage for accounts, lectures, summaries, multilingual versions, glossaries, revision kits, helper translations, and evaluation responses |
| **Hosting** | Vercel (Static SPA + Serverless API) | Production deployment with automated GitHub integration, HTTPS delivery, and serverless API execution |
| **Other** | Google Gemini API (`@google/genai`), Firebase Authentication, `unpdf`, `jszip`, Web Audio API, `jsPDF` + HTML5 Canvas 2D, `node:test` (`tsx`) | Summarization/translation/transcription AI, Email & Google Sign-In, client-side PDF/DOCX extraction and 12 kHz WAV audio splitting, crisp Indic Unicode PDF export, and automated unit testing |

### System Architecture Overview

```text
Browser Client (React 19 + Vite + Tailwind CSS v4)
  ├─ Client PDF/DOCX/TXT Extractor (unpdf / jszip)
  ├─ Client Audio Resampler & WAV Splitter (Web Audio API)
  ├─ Canvas 2D + jsPDF Indic Unicode Exporter
  └─ Firebase Auth Client SDK (Email/Password + Google Sign-In)
                        │
                        ▼  HTTPS / Bearer Token (REST JSON)
Express / Vercel Serverless Backend (server/aiService.ts, server/lectureLogic.ts)
  ├─ RS256 JWKS Verification & Per-User Scoping
  ├─ Rate Limiting, Upload Validation & Markdown Normalizer
  ├─ Parallel Multi-Chunk Extraction + Script Verification
  └───────────────┬───────────────────────────────┬───────────────────
                  ▼                               ▼
     PostgreSQL (Drizzle ORM)         Google Gemini API (Server-Side)
     11 Normalized Relational Tables  Summarization, Translation, Audio
```

---

## 3. Features & Functionalities

| Feature | Description |
|---|---|
| **1. University Authentication & Recovery** | Split-panel responsive Login, Registration, and Forgot Password pages with `*.ac.lk` / `stu.vau.ac.lk` email validation, password visibility toggle, autofill-safe form reading, and Google Sign-In via Firebase Authentication. |
| **2. Student Dashboard & Quick Upload** | Displays real-time PostgreSQL KPIs (Uploaded Lectures, AI Summaries, Glossary Terms, Quick Revision Kits), language coverage bars, subject distribution, recent activity feed, persistent Preferred AI Language selector, and drag-and-drop Quick Upload handoff. |
| **3. Multilingual AI Lecture Summarization** | Accepts PDF, DOCX, DOC, TXT notes (up to 25 MB), pasted text, or audio recordings (up to 50 MB). Performs browser-side extraction and chunked audio transcription, detects source language automatically, and produces faithful Short (5-point) or Detailed (topic-wise) summaries in **Tamil**, **Sinhala**, or **Simple English**. |
| **4. Formatted Output, Print & PDF Export** | Automatic Markdown normalizer turns even flattened audio transcripts into clean underlined headings and bullet points. Supports one-click **Copy**, clean A4 **Print Summary** (hiding navigation and buttons), and **Download PDF** rendered via Canvas 2D + `jsPDF` so Tamil and Sinhala Unicode scripts display perfectly. |
| **5. Grounded Trilingual Technical Glossary** | Extracts 5–8 key domain terms directly grounded in the uploaded lecture text, providing English term, Sinhala Unicode meaning, Tamil Unicode meaning, and a concise academic explanation to eliminate hallucinated definitions. |
| **6. Interactive Quick Revision Kit** | Generates exam-ready multiple-choice questions (with live scoring and explanations), interactive flip flashcards, and expandable short-answer questions in the student's active summary language. |
| **7. Revision Library & Sinhala Helper** | Searchable Revision Library with debounced text search, language filters, saved-only toggle, and delete confirmation. The Sinhala Communication Helper translates Sinhala campus messages into Tamil with polite Sinhala replies, Tamil-script pronunciation guides, and a categorized phrasebook. |
| **8. Academic Evaluation & SUS Study** | Built-in evaluation workflow featuring 7-criterion Likert ratings, blinded 3-way baseline comparison (LectureMind vs. Google Translate vs. plain AI), live 10-item System Usability Scale (SUS) score calculator, reviewer error/coverage fields, and CSV/JSON dataset exports. |

---

## 4. UI/UX Screenshots

1. **Login / Sign-in Screen**
   - *[Insert Screenshot: Login Page — Desktop]*
   - *Figure 1: LectureMind split-panel login screen featuring the Violet-Indigo to Emerald-Mint gradient theme, 3D multilingual study illustration with floating “Tamil, Sinhala, English” badge, email/password form, and Google Sign-In.*

2. **Registration Screen**
   - *[Insert Screenshot: Registration Page — Desktop]*
   - *Figure 2: Student registration screen validating university email (`*.ac.lk` / `stu.vau.ac.lk`), registration number, full name, and dedicated password with instant inline feedback.*

3. **Main Dashboard**
   - *[Insert Screenshot: Student Dashboard — Desktop]*
   - *Figure 3: Authenticated student dashboard displaying real-time PostgreSQL study KPIs, Preferred AI Language selector, drag-and-drop Quick Upload card, and Learning Progress Overview.*

4. **Main Feature / Process Screen**
   - *[Insert Screenshot: Summary Detail Page (Tamil) — Desktop]*
   - *Figure 4: Structured Tamil lecture summary displaying cleanly formatted underlined section headings, crisp bullet points, Key Points, language switcher, and Download PDF / Print Summary / Copy action bar.*

---

## 5. Challenges & Resolutions

| Challenges | Resolutions |
|---|---|
| **1. Serverless upload size limits for large PDFs and audio files** | Implemented browser-side PDF/DOCX/TXT text extraction (`unpdf`, `jszip`) and Web Audio API downmixing/resampling into 12 kHz mono 16-bit PCM WAV chunks (~2.64 MB each) so large files stay safely within serverless payload limits. |
| **2. Flattened single-line AI summaries from continuous audio transcripts** | Built a shared zero-dependency Markdown normalizer (`src/utils/summaryFormat.ts`) and strengthened AI prompts to enforce real newlines (`\n`), automatically splitting inline `##` headings, `-` bullets, and numbered points on screen, in print, and in PDF exports while preserving hyphenated words and `C#`/math expressions. |
| **3. Broken Tamil & Sinhala Unicode rendering in standard PDF libraries** | Replaced plain built-in PDF text rendering with a high-DPI (2×) HTML5 Canvas 2D pipeline wrapped into `jsPDF`, waiting for `Noto Sans Tamil` and `Noto Sans Sinhala` fonts to load so complex Indic ligatures and inline code pills render accurately. |
| **4. Language drift & slow latency across 3-language summaries** | Added Unicode script-ratio verification (`matchesTargetLanguageScript` / `matchesSummaryVersionScript`) with automatic fallback retry on mismatch, set `thinking_level: 'minimal'`, and routed parallel multi-chunk extraction through `gemini-3.5-flash-lite` while keeping `gemini-helium` for faithful final Tamil, Sinhala, and Simple English generation. |
| **5. Login validation errors from misleading placeholders & browser autofill** | Replaced dot password placeholders (`••••••••`) with clear text (`Enter your password`), read live values via `FormData` on submit so silent browser autofill is captured accurately, and added field-specific error messages with automatic focus. |
| **6. Gemini API rate limits & free-tier quota interruptions** | Configured automatic model fallback between primary and fallback Gemini models for both text summarization and audio transcription (`gemini-3.5-transcribe` → `gemini-3.5-flash-lite`), exponential backoff on transient errors, and clear partial-progress/retry messages. |

---

## 6. Conclusion

**LectureMind** successfully addresses the academic comprehension and campus communication barriers faced by Tamil-speaking and Sinhala-speaking university students in English-medium programs. By combining browser-side document and audio preprocessing, faithful multilingual AI summarization in Tamil, Sinhala, and Simple English, grounded trilingual glossaries, interactive exam revision kits, printable/downloadable Indic Unicode PDF handouts, and a formal SUS evaluation framework inside a polished, secure full-stack architecture, the system delivers a practical and scalable study companion ready for academic deployment and final evaluation.

---

## 7. Future Enhancements

- **Spaced-Repetition Flashcard Scheduling**: Store review intervals, confidence ratings, and mastery progress per flashcard in PostgreSQL to schedule optimal exam revision reminders.
- **Smart Exam Revision Timetable**: Automatically generate personalized weekly study schedules based on subject lecture counts, exam dates, and weak quiz topics.
- **Student Performance & Quiz Analytics**: Track MCQ accuracy trends across lectures and languages to visually highlight topics needing extra review.
- **Voice-Based Multilingual Study Assistant**: Add spoken audio playback (text-to-speech) for Tamil and Sinhala summaries and interactive voice Q&A for hands-free revision.
- **Expanded Language Support & Cross-Device Phrasebook Sync**: Extend the centralized language registry to additional languages and migrate saved custom Communication Helper phrases from browser `localStorage` to PostgreSQL.
