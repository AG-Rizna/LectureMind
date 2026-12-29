import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import PasswordInput from '../components/PasswordInput';
import BrandMark from '../components/BrandMark';
import { isUniversityEmail, UNIVERSITY_EMAIL_ERROR } from '../utils/validation';
import studyHeroImg from '../assets/images/student_doll_hero_1798568183642.jpg';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [registrationNo, setRegistrationNo] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const formData = new FormData(e.currentTarget);
    const liveEmail = String(formData.get('email') ?? email);
    const liveReg = String(formData.get('registrationNo') ?? registrationNo);
    const liveNewPassword = String(formData.get('newPassword') ?? newPassword);
    const liveConfirm = String(formData.get('confirmPassword') ?? confirmPassword);

    const trimmedEmail = liveEmail.trim();
    const trimmedReg = liveReg.trim();

    if (!trimmedEmail || !trimmedReg || !liveNewPassword || !liveConfirm) {
      setError('Please complete all fields.');
      return;
    }
    if (!isUniversityEmail(trimmedEmail)) {
      setError(UNIVERSITY_EMAIL_ERROR);
      return;
    }
    if (liveNewPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (liveNewPassword !== liveConfirm) {
      setError('New passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: trimmedEmail,
        registration_no: trimmedReg,
        new_password: liveNewPassword,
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

      <div className="relative z-10 w-full max-w-[1040px] grid grid-cols-1 md:grid-cols-12 rounded-2xl overflow-hidden border border-[#CDE0EB] bg-white shadow-[0_26px_64px_-24px_rgba(37,112,202,0.34)] lm-fade-up">
        <div className="md:col-span-5 lm-auth-panel text-white px-7 pt-0 pb-7 sm:px-9 sm:pb-9 flex flex-col justify-between">
          <div className="relative z-10">
            <div className="relative -mx-7 sm:-mx-9 -mb-5 overflow-hidden">
              <div className="lm-hero-illus-float [mask-image:linear-gradient(to_bottom,black_78%,transparent_100%)]">
                <img
                  src={studyHeroImg}
                  alt="3D student studying with multilingual lecture notes, audio waves, and glowing brain"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[4/3] object-cover object-center block"
                />
              </div>
              <div
                className="hidden sm:flex flex-col items-start absolute top-[34%] left-[57.5%] px-2 py-1 rounded-xl bg-white/95 text-[#172B3A] text-[9px] font-bold leading-[1.2] shadow-[0_10px_24px_-6px_rgba(16,42,86,0.38)] lm-float-gentle"
                aria-hidden="true"
              >
                <span>Tamil,</span>
                <span>Sinhala,</span>
                <span>English</span>
                <span className="absolute -left-1 bottom-1.5 w-2 h-2 bg-white/95 rotate-45 rounded-[1px]" />
              </div>
            </div>

            <div className="relative z-10 inline-flex items-center gap-2.5 mb-4">
              <BrandMark inverted size="md" />
              <span className="font-display font-bold text-lg tracking-tight text-white">
                Lecture<span className="text-[#C7F9ED]">Mind</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold leading-[1.2] tracking-tight text-white">
              Account recovery
            </h1>
            <p className="mt-3 text-sm text-[#E4F4FA] leading-relaxed">
              Verify your university email and registration number to set a new LectureMind
              password safely.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-[#EDF8FC]">
              <li className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-[#18B98E]/28 border border-[#96F2D9]/35 flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4 text-[#BDF9E8]" />
                </span>
                <span className="pt-1">Identity confirmed with your registered university details</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-[#F5B041]/25 border border-[#FAD79A]/35 flex items-center justify-center shrink-0 mt-0.5">
                  <KeyRound className="w-4 h-4 text-[#FDE5B8]" />
                </span>
                <span className="pt-1">Passwords are securely hashed before storage</span>
              </li>
            </ul>
          </div>

          <p className="relative z-10 mt-8 pt-4 border-t border-white/18 text-xs text-[#D2F2EE]">
            Academic study workspace · Account security
          </p>
        </div>

        <div className="md:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-center bg-[#FAFBFD]">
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
                  className="font-semibold text-[#1B7AC8] hover:underline"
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
                <label
                  htmlFor="reset-regno"
                  className="block text-xs font-semibold text-[#172B3A] mb-1.5"
                >
                  Registration number
                </label>
                <input
                  id="reset-regno"
                  name="registrationNo"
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
                  name="newPassword"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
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
                  name="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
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
                className="font-semibold text-[#1D74D4] hover:text-[#119A82] transition-colors"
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
