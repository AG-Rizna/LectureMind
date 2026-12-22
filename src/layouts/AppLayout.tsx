import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    setProfileOpen(false);
    await logout();
    navigate('/login', { replace: true, state: null });
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs lg:text-[13px] font-medium border transition-all duration-200 whitespace-nowrap ${
      isActive
        ? 'bg-gradient-to-r from-[#06B6D4] to-[#0EA5E9] text-white border-[#0284C7] shadow-[0_4px_16px_rgba(6,182,212,0.32)]'
        : 'text-[#0E7490] border-transparent hover:text-[#082F49] hover:bg-white/70 hover:border-[#0EA5E9]/30'
    }`;

  const mobileTabClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center gap-1 text-[10px] font-medium transition-all ${
      isActive ? 'text-[#0284C7]' : 'text-[#0E7490]/80'
    }`;

  const displayName = user?.full_name || user?.registration_no || user?.email || '';
  const userInitial = displayName ? displayName.charAt(0).toUpperCase() : '';
  const quotaLabel =
    user && user.daily_limit > 0 && typeof user.daily_remaining === 'number'
      ? `${user.daily_remaining}/${user.daily_limit} left`
      : 'Unlimited';

  return (
    <div className="min-h-screen aqua-canvas text-[#082F49] relative overflow-x-hidden flex flex-col">
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <div className="absolute -top-28 -left-24 w-[420px] h-[420px] rounded-full bg-[#22D3EE]/25 blur-[120px]" />
        <div className="absolute top-1/3 -right-32 w-[460px] h-[460px] rounded-full bg-[#38BDF8]/25 blur-[130px]" />
        <div className="absolute -bottom-36 left-1/3 w-[520px] h-[380px] rounded-full bg-[#67E8F9]/25 blur-[130px]" />
      </div>

      <header className="sticky top-0 z-30 backdrop-blur-xl bg-white/70 border-b border-[#0EA5E9]/20 shadow-[0_4px_24px_rgba(14,116,144,0.08)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#06B6D4] via-[#0EA5E9] to-[#0284C7] text-white font-extrabold text-sm flex items-center justify-center shadow-[0_4px_18px_rgba(6,182,212,0.4)] group-hover:shadow-[0_6px_24px_rgba(14,165,233,0.55)] transition-all">
              <Sparkles className="w-4 h-4 stroke-[2.3]" />
            </div>
            <div className="leading-tight">
              <span className="font-display font-bold text-base tracking-tight text-[#082F49] block">
                Lecture<span className="text-[#0284C7]">Mind</span>
              </span>
              <span className="hidden sm:block text-[10px] tracking-wider uppercase text-[#0E7490]/80">
                AI Study Studio
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1 lg:gap-1.5" aria-label="Primary navigation">
            <NavLink to="/" end className={navLinkClass}>
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/new-summary" className={navLinkClass}>
              <FilePlus2 className="w-4 h-4 shrink-0" />
              <span>New Summary</span>
            </NavLink>
            <NavLink to="/library" className={navLinkClass}>
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Revision Library</span>
            </NavLink>
            <NavLink to="/helper" className={navLinkClass}>
              <MessageSquareText className="w-4 h-4 shrink-0" />
              <span>Sinhala Helper</span>
            </NavLink>
          </nav>

          <div className="relative flex items-center gap-2" ref={profileRef}>
            <NavLink
              to="/evaluation"
              className={({ isActive }) =>
                `hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                  isActive
                    ? 'bg-[#06B6D4]/15 text-[#0369A1] border-[#06B6D4]/50'
                    : 'text-[#0E7490] border-[#0EA5E9]/25 hover:text-[#082F49] hover:border-[#06B6D4]/55 bg-white/60'
                }`
              }
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Evaluation</span>
            </NavLink>

            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-xl border transition-all ${
                profileOpen
                  ? 'bg-white border-[#06B6D4] shadow-[0_4px_16px_rgba(6,182,212,0.22)]'
                  : 'bg-white/70 border-[#0EA5E9]/25 hover:border-[#06B6D4]/55 hover:bg-white'
              }`}
              aria-expanded={profileOpen}
              aria-label="Open profile menu"
            >
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#06B6D4] to-[#0284C7] text-white text-xs font-bold flex items-center justify-center">
                {userInitial}
              </span>
              <span className="hidden sm:block text-xs font-semibold text-[#082F49] max-w-[130px] truncate">
                {displayName}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#0E7490] transition-transform ${
                  profileOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-12 w-64 glass-panel rounded-2xl p-4 space-y-3 z-50 border border-[#0EA5E9]/35">
                <div className="flex items-center gap-3 pb-3 border-b border-[#0EA5E9]/15">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#06B6D4] to-[#0284C7] text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {userInitial}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#082F49] truncate">
                      {displayName}
                    </p>
                    {user?.registration_no && (
                      <p className="text-xs font-medium text-[#0E7490] truncate">
                        {user.registration_no}
                      </p>
                    )}
                    {user?.email && (
                      <p className="text-[11px] text-[#0E7490]/85 truncate">{user.email}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs glass-inset rounded-xl px-3 py-2">
                  <span className="text-[#0E7490]">Daily AI quota</span>
                  <span className="font-semibold text-[#0284C7]">{quotaLabel}</span>
                </div>

                <div className="space-y-1">
                  <Link
                    to="/evaluation"
                    onClick={() => setProfileOpen(false)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#082F49] hover:bg-[#CFFAFE]/70 transition-colors"
                  >
                    <ClipboardCheck className="w-4 h-4 text-[#0284C7]" />
                    <span>Student Evaluation Study</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{loggingOut ? 'Logging out...' : 'Log out'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="relative flex-1 w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8 pb-24 md:pb-10">
        <div className="max-w-7xl mx-auto">
          <Outlet key={user?.id} />
        </div>
      </main>

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 backdrop-blur-xl bg-white/85 border-t border-[#0EA5E9]/25 px-3 py-2 flex items-center justify-around shadow-[0_-4px_20px_rgba(14,116,144,0.08)]"
        aria-label="Mobile navigation"
      >
        <NavLink to="/" end className={mobileTabClass}>
          {({ isActive }) => (
            <>
              <span
                className={`w-8 h-7 rounded-lg flex items-center justify-center transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#06B6D4] to-[#0EA5E9] text-white shadow-sm'
                    : 'text-[#0E7490]'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
              </span>
              <span>Home</span>
            </>
          )}
        </NavLink>
        <NavLink to="/new-summary" className={mobileTabClass}>
          {({ isActive }) => (
            <>
              <span
                className={`w-8 h-7 rounded-lg flex items-center justify-center transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#06B6D4] to-[#0EA5E9] text-white shadow-sm'
                    : 'text-[#0E7490]'
                }`}
              >
                <FilePlus2 className="w-4 h-4" />
              </span>
              <span>New</span>
            </>
          )}
        </NavLink>
        <NavLink to="/library" className={mobileTabClass}>
          {({ isActive }) => (
            <>
              <span
                className={`w-8 h-7 rounded-lg flex items-center justify-center transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#06B6D4] to-[#0EA5E9] text-white shadow-sm'
                    : 'text-[#0E7490]'
                }`}
              >
                <BookOpen className="w-4 h-4" />
              </span>
              <span>Library</span>
            </>
          )}
        </NavLink>
        <NavLink to="/helper" className={mobileTabClass}>
          {({ isActive }) => (
            <>
              <span
                className={`w-8 h-7 rounded-lg flex items-center justify-center transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#06B6D4] to-[#0EA5E9] text-white shadow-sm'
                    : 'text-[#0E7490]'
                }`}
              >
                <MessageSquareText className="w-4 h-4" />
              </span>
              <span>Helper</span>
            </>
          )}
        </NavLink>
        <button
          type="button"
          onClick={() => setProfileOpen((prev) => !prev)}
          className="flex flex-col items-center gap-1 text-[10px] font-medium text-[#0E7490]"
        >
          <span className="w-8 h-7 rounded-lg flex items-center justify-center">
            <User className="w-4 h-4" />
          </span>
          <span>Profile</span>
        </button>
      </nav>
    </div>
  );
}
