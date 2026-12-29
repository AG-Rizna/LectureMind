import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import PasswordInput from '../components/PasswordInput';
import BrandMark from '../components/BrandMark';
import { isUniversityEmail, UNIVERSITY_EMAIL_ERROR } from '../utils/validation';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [registrationNo, setRegistrationNo] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const trimmedEmail = email.trim();
    const trimmedReg = registrationNo.trim();

    if (!trimmedEmail || !trimmedReg || !newPassword || !confirmPassword) {
      setError('Please complete all fields.');
      return;
    }
    if (!isUniversityEmail(trimmedEmail)) {
      setError(UNIVERSITY_EMAIL_ERROR);
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: trimmedEmail,
        registration_no: trimmedReg,
        new_password: newPassword,
      });
      setSuccessMessage(data.message || 'Password updated successfully.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not verify your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen lm-auth-bg text-[#172B3A] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="lm-auth-orb-1" aria-hidden="true" />
      <div className="lm-auth-orb-2" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[1040px] grid grid-cols-1 md:grid-cols-12 rounded-2xl overflow-hidden border border-[#CDE6E7] bg-white shadow-[0_24px_60px_-24px_rgba(8,127,140,0.34)] lm-fade-up">
        <div className="md:col-span-5 lm-auth-panel text-white p-8 sm:p-10 flex flex-col justify-between">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2.5 mb-8">
              <BrandMark inverted size="md" />
              <span className="font-display font-bold text-lg tracking-tight text-white">
                Lecture<span className="text-[#B8ECEB]">Mind</span>
              </span>
            </div>
            <h1 className="text-3xl font-bold leading-[1.2] tracking-tight text-white">
              Account recovery
            </h1>
            <p className="mt-4 text-sm text-[#E0F5F5] leading-relaxed">
              Verify your university email and registration number to set a new LectureMind
              password safely.
            </p>
            <ul className="mt-8 space-y-3.5 text-sm text-[#EAF8F8]">
              <li className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-white/14 border border-white/20 flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4 text-[#B8ECEB]" />
                </span>
                <span className="pt-1">Identity confirmed with your registered university details</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-white/14 border border-white/20 flex items-center justify-center shrink-0 mt-0.5">
                  <KeyRound className="w-4 h-4 text-[#B8ECEB]" />
                </span>
                <span className="pt-1">Passwords are securely hashed before storage</span>
              </li>
            </ul>
          </div>

          <p className="relative z-10 mt-10 pt-5 border-t border-white/18 text-xs text-[#CCF0F0]">
            Academic study workspace · Account security
          </p>
        </div>

        <div className="md:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
          <div className="w-full max-w-md mx-auto">
            <h2 className="text-2xl font-bold text-[#172B3A]">Reset password</h2>
            <p className="mt-1.5 text-sm text-[#64748B]">
              Confirm your university details to set a new password.
            </p>

            {error && (
              <div
                className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-700"
                role="alert"
              >
                {error}
              </div>
            )}

            {successMessage && (
              <div
                className="mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800 space-y-2"
                role="status"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <p>{successMessage}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="font-semibold text-[#087F8C] hover:underline"
                >
                  Go to Log in →
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-semibold text-[#172B3A] mb-1.5"
                >
                  University email
                </label>
                <input
                  id="reset-email"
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
                <label
                  htmlFor="reset-regno"
                  className="block text-xs font-semibold text-[#172B3A] mb-1.5"
                >
                  Registration number
                </label>
                <input
                  id="reset-regno"
                  type="text"
                  value={registrationNo}
                  onChange={(e) => setRegistrationNo(e.target.value)}
                  placeholder="YYYY/ICTS/XX"
                  className="lm-input px-3.5 py-2.5"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="reset-password"
                  className="block text-xs font-semibold text-[#172B3A] mb-1.5"
                >
                  New password (min. 8 characters)
                </label>
                <PasswordInput
                  id="reset-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </div>

              <div>
                <label
                  htmlFor="reset-confirm"
                  className="block text-xs font-semibold text-[#172B3A] mb-1.5"
                >
                  Confirm new password
                </label>
                <PasswordInput
                  id="reset-confirm"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl lm-btn-primary disabled:opacity-60 text-sm min-h-[44px]"
              >
                {submitting ? 'Updating password...' : 'Reset password'}
              </button>
            </form>

            <p className="mt-5 text-center text-xs sm:text-sm text-[#64748B]">
              Remembered your password?{' '}
              <Link
                to="/login"
                className="font-semibold text-[#087F8C] hover:text-[#066B76] transition-colors"
              >
                Back to Log in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
