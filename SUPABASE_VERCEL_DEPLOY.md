# Deploy LectureMind with Supabase & Vercel

## 1. Set Up Supabase Database
1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the contents of `supabase/schema.sql`, and click **Run**.
   - This creates all 11 tables, enables Row Level Security (RLS), and seeds the 13 Sinhala–Tamil campus phrases.
   - Alternatively, set `DIRECT_URL` or `DATABASE_URL` in a local `.env` and run `npm run db:push`.
3. Copy your connection string from **Project Settings → Database → Connection string → URI**:
   - Use the **Transaction Pooler** (port `6543`) or **Session Pooler** (port `5432`) URI for Vercel.

## 2. Deploy to Vercel
1. Push this repository to GitHub (via AI Studio **GitHub** export or `git push`).
2. In [vercel.com](https://vercel.com), click **Add New → Project** and import your repository.
3. Keep the detected settings (`vercel.json` automatically configures `npm run build`, `dist`, `/api/index.ts`, and SPA rewrites).
4. Add these **Environment Variables** in Vercel:
   - `DATABASE_URL` — your Supabase pooler URI
   - `JWT_SECRET` — a random 64-char hex string (`openssl rand -hex 32`)
   - `GEMINI_API_KEY` — your Gemini API key
   - `DAILY_SUMMARY_LIMIT_PER_USER` — optional (`0` for unlimited)
5. Click **Deploy**.

## 3. Optional: Google Sign-In Domain
If you use **Continue with Google** on your Vercel URL, add your `*.vercel.app` domain under **Firebase Console → Authentication → Settings → Authorized domains**.

## Notes
- File uploads sent to Vercel Serverless Functions are capped at **4.5 MB** by Vercel's platform limit.
- Server-side `api/index.ts` has `maxDuration: 60` configured in `vercel.json` for AI summarization calls.
