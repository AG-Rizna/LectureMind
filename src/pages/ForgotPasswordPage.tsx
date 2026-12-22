import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import PasswordInput from '../components/PasswordInput';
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
    <div className="min-h-screen aqua-canvas text-[#082F49] relative overflow-hidden flex items-center justify-center p-4 sm:p-8">
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-24 -left-24 w-[440px] h-[440px] rounded-full bg-[#22D3EE]/30 blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[460px] h-[460px] rounded-full bg-[#38BDF8]/30 blur-[130px]" />
      </div>

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        <div className="md:col-span-5 glass-panel rounded-3xl p-8 sm:p-10 flex flex-col justify-center">
          <div className="inline-flex items-center gap-2.5 mb-6">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#06B6D4] via-[#0EA5E9] to-[#0284C7] text-white flex items-center justify-center shadow-[0_6px_20px_rgba(6,182,212,0.4)]">
              <Sparkles className="w-4 h-4 stroke-[2.3]" />
            </span>
            <span className="font-display font-bold text-lg tracking-tight text-[#082F49]">
              Lecture<span className="text-[#0284C7]">Mind</span>
            </span>
          </div>
          <h1 className="text-3xl font-bold leading-tight tracking-tight heading-glow">
            Account recovery
          </h1>
          <p className="mt-3 text-sm text-[#164E63] leading-relaxed">
            Verify your university email and registration number to set a new LectureMind password.
          </p>
        </div>

        <div className="md:col-span-7 glass-panel rounded-3xl p-7 sm:p-10 flex flex-col justify-center">
          <div className="w-full max-w-md mx-auto">
            <h2 className="text-2xl font-bold text-[#082F49]">Reset password</h2>
            <p className="mt-1 text-sm text-[#0E7490]">
              Confirm your university details to set a new password.
            </p>

            {error && (
              <div
                className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-300 text-xs sm:text-sm text-rose-700"
                role="alert"
              >
                {error}
              </div>
            )}

            {successMessage && (
              <div
                className="mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs sm:text-sm text-emerald-800 space-y-2"
                role="status"
              >
                <p>{successMessage}</p>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="font-semibold text-[#0284C7] underline hover:no-underline"
                >
                  Go to Log in →
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5" noValidate>
              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-semibold text-[#0E7490] mb-1"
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
                  className="glass-input px-3.5 py-2.5"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="reset-regno"
                  className="block text-xs font-semibold text-[#0E7490] mb-1"
                >
                  Registration number
                </label>
                <input
                  id="reset-regno"
                  type="text"
                  value={registrationNo}
                  onChange={(e) => setRegistrationNo(e.target.value)}
                  placeholder="YYYY/DEPT/000"
                  className="glass-input px-3.5 py-2.5"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="reset-password"
                  className="block text-xs font-semibold text-[#0E7490] mb-1"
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
                  className="block text-xs font-semibold text-[#0E7490] mb-1"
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
                className="w-full py-2.5 px-4 rounded-xl btn-aqua disabled:opacity-60 text-sm"
              >
                {submitting ? 'Updating password...' : 'Reset password'}
              </button>
            </form>

            <p className="mt-5 text-center text-xs sm:text-sm text-[#0E7490]">
              Remembered your password?{' '}
              <Link
                to="/login"
                className="font-semibold text-[#0284C7] hover:text-[#082F49] transition-colors"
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
