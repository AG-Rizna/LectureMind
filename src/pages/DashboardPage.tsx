import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookmarkCheck,
  BookOpen,
  Clock,
  FilePlus2,
  Loader2,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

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

export default function DashboardPage() {
  const { user } = useAuth();
  const [lectures, setLectures] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    setLectures([]);
    setLoading(true);
    api
      .get('/library')
      .then((res) => {
        if (!ignore) setLectures(res.data.items || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [user?.id]);

  const recentLectures = lectures.slice(0, 4);
  const firstName = (user?.full_name || '').trim().split(/\s+/)[0];

  return (
    <div className="space-y-7">
      <section className="glass-panel rounded-3xl p-6 sm:p-8 lg:p-10 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-[#22D3EE]/25 blur-[85px]"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#CFFAFE]/90 border border-[#06B6D4]/35 text-[#0E7490] text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5 text-[#0284C7]" />
              <span>AI Multilingual Study Workspace · Tamil · Sinhala · Simple English</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-tight heading-glow">
              {firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#164E63] leading-relaxed">
              Upload any lecture PDF, notes, or audio recording to generate clear summaries,
              bilingual technical glossaries, and instant MCQ &amp; flashcard revision kits.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/new-summary"
              className="btn-aqua px-5 py-3 rounded-xl text-sm inline-flex items-center gap-2"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Create New Summary</span>
            </Link>
            <Link
              to="/library"
              className="btn-glass px-5 py-3 rounded-xl text-sm font-medium inline-flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4 text-[#0284C7]" />
              <span>Revision Library</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#0E7490] px-1">
            Quick Access
          </h2>

          <Link to="/new-summary" className="block glass-panel-hover rounded-2xl p-5 group">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#06B6D4] to-[#0EA5E9] text-white flex items-center justify-center shrink-0 shadow-[0_4px_16px_rgba(6,182,212,0.3)]">
                  <FilePlus2 className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#082F49] group-hover:text-[#0284C7] transition-colors">
                    Create New Summary
                  </h3>
                  <p className="mt-1 text-xs text-[#164E63] leading-relaxed">
                    Upload PDF, Word, text, or audio lectures for Short or Topic-wise summaries
                    and Quick Revision kits.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#0284C7] shrink-0 mt-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          <Link to="/library" className="block glass-panel-hover rounded-2xl p-5 group">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#CFFAFE] to-[#BAE6FD] border border-[#06B6D4]/35 text-[#0284C7] flex items-center justify-center shrink-0">
                  <BookmarkCheck className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#082F49] group-hover:text-[#0284C7] transition-colors">
                    My Saved Summaries
                  </h3>
                  <p className="mt-1 text-xs text-[#164E63] leading-relaxed">
                    Browse, filter by Tamil/Sinhala/Simple English, and review saved glossaries and
                    MCQs anytime.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#0284C7] shrink-0 mt-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          <Link to="/helper" className="block glass-panel-hover rounded-2xl p-5 group">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#CCFBF1] to-[#CFFAFE] border border-[#06B6D4]/35 text-[#0F766E] flex items-center justify-center shrink-0">
                  <MessageSquareText className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#082F49] group-hover:text-[#0284C7] transition-colors">
                    Sinhala Communication Helper
                  </h3>
                  <p className="mt-1 text-xs text-[#164E63] leading-relaxed">
                    Translate Sinhala classmate messages into Tamil with suggested replies and
                    pronunciation guides.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#0284C7] shrink-0 mt-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#0E7490]">
              Recent Lectures
            </h2>
            <Link
              to="/library"
              className="text-xs font-semibold text-[#0284C7] hover:text-[#082F49] inline-flex items-center gap-1 transition-colors"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            {loading ? (
              <div className="py-12 flex flex-col items-center text-[#0E7490]">
                <Loader2 className="w-5 h-5 animate-spin text-[#06B6D4] mb-2" />
                <p className="text-xs">Loading recent lectures...</p>
              </div>
            ) : recentLectures.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#CFFAFE] border border-[#06B6D4]/30 text-[#0284C7] flex items-center justify-center mx-auto">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#082F49]">No lectures yet</p>
                  <p className="mt-1 text-xs text-[#164E63] max-w-sm mx-auto">
                    Upload your first lecture PDF or audio recording to see your recent summaries
                    appear here.
                  </p>
                </div>
                <Link
                  to="/new-summary"
                  className="btn-aqua inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>Upload first lecture</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {recentLectures.map((item) => {
                  const formattedDate = item.created_at
                    ? new Date(item.created_at).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : '';
                  return (
                    <Link
                      key={item.lecture_id}
                      to={`/summary/${item.summary_id}`}
                      className="block glass-inset rounded-xl p-4 hover:border-[#06B6D4]/60 hover:bg-white/90 transition-all group"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[#082F49] group-hover:text-[#0284C7] transition-colors truncate">
                            {item.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#0E7490]">
                            {item.subject || 'General Studies'}
                            {item.glossary_count > 0
                              ? ` · ${item.glossary_count} glossary terms`
                              : ''}
                          </p>
                        </div>
                        <span className="text-[11px] text-[#0E7490]/80 shrink-0">
                          {formattedDate}
                        </span>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {(item.languages || []).map((lang) => (
                            <span
                              key={lang}
                              className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#CFFAFE] text-[#0E7490] border border-[#06B6D4]/30"
                            >
                              {lang}
                            </span>
                          ))}
                          {item.is_saved_to_library && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              Saved
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-semibold text-[#0284C7] group-hover:translate-x-0.5 transition-transform">
                          Open →
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
