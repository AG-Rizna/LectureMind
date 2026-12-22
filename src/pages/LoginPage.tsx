import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthLoadingScreen } from '../components/ProtectedRoute';
import { getErrorMessage } from '../services/api';
import PasswordInput from '../components/PasswordInput';
import { isUniversityEmail, UNIVERSITY_EMAIL_ERROR } from '../utils/validation';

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter your university email and password.');
      return;
    }
    if (!isUniversityEmail(trimmedEmail)) {
      setError(UNIVERSITY_EMAIL_ERROR);
      return;
    }

    setSubmitting(true);
    try {
      await login(trimmedEmail, password);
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
    <div className="min-h-screen aqua-canvas text-[#082F49] relative overflow-hidden flex items-center justify-center p-4 sm:p-8">
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-24 -left-24 w-[440px] h-[440px] rounded-full bg-[#22D3EE]/30 blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[460px] h-[460px] rounded-full bg-[#38BDF8]/30 blur-[130px]" />
      </div>

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        <div className="md:col-span-6 glass-panel rounded-3xl p-8 sm:p-10 lg:p-12 flex flex-col justify-center relative overflow-hidden">
          <div className="pointer-events-none absolute -bottom-16 -right-16 w-60 h-60 rounded-full bg-[#22D3EE]/25 blur-[80px]" />
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2.5 mb-6">
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#06B6D4] via-[#0EA5E9] to-[#0284C7] text-white flex items-center justify-center shadow-[0_6px_20px_rgba(6,182,212,0.4)]">
                <Sparkles className="w-4 h-4 stroke-[2.3]" />
              </span>
              <span className="font-display font-bold text-lg tracking-tight text-[#082F49]">
                Lecture<span className="text-[#0284C7]">Mind</span>
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold leading-tight tracking-tight heading-glow">
              Revise smarter, in the language you understand.
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#164E63] leading-relaxed">
              Turn lecture PDFs, notes, and audio recordings into structured summaries, bilingual
              glossaries, and interactive revision kits — in Tamil, Sinhala, or Simple English.
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              {['Tamil', 'Sinhala', 'Simple English'].map((lang) => (
                <span
                  key={lang}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#CFFAFE] text-[#0E7490] border border-[#06B6D4]/35"
                >
                  {lang}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="md:col-span-6 glass-panel rounded-3xl p-7 sm:p-10 flex flex-col justify-center">
          <div className="w-full max-w-sm mx-auto">
            <h2 className="text-2xl font-bold text-[#082F49]">Welcome back</h2>
            <p className="mt-1 text-sm text-[#0E7490]">Log in to your AI revision studio.</p>

            {registrationNotice && !error && (
              <div
                className="mt-5 p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-xs sm:text-sm text-emerald-800"
                role="status"
              >
                {registrationNotice}
              </div>
            )}

            {error && (
              <div
                className="mt-5 p-3 rounded-xl bg-rose-50 border border-rose-300 text-xs sm:text-sm text-rose-700"
                role="alert"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-[#0E7490] mb-1.5"
                >
                  University email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@stu.vau.ac.lk"
                  className="glass-input px-3.5 py-2.5"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-[#0E7490]"
                  >
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-[#0284C7] hover:text-[#082F49] transition-colors"
                  >
                    Forgot password?
                  </Link>
                </div>
                <PasswordInput
                  id="login-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || googleLoading}
                className="w-full py-2.5 px-4 rounded-xl btn-aqua disabled:opacity-60 text-sm"
              >
                {submitting ? 'Logging in...' : 'Log in'}
              </button>
            </form>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#0EA5E9]/20" />
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#0E7490]/80">
                or
              </span>
              <div className="h-px flex-1 bg-[#0EA5E9]/20" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={submitting || googleLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-white/85 hover:bg-white border border-[#0EA5E9]/30 hover:border-[#06B6D4]/60 text-[#082F49] font-semibold text-sm flex items-center justify-center gap-2.5 shadow-[0_2px_10px_rgba(14,116,144,0.08)] transition-all disabled:opacity-60"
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

            <p className="mt-6 text-center text-xs sm:text-sm text-[#0E7490]">
              New here?{' '}
              <Link
                to="/register"
                className="font-semibold text-[#0284C7] hover:text-[#082F49] transition-colors"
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
