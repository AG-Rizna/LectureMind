# LectureMind

**Multilingual Lecture Summarization and Sinhala–Tamil Communication Support System**

LectureMind helps university undergraduates—especially Tamil- and Sinhala-speaking students studying in English-medium programs—turn lecture materials into clear, structured summaries, grounded trilingual glossaries, and exam-ready revision kits.

- **Course:** TICT3153 – Software Project
- **Author:** A.G.Rizna (`2022/ICTS/75`)
- **Affiliation:** Department of ICT, Faculty of Technological Studies, University of Vavuniya
- **Live Demo:** https://lecture-mind-kappa.vercel.app/
- **GitHub Repository:** https://github.com/AG-Rizna/LectureMind

---

## Features

- **University Authentication & Accounts** — Split-panel Login, Registration, and Password Recovery validating university email domains (`*.ac.lk` / `@stu.vau.ac.lk`), registration numbers, and optional Google Sign-In via Firebase Authentication.
- **Multilingual Lecture Processing** — Upload PDF, DOCX, DOC, or TXT files (up to 25 MB), paste raw notes, or upload audio recordings (up to 50 MB). Extraction and audio chunking happen in the browser to work smoothly inside serverless limits.
- **Faithful 3-Language Summaries** — Auto-detects source language and generates Short (5-point) or Detailed (topic-wise) summaries in **Tamil**, **Sinhala**, and **Simple English**, with Unicode script verification and automatic Markdown formatting normalization.
- **Copy, Print & Indic Unicode PDF Export** — One-click Copy Summary, clean A4 Print Summary (`@media print` layout hiding navigation and buttons), and high-DPI Download PDF preserving Tamil and Sinhala ligatures via HTML5 Canvas 2D + `jsPDF`.
- **Grounded Trilingual Technical Glossary** — Extracts 5–8 domain terms from each lecture with English, Sinhala, and Tamil meanings plus concise academic explanations.
- **Interactive Quick Revision Kits** — Generates MCQs (with answer checking and explanations), flip flashcards, and short-answer Q&A in the student's active study language.
- **Revision Library & Student Dashboard** — Live PostgreSQL-backed KPIs, preferred AI language selector, Quick Upload dropzone, searchable Revision Library with language filters, saved-only toggle, and delete confirmation.
- **Sinhala Communication Helper** — Translates Sinhala campus messages into Tamil with polite Sinhala replies, Tamil-script pronunciation guides, and a categorized phrasebook.
- **Academic Evaluation & SUS Study** — Built-in 7-criterion Likert rating form, blinded 3-way comparison, live 10-item System Usability Scale (SUS) score calculator, and CSV/JSON dataset exports.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, Lucide Icons, Axios |
| **Backend** | Node.js 22, Express 4, Multer, esbuild (`server/vercelApp.mjs`) |
| **Database** | PostgreSQL with Drizzle ORM & `pg` driver (11 relational tables) |
| **Auth** | Firebase Authentication (Google Sign-In) + JWT (`bcryptjs` & `jsonwebtoken`) |
| **AI & Media** | `@google/genai` (summarization, translation, audio transcription), `unpdf`, `jszip`, Web Audio API |
| **Export & Testing** | `jsPDF` + Canvas 2D (2× Indic Unicode renderer), Node.js test runner (`tsx --test`) |
| **Hosting** | Vercel (Static SPA + Serverless API Functions) |

---

## Project Structure

```text
├── api/                         # Vercel serverless function entrypoint
├── docs/                        # Project report (Markdown, HTML, and 7-page PDF)
├── public/                      # Static public assets
├── server/
│   ├── aiService.ts             # Summarization, translation, audio transcription & fallbacks
│   ├── auth.ts                  # Password hashing, JWT helpers, and rate limiting
│   ├── documentExtractor.ts     # Server-side document & audio validation
│   ├── lectureLogic.ts          # Language detection, script verification, SUS & KPI helpers
│   ├── lectureLogic.test.ts     # Backend unit tests
│   └── vercelEntry.ts           # Serverless bundle source compiled to vercelApp.mjs
├── server.ts                    # Express API server & Vite dev middleware
├── src/
│   ├── components/              # Reusable UI components
│   ├── context/                 # Auth and app state providers
│   ├── db/                      # Drizzle ORM schema, client, and queries
│   ├── layouts/                 # Authenticated workspace layout
│   ├── middleware/              # JWT auth middleware
│   ├── pages/                   # Login, Register, Dashboard, Library, Summary, Helper, Evaluation
│   ├── services/                # Axios API client
│   └── utils/
│       ├── summaryExport.ts     # High-DPI Indic Unicode PDF export pipeline
│       ├── summaryFormat.ts     # Shared Markdown normalizer for structured summaries
│       └── summaryFormat.test.ts# Unit tests for summary formatting
├── .env.example                 # Required environment variable template
├── vercel.json                  # Vercel build & rewrite configuration
└── vite.config.ts               # Vite configuration
```

---

## Getting Started

### Prerequisites

- **Node.js** `22.x`
- **PostgreSQL** database (e.g., Supabase PostgreSQL)
- **API keys** configured server-side in `.env`

### Installation

```bash
git clone https://github.com/AG-Rizna/LectureMind.git
cd LectureMind
npm install
```

### Environment Variables

Copy `.env.example` to `.env` and fill in your values (never commit `.env`):

```env
GEMINI_API_KEY="YOUR_API_KEY"
APP_URL="http://localhost:3000"
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."
DATABASE_SSL_CA=""
JWT_SECRET="your-random-hex-secret"
DAILY_SUMMARY_LIMIT_PER_USER="0"
FIREBASE_PROJECT_ID=""
```

### Database Setup

Push the Drizzle schema to your PostgreSQL database:

```bash
npm run db:push
```

### Development

```bash
npm run dev
```

The app runs on `http://localhost:3000`.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Express + Vite development server on port 3000 |
| `npm run build` | Build the Vite frontend (`dist/`) and bundle the Vercel API (`server/vercelApp.mjs`) |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run start` | Start the server via `tsx server.ts` |
| `npm run db:push` | Push the Drizzle ORM schema to PostgreSQL |
| `npm run clean` | Remove build artifacts (`dist/`, `server/vercelApp.mjs`) |
| `npx tsx --test src/utils/summaryFormat.test.ts server/lectureLogic.test.ts` | Run automated unit tests |

---

## Deployment (Vercel)

1. Push this repository to GitHub.
2. Import the project in Vercel.
3. Configure all environment variables from `.env.example` in Vercel Project Settings.
4. Vercel builds using `npm run build`, serves `dist/`, and routes `/api/*` requests to `api/index.js` (configured in `vercel.json`).

---

## Documentation

The full 7-page software project report is available in `docs/`:

- `docs/LectureMind_Project_Report.pdf`
- `docs/LectureMind_Project_Report.html`
- `docs/PROJECT_REPORT.md`
