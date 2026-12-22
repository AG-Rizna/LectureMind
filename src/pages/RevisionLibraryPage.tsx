import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookmarkCheck, BookOpen, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import Toast, { type ToastMessage } from '../components/Toast';

const LANGUAGE_FILTERS = ['All', 'Tamil', 'Sinhala', 'Simple English'] as const;

interface LibraryItem {
  lecture_id: number;
  summary_id: number;
  title: string;
  subject?: string;
  languages?: string[];
  glossary_count: number;
  is_saved_to_library?: boolean;
  created_at?: string;
}

function getLangBadgeClass(lang: string): string {
  if (lang === 'Tamil') {
    return 'bg-[#CFFAFE] text-[#0E7490] border border-[#06B6D4]/35';
  }
  if (lang === 'Sinhala') {
    return 'bg-[#BAE6FD] text-[#0369A1] border border-[#0EA5E9]/35';
  }
  return 'bg-indigo-100 text-indigo-800 border border-indigo-200';
}

export default function RevisionLibraryPage() {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [query, setQuery] = useState('');
  const [languageFilter, setLanguageFilter] = useState<string>('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const fetchLibrary = async (searchText: string, lang: string, onlySaved: boolean) => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string | boolean> = {};
      if (searchText.trim()) params.q = searchText.trim();
      if (lang && lang !== 'All') params.language = lang;
      if (onlySaved) params.saved_only = true;
      const { data } = await api.get('/library', { params });
      setItems(data.items || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load your revision library.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLibrary(query, languageFilter, savedOnly);
    }, 220);
    return () => clearTimeout(timer);
  }, [query, languageFilter, savedOnly]);

  const handleDelete = async (lectureId: number) => {
    try {
      await api.delete(`/library/${lectureId}`);
      setItems((prev) => prev.filter((item) => item.lecture_id !== lectureId));
      setConfirmDeleteId(null);
      setToast({ type: 'success', message: 'Lecture deleted.' });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete lecture.'));
    }
  };

  return (
    <div>
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight heading-glow">
            Revision Library
          </h1>
          <p className="mt-1 text-sm text-[#164E63]">
            Your saved lecture summaries, searchable by subject, topic, and language.
          </p>
        </div>
        <Link
          to="/new-summary"
          className="btn-aqua inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New summary</span>
        </Link>
      </header>

      {/* Glass Search & Filter Bar */}
      <div className="glass-panel rounded-2xl p-4 mb-6 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-[#0284C7] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics, summaries, or glossary terms..."
            aria-label="Search topics, summaries, or glossary terms"
            className="glass-input pl-10 pr-4 py-2"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {LANGUAGE_FILTERS.map((lang) => {
            const active = languageFilter === lang;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguageFilter(lang)}
                className={`px-3.5 py-1.5 rounded-full text-xs transition-all ${
                  active ? 'pill-active' : 'pill-inactive'
                }`}
              >
                {lang}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSavedOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all ${
              savedOnly
                ? 'bg-emerald-100 text-emerald-800 border-emerald-400 shadow-sm'
                : 'pill-inactive'
            }`}
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span>Saved only</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-300 text-xs sm:text-sm text-rose-700"
          role="alert"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex flex-col items-center text-[#0E7490]">
          <Loader2 className="w-6 h-6 animate-spin text-[#06B6D4] mb-2" />
          <p className="text-sm">Loading revision library...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#CFFAFE] border border-[#06B6D4]/35 text-[#0284C7] flex items-center justify-center mx-auto mb-3.5">
            <BookOpen className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-[#082F49]">
            {query || languageFilter !== 'All' || savedOnly
              ? 'No matching lectures found'
              : 'Your revision library is empty'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#164E63] max-w-md mx-auto">
            {query || languageFilter !== 'All' || savedOnly
              ? 'Try clearing your search or switching filters.'
              : 'Upload a lecture PDF or paste notes in New Summary to generate and save your first multilingual summary.'}
          </p>
          <Link
            to="/new-summary"
            className="mt-5 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl btn-aqua text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create first summary</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => {
            const formattedDate = item.created_at
              ? new Date(item.created_at).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : '';
            const primaryLang = item.languages?.[0] || 'Tamil';
            const isConfirming = confirmDeleteId === item.lecture_id;
            return (
              <div
                key={item.lecture_id}
                className="glass-panel-hover rounded-2xl p-5 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(item.languages || [primaryLang]).map((lang) => (
                        <span
                          key={lang}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${getLangBadgeClass(
                            lang,
                          )}`}
                        >
                          {lang}
                        </span>
                      ))}
                      {item.is_saved_to_library && (
                        <span
                          title="Saved to revision library"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300"
                        >
                          <BookmarkCheck className="w-3 h-3" />
                          Saved
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[#0E7490]/85 shrink-0">{formattedDate}</span>
                  </div>

                  <h2 className="mt-3.5 text-base font-bold text-[#082F49] group-hover:text-[#0284C7] transition-colors line-clamp-2">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-xs text-[#0E7490]">
                    {item.subject || 'General Studies'}
                    {item.glossary_count > 0 ? ` · ${item.glossary_count} glossary terms` : ''}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#0EA5E9]/15 flex items-center justify-between gap-2">
                  <Link
                    to={`/summary/${item.summary_id}`}
                    className="text-xs font-semibold text-[#0284C7] hover:text-[#082F49] transition-colors"
                  >
                    Open summary →
                  </Link>
                  {isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.lecture_id)}
                        className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold hover:bg-rose-700"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="btn-glass px-2 py-1 rounded-lg text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.lecture_id)}
                      aria-label={`Delete ${item.title}`}
                      className="p-1.5 rounded-lg text-[#0E7490] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
