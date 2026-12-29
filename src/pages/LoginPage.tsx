import { useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, CheckCircle2, Globe2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthLoadingScreen } from '../components/ProtectedRoute';
import { getErrorMessage } from '../services/api';
import PasswordInput from '../components/PasswordInput';
import BrandMark from '../components/BrandMark';
import { isUniversityEmail, UNIVERSITY_EMAIL_ERROR } from '../utils/validation';
import studyHeroImg from '../assets/images/student_doll_hero_1798568183642.jpg';

const SAFE_REDIRECT_ROUTES = new Set([
  '/',
  '/new-summary',
  '/library',
  '/helper',
  '/evaluation',
]);

interface LocationState {
  from?: { pathname?: string };
  successMessage?: string;
  registeredEmail?: string;
}

export default function LoginPage() {
  const { login, loginWithGoogle, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState | null) || null;
  const requestedPath = state?.from?.pathname;
  const from = requestedPath && SAFE_REDIRECT_ROUTES.has(requestedPath) ? requestedPath : '/';
  const registrationNotice = state?.successMessage || '';

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState(state?.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    const formData = new FormData(e.currentTarget);
    const liveEmail = String(formData.get('email') ?? email);
    const livePassword = String(formData.get('password') ?? password);
    const trimmedEmail = liveEmail.trim();

    if (liveEmail !== email) setEmail(liveEmail);
    if (livePassword !== password) setPassword(livePassword);

    if (!trimmedEmail && !livePassword) {
      setError('Please enter your university email and password.');
      emailRef.current?.focus();
      return;
    }
    if (!trimmedEmail) {
      setError('Please enter your university email.');
      emailRef.current?.focus();
      return;
    }
    if (!livePassword) {
      setError('Please enter your password.');
      passwordRef.current?.focus();
      return;
    }
    if (!isUniversityEmail(trimmedEmail)) {
      setError(UNIVERSITY_EMAIL_ERROR);
      emailRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await login(trimmedEmail, livePassword);
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid university email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      navigate(from, { replace: true });
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      setError(getErrorMessage(err, 'Could not complete Google sign-in. Please try again.'));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen lm-auth-bg text-[#172B3A] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="lm-auth-orb-1" aria-hidden="true" />
      <div className="lm-auth-orb-2" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[1040px] grid grid-cols-1 md:grid-cols-12 rounded-2xl overflow-hidden border border-[#CDE0EB] bg-white shadow-[0_26px_64px_-24px_rgba(37,112,202,0.34)] lm-fade-up">
        {/* Left Violet-Indigo → Emerald-Mint → Deep Ocean Teal Brand Panel */}
        <div className="md:col-span-6 lm-auth-panel text-white px-7 pt-0 pb-7 sm:px-9 sm:pb-9 lg:px-10 lg:pb-9 flex flex-col justify-between">
          <div className="relative z-10">
            {/* Seamless 3D student vignette matching reference layout */}
            <div className="relative -mx-7 sm:-mx-9 lg:-mx-10 -mb-6 sm:-mb-7 overflow-hidden">
              <div className="lm-hero-illus-float [mask-image:linear-gradient(to_bottom,black_78%,transparent_100%)]">
                <img
                  src={studyHeroImg}
                  alt="3D student studying with multilingual lecture notes, audio waves, and glowing brain"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[4/3] object-cover object-center block"
                />
              </div>
              <div
                className="hidden sm:flex flex-col items-start absolute top-[35%] left-[57.5%] px-2.5 py-1.5 rounded-xl bg-white/95 text-[#172B3A] text-[10px] font-bold leading-[1.2] shadow-[0_10px_24px_-6px_rgba(16,42,86,0.38)] lm-float-gentle"
                aria-hidden="true"
              >
                <span>Tamil,</span>
                <span>Sinhala,</span>
                <span>English</span>
                <span className="absolute -left-1 bottom-2 w-2.5 h-2.5 bg-white/95 rotate-45 rounded-[1px]" />
              </div>
            </div>

            <div className="relative z-10 inline-flex items-center gap-2.5 mb-3.5">
              <BrandMark inverted size="md" />
              <span className="font-display font-bold text-lg tracking-tight text-white">
                Lecture<span className="text-[#C7F9ED]">Mind</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-[31px] font-bold leading-[1.18] tracking-tight text-white">
              Revise smarter, in the language you understand.
            </h1>
            <p className="mt-3 text-sm text-[#E4F4FA] leading-relaxed">
              Turn lecture PDFs, Word notes, text, and audio recordings into structured summaries,
              bilingual technical glossaries, and exam-ready revision kits.
            </p>

            <ul className="mt-5 space-y-2.5 text-sm text-[#EDF8FC]">
              <li className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-[#18B98E]/28 border border-[#96F2D9]/35 flex items-center justify-center shrink-0 mt-0.5">
                  <Globe2 className="w-4 h-4 text-[#BDF9E8]" />
                </span>
                <span className="pt-1">Tamil, Sinhala, and Simple English summaries</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-[#6962F0]/30 border border-[#C5C1FF]/35 flex items-center justify-center shrink-0 mt-0.5">
                  <BookOpen className="w-4 h-4 text-[#DEDBFF]" />
                </span>
                <span className="pt-1">Bilingual EN – SI – TA glossaries, MCQs, flashcards</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-[#F5B041]/25 border border-[#FAD79A]/35 flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4 text-[#FDE5B8]" />
                </span>
                <span className="pt-1">Secure university revision library</span>
              </li>
            </ul>
          </div>

          <p className="relative z-10 mt-5 pt-3.5 border-t border-white/18 text-xs text-[#D2F2EE]">
            Academic study workspace · Tamil · Sinhala · Simple English
          </p>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center bg-[#FAFBFD]">
          <div className="w-full max-w-sm mx-auto">
            <h2 className="text-2xl font-bold text-[#172B3A]">Welcome back</h2>
            <p className="mt-1.5 text-sm text-[#64748B]">
              Sign in to continue to your revision studio.
            </p>

            {registrationNotice && !error && (
              <div
                className="mt-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800 flex items-start gap-2.5"
                role="status"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{registrationNotice}</span>
              </div>
            )}

            {error && (
              <div
                className="mt-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-700 lm-shake space-y-2"
                role="alert"
              >
                <p>{error}</p>
                {/incorrect|invalid/i.test(error) && (
                  <p className="text-xs text-rose-800/90">
                    <Link
                      to="/forgot-password"
                      className="font-semibold underline underline-offset-2 hover:text-[#1D74D4]"
                    >
                      Reset your password
                    </Link>
                    {' · '}
                    <Link
                      to="/register"
                      className="font-semibold underline underline-offset-2 hover:text-[#1D74D4]"
                    >
                      Create an account
                    </Link>
                  </p>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-[#172B3A] mb-1.5"
                >
                  University email
                </label>
                <input
                  ref={emailRef}
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@stu.vau.ac.lk"
                  className="lm-input px-3.5 py-2.5"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-[#172B3A]"
                  >
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-[#1D74D4] hover:text-[#119A82] transition-colors"
                  >
                    Forgot password?
                  </Link>
                </div>
                <PasswordInput
                  inputRef={passwordRef}
                  id="login-password"
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || googleLoading}
                className="w-full py-2.5 px-4 rounded-xl lm-btn-primary disabled:opacity-60 text-sm min-h-[44px]"
              >
                {submitting ? 'Logging in...' : 'Log in'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#DCE8EE]" />
              <span className="text-xs text-[#64748B]">or</span>
              <div className="h-px flex-1 bg-[#DCE8EE]" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={submitting || googleLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-[#F3F8FC] border border-[#C8DCE6] hover:border-[#3AA4D6] text-[#172B3A] font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 min-h-[44px]"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{googleLoading ? 'Signing in...' : 'Continue with Google'}</span>
            </button>

            <p className="mt-6 text-center text-xs sm:text-sm text-[#64748B]">
              New to LectureMind?{' '}
              <Link
                to="/register"
                className="font-semibold text-[#1D74D4] hover:text-[#119A82] transition-colors"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
