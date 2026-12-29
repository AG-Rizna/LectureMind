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
      void fetchLibrary(query, languageFilter, savedOnly);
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
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B7AC8]">
            Study Archive
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#172B3A]">
            Revision Library
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Your lecture summaries and glossaries, searchable by topic, subject, and language.
          </p>
        </div>
        <Link
          to="/new-summary"
          className="sm:hidden lm-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs shrink-0 min-h-[42px]"
        >
          <Plus className="w-4 h-4" />
          <span>New summary</span>
        </Link>
      </header>

      <div className="lm-card rounded-2xl p-4 mb-6 flex flex-col xl:flex-row xl:items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics, summaries, or glossary terms..."
            aria-label="Search topics, summaries, or glossary terms"
            className="lm-input pl-10 pr-4 py-2.5"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#EAF3F9] p-1 border border-[#CFE2EC]"
            role="group"
            aria-label="Filter by language"
          >
            {LANGUAGE_FILTERS.map((lang) => {
              const active = languageFilter === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLanguageFilter(lang)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    active ? 'lm-segment-active' : 'lm-segment-inactive'
                  }`}
                >
                  {lang}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors min-h-[38px] ${
              savedOnly
                ? 'bg-[#EAF4FC] text-[#1B7AC8] border-[#1B7AC8]'
                : 'bg-white text-[#64748B] border-[#D6E6EE] hover:text-[#172B3A]'
            }`}
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span>Saved only</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800"
          role="alert"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex flex-col items-center text-[#64748B]">
          <Loader2 className="w-6 h-6 animate-spin text-[#1B7AC8] mb-2" />
          <p className="text-sm">Loading revision library...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="lm-card rounded-2xl p-10 text-center lm-fade-up">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1B7AC8] to-[#22B89A] text-white flex items-center justify-center mx-auto mb-3.5 shadow-[0_8px_18px_-6px_rgba(37, 124, 224,0.4)]">
            <BookOpen className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-[#172B3A]">
            {query || languageFilter !== 'All' || savedOnly
              ? 'No matching lectures found'
              : 'Your revision library is empty'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#64748B] max-w-md mx-auto">
            {query || languageFilter !== 'All' || savedOnly
              ? 'Try clearing your search or switching filters.'
              : 'Upload a lecture PDF or paste notes in New Summary to generate and save your first multilingual summary.'}
          </p>
          <Link
            to="/new-summary"
            className="mt-5 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl lm-btn-primary text-xs min-h-[42px]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create first summary</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item, idx) => {
            const formattedDate = item.created_at
              ? new Date(item.created_at).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : '';
            const languagesText = (item.languages?.length ? item.languages : ['Tamil']).join(', ');
            const metaLine = [
              item.subject || 'General Studies',
              item.glossary_count > 0 ? `${item.glossary_count} terms` : null,
            ]
              .filter(Boolean)
              .join(' · ');
            const isConfirming = confirmDeleteId === item.lecture_id;
            const staggerClass =
              idx % 3 === 0 ? 'lm-stagger-1' : idx % 3 === 1 ? 'lm-stagger-2' : 'lm-stagger-3';

            return (
              <div
                key={item.lecture_id}
                className={`lm-card-interactive lm-fade-up ${staggerClass} rounded-2xl p-5 flex flex-col justify-between group`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B] tabular-nums">
                    <span className="font-semibold text-[#1B7AC8] truncate">
                      {languagesText}
                      {item.is_saved_to_library ? ' · Saved' : ''}
                    </span>
                    <span className="shrink-0">{formattedDate}</span>
                  </div>

                  <h2 className="mt-3 text-base font-bold text-[#172B3A] group-hover:text-[#1B7AC8] transition-colors line-clamp-2">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-xs text-[#64748B]">{metaLine}</p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#E3EEF4] flex items-center justify-between gap-2">
                  <Link
                    to={`/summary/${item.summary_id}`}
                    className="text-xs font-semibold text-[#1B7AC8] hover:text-[#172B3A] transition-colors"
                  >
                    Open summary →
                  </Link>
                  {isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.lecture_id)}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold hover:bg-rose-700"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="lm-btn-secondary px-2.5 py-1 rounded-lg text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.lecture_id)}
                      aria-label={`Delete ${item.title}`}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-rose-600 hover:bg-rose-50 transition-colors"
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
