import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandMark from '../components/BrandMark';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/new-summary', label: 'New Summary', icon: FilePlus2, end: false },
  { to: '/library', label: 'Revision Library', icon: BookOpen, end: false },
  { to: '/helper', label: 'Sinhala Helper', icon: MessageSquareText, end: false },
  { to: '/evaluation', label: 'Evaluation Study', icon: ClipboardCheck, end: false },
] as const;

function getPageTitle(pathname: string): string {
  if (pathname === '/') return 'Dashboard';
  if (pathname.startsWith('/new-summary')) return 'New Summary';
  if (pathname.startsWith('/summary/')) return 'Summary Details';
  if (pathname.startsWith('/library')) return 'Revision Library';
  if (pathname.startsWith('/helper')) return 'Sinhala Helper';
  if (pathname.startsWith('/evaluation')) return 'Evaluation Study';
  return 'LectureMind';
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileOpen(false);
        setDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    setProfileOpen(false);
    setDrawerOpen(false);
    await logout();
    navigate('/login', { replace: true, state: null });
  };

  const displayName = user?.full_name || user?.registration_no || user?.email || 'Student';
  const userInitial = displayName.charAt(0).toUpperCase();
  const pageTitle = getPageTitle(location.pathname);
  const quotaLabel =
    user && user.daily_limit > 0 && typeof user.daily_remaining === 'number'
      ? `${user.daily_remaining} / ${user.daily_limit} remaining`
      : 'Unlimited';

  const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 whitespace-nowrap ${
      isActive
        ? 'bg-gradient-to-r from-[#E5F0FC] to-[#E7FAF5] text-[#116E8C] font-semibold shadow-[inset_0_0_0_1px_rgba(37,156,196,0.34)]'
        : 'text-[#475569] hover:text-[#1C75C9] hover:bg-[#F1F7FB]'
    }`;

  const renderSidebarContent = (showClose = false) => (
    <div className="flex flex-col h-full bg-white">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#DCE8EE] shrink-0">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <BrandMark size="md" />
          <div className="leading-tight">
            <span className="font-display font-bold text-[17px] tracking-tight text-[#172B3A] block">
              Lecture<span className="bg-gradient-to-r from-[#5B52E8] via-[#2E7CE4] to-[#16B38E] bg-clip-text text-transparent">Mind</span>
            </span>
          </div>
        </Link>
        {showClose && (
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="p-2 rounded-lg text-[#64748B] hover:text-[#172B3A] hover:bg-[#F2F7FA]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={sidebarLinkClass}>
            {({ isActive }) => (
              <>
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                    isActive ? 'text-[#1E7AD8]' : 'text-[#64748B] group-hover:text-[#1E7AD8]'
                  }`}
                />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-[#DCE8EE] space-y-3 shrink-0">
        <div className="px-3.5 py-2.5 rounded-xl bg-gradient-to-br from-[#EFF6FC] to-[#EBF9F5] border border-[#CFE2EC]">
          <p className="text-[11px] font-medium text-[#64748B]">Daily AI quota</p>
          <p className="mt-0.5 text-sm font-semibold text-[#116E8C] tabular-nums">{quotaLabel}</p>
        </div>

        <div className="flex items-center gap-2.5 px-1">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#3D60E6] via-[#1C8EC6] to-[#16B590] text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-[0_4px_10px_-3px_rgba(37,124,224,0.45)]">
            {userInitial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#172B3A] truncate">{displayName}</p>
            <p className="text-[11px] text-[#64748B] truncate">
              {user?.registration_no || user?.email || ''}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label="Log out"
            title="Log out"
            className="p-1.5 rounded-lg text-[#64748B] hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen aqua-canvas text-[#172B3A] flex print:bg-white print:block">
      {/* Desktop fixed left sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[248px] lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 border-r border-[#D6E6EE] bg-white print:hidden">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile / tablet slide-over drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-[#0E222E]/40 backdrop-blur-[2px] lm-fade-in"
          />
          <aside className="relative z-10 w-[272px] max-w-[82vw] h-full border-r border-[#D6E6EE] shadow-2xl lm-drawer-in">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main workspace column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[248px] print:pl-0">
        <header className="sticky top-0 z-20 h-14 sm:h-16 bg-white/95 backdrop-blur-sm border-b border-[#D6E6EE] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#172B3A] hover:bg-[#F2F7FA] shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#64748B]">LectureMind</span>
              <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#172B3A] truncate">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!location.pathname.startsWith('/new-summary') && (
              <Link
                to="/new-summary"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg lm-btn-primary text-xs whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>New summary</span>
              </Link>
            )}

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-lg border transition-colors ${
                  profileOpen
                    ? 'bg-[#F2F7FA] border-[#22B89A]'
                    : 'bg-white border-[#D6E6EE] hover:border-[#22B89A]'
                }`}
                aria-expanded={profileOpen}
                aria-label="Open profile menu"
              >
                <span className="w-7 h-7 rounded-md bg-gradient-to-br from-[#3D60E6] via-[#1C8EC6] to-[#16B590] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {userInitial}
                </span>
                <span className="hidden sm:block text-xs font-semibold text-[#172B3A] max-w-[140px] truncate">
                  {displayName}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#64748B] transition-transform duration-200 ${
                    profileOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-12 w-64 bg-white rounded-xl p-4 space-y-3 z-50 border border-[#D6E6EE] shadow-[0_16px_36px_-12px_rgba(37,124,224,0.24)] lm-pop-in">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#DCE8EE]">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#3D60E6] via-[#1C8EC6] to-[#16B590] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
                      {userInitial}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#172B3A] truncate">{displayName}</p>
                      {user?.registration_no && (
                        <p className="text-xs font-medium text-[#1B7AC8] truncate">
                          {user.registration_no}
                        </p>
                      )}
                      {user?.email && (
                        <p className="text-[11px] text-[#64748B] truncate">{user.email}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs bg-[#F4F9FC] border border-[#DCE8EE] rounded-lg px-3 py-2">
                    <span className="text-[#64748B]">Daily AI quota</span>
                    <span className="font-semibold text-[#172B3A] tabular-nums">{quotaLabel}</span>
                  </div>

                  <div className="space-y-1">
                    <Link
                      to="/evaluation"
                      onClick={() => setProfileOpen(false)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#172B3A] hover:bg-[#F2F7FA] transition-colors"
                    >
                      <ClipboardCheck className="w-4 h-4 text-[#1B7AC8]" />
                      <span>Evaluation Study</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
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

        <main className="flex-1 w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8 print:p-0">
          <div
            key={`${user?.id ?? 'anon'}-${location.pathname}`}
            className="max-w-[1200px] mx-auto lm-page-enter print:max-w-none print:animate-none"
          >
            <Outlet key={user?.id} />
          </div>
        </main>
      </div>
    </div>
  );
}
