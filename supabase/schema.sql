-- LectureMind Supabase PostgreSQL Schema & Seed Script
-- Paste and run this in Supabase Dashboard -> SQL Editor -> New Query.
-- Safe to re-run (uses IF NOT EXISTS and idempotent seeding).

CREATE TABLE IF NOT EXISTS public.users (
  id serial PRIMARY KEY NOT NULL,
  uid text NOT NULL UNIQUE,
  full_name text NOT NULL,
  registration_no text UNIQUE,
  email text NOT NULL UNIQUE,
  password_hash text,
  role text NOT NULL DEFAULT 'student',
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.lectures (
  id serial PRIMARY KEY NOT NULL,
  user_id integer NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  subject text NOT NULL,
  source_language text NOT NULL,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.uploaded_materials (
  id serial PRIMARY KEY NOT NULL,
  lecture_id integer NOT NULL REFERENCES public.lectures(id) ON DELETE CASCADE,
  input_type text NOT NULL,
  original_filename text,
  file_size_bytes integer,
  page_count integer,
  extracted_text text NOT NULL,
  content_hash text NOT NULL,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.summaries (
  id serial PRIMARY KEY NOT NULL,
  lecture_id integer NOT NULL REFERENCES public.lectures(id) ON DELETE CASCADE,
  summary_length text NOT NULL,
  include_glossary boolean NOT NULL DEFAULT true,
  chunk_count integer NOT NULL DEFAULT 1,
  estimated_cost_usd double precision NOT NULL DEFAULT 0,
  is_saved_to_library boolean NOT NULL DEFAULT false,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.summary_languages (
  id serial PRIMARY KEY NOT NULL,
  summary_id integer NOT NULL REFERENCES public.summaries(id) ON DELETE CASCADE,
  language text NOT NULL,
  summary_text text NOT NULL,
  key_points_json text NOT NULL,
  model_used text NOT NULL,
  tokens_used integer NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS summary_languages_summary_lang_idx
  ON public.summary_languages (summary_id, language);

CREATE TABLE IF NOT EXISTS public.quick_revisions (
  id serial PRIMARY KEY NOT NULL,
  summary_id integer NOT NULL REFERENCES public.summaries(id) ON DELETE CASCADE,
  language text NOT NULL,
  mcqs_json text NOT NULL,
  flashcards_json text NOT NULL,
  short_questions_json text NOT NULL,
  model_used text NOT NULL,
  tokens_used integer NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS quick_revisions_summary_lang_idx
  ON public.quick_revisions (summary_id, language);

CREATE TABLE IF NOT EXISTS public.glossary_terms (
  id serial PRIMARY KEY NOT NULL,
  lecture_id integer NOT NULL REFERENCES public.lectures(id) ON DELETE CASCADE,
  term_en text NOT NULL,
  meaning_si text NOT NULL,
  meaning_ta text NOT NULL,
  explanation text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.comm_translations (
  id serial PRIMARY KEY NOT NULL,
  user_id integer NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  sinhala_input text NOT NULL,
  tamil_meaning text NOT NULL,
  suggested_sinhala_reply text,
  reply_tamil_pronunciation text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.comm_phrases (
  id serial PRIMARY KEY NOT NULL,
  situation text NOT NULL,
  sinhala_phrase text NOT NULL,
  tamil_pronunciation text NOT NULL,
  tamil_meaning text NOT NULL,
  is_curated boolean NOT NULL DEFAULT false,
  user_id integer REFERENCES public.users(id) ON DELETE CASCADE,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.evaluation_responses (
  id serial PRIMARY KEY NOT NULL,
  user_id integer NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  lecture_id integer REFERENCES public.lectures(id) ON DELETE SET NULL,
  evaluator_type text NOT NULL DEFAULT 'student',
  accuracy_rating integer NOT NULL,
  clarity_rating integer NOT NULL,
  completeness_rating integer NOT NULL,
  usefulness_rating integer NOT NULL,
  translation_quality_rating integer NOT NULL,
  glossary_correctness_rating integer NOT NULL,
  helper_usefulness_rating integer NOT NULL,
  sus_answers_json text NOT NULL,
  sus_score double precision NOT NULL,
  baseline_comparison_json text,
  key_point_coverage_pct double precision,
  translation_error_count integer,
  comments text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.api_usage_logs (
  id serial PRIMARY KEY NOT NULL,
  user_id integer NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  operation text NOT NULL,
  provider text NOT NULL,
  model text NOT NULL,
  prompt_tokens integer NOT NULL DEFAULT 0,
  completion_tokens integer NOT NULL DEFAULT 0,
  estimated_cost_usd double precision NOT NULL DEFAULT 0,
  usage_date text NOT NULL,
  created_at timestamp NOT NULL DEFAULT now()
);

-- Enable Row Level Security on all tables so Supabase's public anon key
-- cannot directly read or modify user data. The Express/Vercel API connects
-- server-side using DATABASE_URL (privileged Postgres role).
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lectures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploaded_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.summary_languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quick_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.glossary_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comm_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comm_phrases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluation_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_usage_logs ENABLE ROW LEVEL SECURITY;

-- Seed 13 curated Sinhala–Tamil campus communication phrases (idempotent)
INSERT INTO public.comm_phrases (situation, sinhala_phrase, tamil_pronunciation, tamil_meaning, is_curated, user_id)
SELECT v.situation, v.sinhala_phrase, v.tamil_pronunciation, v.tamil_meaning, true, NULL
FROM (VALUES
  ('Assignment', 'මට මේක තේරුණේ නැහැ', 'மட மேக தேருணே நெஹெ', 'எனக்கு இது புரியவில்லை'),
  ('Assignment', 'හෙට assignment එක submit කරන්නේ කීයටද?', 'ஹெட assignment எக submit கரன்னே கீயடத?', 'நாளை assignment-ஐ எத்தனை மணிக்கு சமர்ப்பிக்க வேண்டும்?'),
  ('Assignment', 'අපි group assignment එක ගැන කතා කරමුද?', 'அபி group assignment எக கென கதா கரமுத?', 'நாம் group assignment பற்றி பேசலாமா?'),
  ('Notes', 'මට notes ටිකක් දෙන්න පුළුවන්ද?', 'மட நோட்ஸ் டிகக் தென்ன புளுவன்த?', 'எனக்கு குறிப்புகள் தர முடியுமா?'),
  ('Notes', 'අද lecture slides LMS එකේ upload කරලද?', 'அத lecture slides LMS எகே upload கரலத?', 'இன்றைய lecture slides LMS-இல் பதிவேற்றப்பட்டுள்ளனவா?'),
  ('Doubt', 'කරුණාකර මේ කොටස ආපහු පැහැදිලි කරන්න පුළුවන්ද?', 'கருணாகர மே கொடச ஆபஹு பெஹெதிலி கரன்ன புளுவன்த?', 'தயவுசெய்து இந்தப் பகுதியை மீண்டும் விளக்க முடியுமா?'),
  ('Doubt', 'මට පොඩි ප්‍රශ්නයක් තියෙනවා', 'மட பொடி பிரஷ்னயக் தியெனவா', 'எனக்கு ஒரு சிறிய கேள்வி உள்ளது'),
  ('Thanks', 'ස්තූතියි!', 'ஸ்தூதியி!', 'நன்றி!'),
  ('Thanks', 'උදව් කළාට බොහොම ස්තූතියි', 'உதவ் களாட பொஹொம ஸ்தூதியி', 'உதவியதற்கு மிக்க நன்றி'),
  ('Lecturer', 'සර් / මැඩම්, මට මේ topic එක ගැන පැහැදිලි කරගන්න පුළුවන්ද?', 'சர் / மேடம், மட மே topic எக கென பெஹெதிலி கரகன்ன புளுவன்த?', 'ஐயா / அம்மா, இந்தத் தலைப்பை எனக்கு விளக்க முடியுமா?'),
  ('Lecturer', 'සමාවෙන්න, මට ටිකක් හිමින් කියන්න පුළුවන්ද?', 'சமாவென்ன, மட டிகக் ஹிமின் கியன்ன புளுவன்த?', 'மன்னிக்கவும், கொஞ்சம் மெதுவாகச் சொல்ல முடியுமா?'),
  ('Everyday', 'කොහොමද? හොඳින් ඉන්නවද?', 'கொஹொமத? ஹொந்தின் இன்னவத?', 'எப்படி இருக்கிறீர்கள்? நலமாக இருக்கிறீர்களா?'),
  ('Everyday', 'අද lecture එක කීයටද පටන් ගන්නේ?', 'அத lecture எக கீயடத படங் கன்னே?', 'இன்று lecture எத்தனை மணிக்கு ஆரம்பிக்கிறது?')
) AS v(situation, sinhala_phrase, tamil_pronunciation, tamil_meaning)
WHERE NOT EXISTS (
  SELECT 1 FROM public.comm_phrases p
  WHERE p.is_curated = true
    AND p.situation = v.situation
    AND p.sinhala_phrase = v.sinhala_phrase
);
