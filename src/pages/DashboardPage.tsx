import { type DragEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  BookOpen,
  ClipboardPaste,
  Clock,
  FileAudio,
  FilePlus2,
  FileText,
  Languages,
  Layers,
  MessageSquareText,
  RefreshCw,
  Upload,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { usePreferredLanguage } from '../hooks/usePreferredLanguage';
import LanguageSelector from '../components/LanguageSelector';
import StatCard from '../components/StatCard';
import { SUPPORTED_LANGUAGES } from '../constants/languages';
import { LECTURE_ACCEPT_ATTR, SUPPORTED_UPLOAD_LABEL } from '../constants/fileTypes';

export interface LibraryItem {
  lecture_id: number;
  summary_id: number;
  title: string;
  subject: string;
  source_language: string;
  languages: string[];
  glossary_count: number;
  is_saved_to_library: boolean;
  created_at: string;
}

interface DashboardActivityItem {
  id: string;
  type: 'lecture' | 'summary' | 'revision' | 'helper';
  title: string;
  subtitle: string;
  timestamp: string;
  href: string;
}

interface DashboardStats {
  totals: {
    lectures: number;
    summaries: number;
    saved_summaries: number;
    glossary_terms: number;
    quick_revisions: number;
    helper_translations: number;
  };
  by_language: {
    Tamil: number;
    Sinhala: number;
    'Simple English': number;
  };
  by_length: {
    short: number;
    detailed: number;
  };
  top_subjects: Array<{ subject: string; count: number }>;
  recent_activity: DashboardActivityItem[];
}

function formatShortDate(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatRelativeTime(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function getActivityIcon(type: DashboardActivityItem['type']) {
  switch (type) {
    case 'summary':
      return Languages;
    case 'revision':
      return Layers;
    case 'helper':
      return MessageSquareText;
    default:
      return FileText;
  }
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [language, setLanguage] = usePreferredLanguage();

  const [lectures, setLectures] = useState<LibraryItem[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [libraryRes, statsRes] = await Promise.all([
        api.get('/library'),
        api.get('/dashboard/stats'),
      ]);
      setLectures(libraryRes.data.items || []);
      setStats(statsRes.data || null);
    } catch {
      setError('Could not load your study workspace. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [user?.id, loadDashboard]);

  const sendFileToNewSummary = (file: File | undefined) => {
    if (!file) return;
    navigate('/new-summary', { state: { pendingFile: file } });
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    sendFileToNewSummary(file);
  };

  const recentLectures = lectures.slice(0, 5);
  const firstName = (user?.full_name || '').trim().split(/\s+/)[0];
  const totals = stats?.totals ?? {
    lectures: 0,
    summaries: 0,
    saved_summaries: 0,
    glossary_terms: 0,
    quick_revisions: 0,
    helper_translations: 0,
  };
  const totalLangVersions =
    (stats?.by_language.Tamil ?? 0) +
    (stats?.by_language.Sinhala ?? 0) +
    (stats?.by_language['Simple English'] ?? 0);
  const totalLengthCount = (stats?.by_length.short ?? 0) + (stats?.by_length.detailed ?? 0);
  const maxSubjectCount = Math.max(1, ...(stats?.top_subjects.map((s) => s.count) ?? [1]));

  return (
    <div className="space-y-6">
      <section className="lm-hero-banner lm-aurora-strip rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 lm-fade-up">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B7AC8]">
            Student Workspace
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#172B3A]">
            {firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B] max-w-2xl">
            Manage your uploaded lectures, track multilingual summaries, and jump straight into
            revision.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold text-[#145FA6]">
              Preferred AI language
            </span>
            <LanguageSelector
              value={language}
              onChange={setLanguage}
              size="sm"
              ariaLabel="Preferred AI summary language"
            />
          </div>
        </div>
      </section>

      {error ? (
        <div className="lm-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-rose-200 bg-rose-50/70">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-rose-900">Unable to load dashboard</p>
              <p className="mt-0.5 text-xs text-rose-700">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="lm-btn-secondary px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5 shrink-0 min-h-[40px]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : null}

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Study metrics">
        <StatCard
          label="Uploaded Lectures"
          value={totals.lectures}
          detail={
            stats?.top_subjects.length
              ? `Across ${stats.top_subjects.length} ${stats.top_subjects.length === 1 ? 'subject' : 'subjects'}`
              : 'Upload a PDF, notes, or audio'
          }
          icon={FileText}
          loading={loading}
          tone="teal"
          className="lm-fade-up lm-stagger-1"
        />
        <StatCard
          label="AI Summaries"
          value={totals.summaries}
          detail={`${totals.saved_summaries} saved to library`}
          icon={BookmarkCheck}
          loading={loading}
          tone="lagoon"
          className="lm-fade-up lm-stagger-2"
        />
        <StatCard
          label="Glossary Terms"
          value={totals.glossary_terms}
          detail="Grounded EN · SI · TA terms"
          icon={Languages}
          loading={loading}
          tone="ocean"
          className="lm-fade-up lm-stagger-3"
        />
        <StatCard
          label="Quick Revision Kits"
          value={totals.quick_revisions}
          detail={
            totals.helper_translations > 0
              ? `${totals.helper_translations} helper translations`
              : 'MCQs, flashcards & Q&A'
          }
          icon={Layers}
          loading={loading}
          tone="mint"
          className="lm-fade-up lm-stagger-4"
        />
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 space-y-5">
          <div className="lm-card rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-[#172B3A]">Quick Upload</h2>
                <p className="text-xs text-[#64748B]">
                  Drop a lecture file to open it directly in {language} summary mode.
                </p>
              </div>
              <Link
                to="/new-summary"
                className="text-xs font-semibold text-[#1B7AC8] hover:text-[#172B3A] inline-flex items-center gap-1 transition-colors"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>Paste notes instead</span>
              </Link>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`group rounded-2xl border-2 border-dashed px-5 py-7 text-center transition-all duration-200 ${
                dragActive
                  ? 'lm-dropzone-active'
                  : 'border-[#9ED0E6] bg-gradient-to-b from-[#F4F9FC] to-[#ECF6FB] hover:border-[#159CB0] hover:shadow-[0_10px_24px_-16px_rgba(37, 124, 224,0.3)]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={LECTURE_ACCEPT_ATTR}
                className="hidden"
                onChange={(e) => {
                  sendFileToNewSummary(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <div className="lm-icon-float lm-float-gentle w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1B7AC8] to-[#22B89A] text-white flex items-center justify-center mx-auto mb-3 shadow-[0_8px_18px_-6px_rgba(37, 124, 224,0.42)]">
                <Upload className="w-5 h-5" strokeWidth={2} />
              </div>
              <p className="text-sm font-semibold text-[#172B3A]">
                Drag and drop a lecture file here
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                {SUPPORTED_UPLOAD_LABEL}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="lm-btn-primary px-4 py-2.5 rounded-xl text-xs inline-flex items-center gap-2 min-h-[42px]"
                >
                  <FilePlus2 className="w-4 h-4" />
                  <span>Choose file</span>
                </button>
                <Link
                  to="/new-summary"
                  className="lm-btn-secondary px-4 py-2.5 rounded-xl text-xs inline-flex items-center gap-2 min-h-[42px]"
                >
                  <FileAudio className="w-4 h-4 text-[#1B7AC8]" />
                  <span>Open full studio</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="lm-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-[#172B3A]">
                  Recently Accessed Study Materials
                </h2>
                <p className="text-xs text-[#64748B]">
                  Your latest lecture summaries and bilingual glossaries.
                </p>
              </div>
              <Link
                to="/library"
                className="text-xs font-semibold text-[#1B7AC8] hover:text-[#172B3A] inline-flex items-center gap-1 shrink-0 transition-colors"
              >
                <span>View library</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3" aria-busy="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="py-3 border-b border-[#E3EEF4] last:border-b-0 space-y-2">
                    <div className="lm-skeleton h-4 w-2/3" />
                    <div className="lm-skeleton h-3 w-1/2" />
                  </div>
                ))}
              </div>
            ) : recentLectures.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <div className="w-11 h-11 rounded-xl bg-[#EAF4FC] text-[#1B7AC8] flex items-center justify-center mx-auto">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#172B3A]">No study materials yet</p>
                  <p className="mt-1 text-xs text-[#64748B] max-w-sm mx-auto">
                    Upload your first lecture PDF, notes, or recording above to generate summaries
                    and revision kits.
                  </p>
                </div>
                <Link
                  to="/new-summary"
                  className="lm-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs min-h-[42px]"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>Create first summary</span>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#E3EEF4]">
                {recentLectures.map((item) => {
                  const metaParts = [
                    item.subject || 'General Studies',
                    item.languages?.length ? item.languages.join(', ') : null,
                    item.glossary_count > 0 ? `${item.glossary_count} terms` : null,
                    item.is_saved_to_library ? 'Saved' : null,
                  ].filter(Boolean);

                  return (
                    <Link
                      key={item.lecture_id}
                      to={`/summary/${item.summary_id}`}
                      className="flex items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-1 hover:bg-[#F4F9FC] -mx-2 px-2 rounded-xl transition-colors group"
                    >
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#172B3A] group-hover:text-[#1B7AC8] transition-colors truncate">
                          {item.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#64748B] truncate tabular-nums">
                          {metaParts.join(' · ')}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="hidden sm:inline text-xs text-[#64748B] tabular-nums">
                          {formatShortDate(item.created_at)}
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#1B7AC8] group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="xl:col-span-5 space-y-5">
          <div className="lm-card rounded-2xl p-5 sm:p-6">
            <h2 className="text-base font-bold text-[#172B3A]">Learning Progress Overview</h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Real distribution across your saved lectures and translations.
            </p>

            {loading ? (
              <div className="mt-5 space-y-4">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="space-y-2">
                    <div className="lm-skeleton h-3 w-32" />
                    <div className="lm-skeleton h-2 w-full" />
                  </div>
                ))}
              </div>
            ) : totals.lectures === 0 ? (
              <div className="mt-5 rounded-xl bg-[#F4F9FC] border border-[#E2EDF4] p-4 text-xs text-[#64748B] leading-relaxed">
                Progress breakdowns appear here automatically once you summarize your first lecture.
              </div>
            ) : (
              <div className="mt-5 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                    Summary Language Coverage
                  </p>
                  {SUPPORTED_LANGUAGES.map((lang) => {
                    const count = stats?.by_language[lang.id] ?? 0;
                    const pct = totalLangVersions > 0 ? Math.round((count / totalLangVersions) * 100) : 0;
                    return (
                      <div key={lang.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#172B3A]">{lang.label}</span>
                          <span className="text-[#64748B] tabular-nums">
                            {count} {count === 1 ? 'version' : 'versions'} · {pct}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#E2EEF4] overflow-hidden">
                          <div
                            className="lm-progress-bar h-full rounded-full bg-gradient-to-r from-[#1B7AC8] to-[#22B89A] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2.5 pt-4 border-t border-[#E3EEF4]">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                    Summary Depth
                  </p>
                  <div className="flex items-center justify-between text-xs text-[#172B3A] tabular-nums">
                    <span>Short · {stats?.by_length.short ?? 0}</span>
                    <span>Detailed · {stats?.by_length.detailed ?? 0}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#E2EEF4] overflow-hidden flex">
                    <div
                      className="lm-progress-bar h-full bg-gradient-to-r from-[#22B89A] to-[#1E8ED6] transition-all duration-300"
                      style={{
                        width: `${
                          totalLengthCount > 0
                            ? Math.round(((stats?.by_length.short ?? 0) / totalLengthCount) * 100)
                            : 0
                        }%`,
                      }}
                    />
                    <div
                      className="lm-progress-bar h-full bg-gradient-to-r from-[#145FA6] to-[#1B7AC8] transition-all duration-300"
                      style={{
                        width: `${
                          totalLengthCount > 0
                            ? Math.round(((stats?.by_length.detailed ?? 0) / totalLengthCount) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                {stats && stats.top_subjects.length > 0 ? (
                  <div className="space-y-2.5 pt-4 border-t border-[#E3EEF4]">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      Top Subjects
                    </p>
                    <div className="space-y-2">
                      {stats.top_subjects.map((subj) => {
                        const pct = Math.round((subj.count / maxSubjectCount) * 100);
                        return (
                          <div key={subj.subject} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[#172B3A] truncate pr-3">{subj.subject}</span>
                              <span className="text-[#64748B] tabular-nums shrink-0">
                                {subj.count}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#E2EEF4] overflow-hidden">
                              <div
                                className="lm-progress-bar h-full rounded-full bg-gradient-to-r from-[#159CB0] to-[#22B89A] transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          <div className="lm-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-bold text-[#172B3A]">Recent Learning Activity</h2>
              <Clock className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
            </div>

            {loading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="lm-skeleton w-8 h-8 rounded-lg shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <div className="lm-skeleton h-3.5 w-3/4" />
                      <div className="lm-skeleton h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : !stats || stats.recent_activity.length === 0 ? (
              <p className="text-xs text-[#64748B] leading-relaxed">
                No activity recorded yet. Upload a lecture, generate a revision kit, or translate a
                classmate message to build your history.
              </p>
            ) : (
              <ul className="divide-y divide-[#E3EEF4]">
                {stats.recent_activity.map((activity) => {
                  const Icon = getActivityIcon(activity.type);
                  return (
                    <li key={activity.id}>
                      <Link
                        to={activity.href}
                        className="flex items-start gap-3 py-3 first:pt-0 last:pb-0 hover:bg-[#F4F9FC] -mx-2 px-2 rounded-xl transition-colors"
                      >
                        <span className="w-8 h-8 rounded-lg bg-[#EAF4FC] text-[#1B7AC8] flex items-center justify-center shrink-0 mt-0.5">
                          <Icon className="w-4 h-4" strokeWidth={1.8} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#172B3A] truncate">
                            {activity.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#64748B] truncate">
                            {activity.subtitle}
                          </p>
                        </div>
                        <span className="text-[11px] text-[#64748B] tabular-nums shrink-0 mt-0.5">
                          {formatRelativeTime(activity.timestamp)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
