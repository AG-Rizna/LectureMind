import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookmarkCheck,
  Check,
  ClipboardCheck,
  Copy,
  Loader2,
  Trash2,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import DisclaimerBanner from '../components/DisclaimerBanner';
import GlossaryCard, { type GlossaryItem } from '../components/GlossaryCard';
import QuickRevisionCard, { type QuickRevisionData } from '../components/QuickRevisionCard';
import Toast, { type ToastMessage } from '../components/Toast';

const LANGUAGES = ['Tamil', 'Sinhala', 'Simple English'] as const;

interface SummaryVersion {
  language: string;
  summary_text: string;
  key_points: string[];
}

export interface SummaryDetailData {
  summary_id: number;
  lecture_id: number;
  title: string;
  subject?: string;
  source_language: string;
  active_language: string;
  summary_length?: string;
  chunk_count?: number;
  is_saved_to_library?: boolean;
  created_at?: string;
  versions: Record<string, SummaryVersion>;
  quick_revisions?: Record<string, QuickRevisionData>;
  glossary?: GlossaryItem[];
}

function renderInlineFormatting(text: string) {
  if (!text) return null;
  const tokens = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#082F49]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[#ECFEFF] border border-[#06B6D4]/35 text-[13px] font-mono text-[#0369A1]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return token;
  });
}

type ContentBlock =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'ol'; items: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'p'; text: string };

function StructuredSummaryContent({ text }: { text?: string }) {
  if (!text) return null;
  const lines = String(text).replace(/\r\n/g, '\n').split('\n');
  const blocks: ContentBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i].trim();
    if (!raw) {
      i += 1;
      continue;
    }

    const h3Match = raw.match(/^#{3,4}\s+(.+)$/);
    if (h3Match) {
      blocks.push({ type: 'h3', text: h3Match[1].trim() });
      i += 1;
      continue;
    }

    const h2Match = raw.match(/^#{1,2}\s+(.+)$/);
    if (h2Match) {
      blocks.push({ type: 'h2', text: h2Match[1].trim() });
      i += 1;
      continue;
    }

    if (/^\d+\.\s+/.test(raw)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    if (/^[-*•]\s+/.test(raw)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: 'p', text: paraLines.join(' ') });
  }

  return (
    <div className="space-y-3">
      {blocks.map((block, idx) => {
        if (block.type === 'h2') {
          return (
            <h3
              key={idx}
              className="text-[15px] font-bold text-[#0369A1] pt-3 first:pt-0 tracking-tight border-b border-[#0EA5E9]/20 pb-1"
            >
              {renderInlineFormatting(block.text)}
            </h3>
          );
        }
        if (block.type === 'h3') {
          return (
            <h4 key={idx} className="text-sm font-semibold text-[#0284C7] pt-2">
              {renderInlineFormatting(block.text)}
            </h4>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol
              key={idx}
              className="list-decimal pl-5 space-y-1.5 text-sm text-[#082F49] leading-relaxed marker:text-[#0284C7] marker:font-semibold"
            >
              {block.items.map((item, j) => (
                <li key={j}>{renderInlineFormatting(item)}</li>
              ))}
            </ol>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul
              key={idx}
              className="list-disc pl-5 space-y-1.5 text-sm text-[#082F49] leading-relaxed marker:text-[#06B6D4]"
            >
              {block.items.map((item, j) => (
                <li key={j}>{renderInlineFormatting(item)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="text-sm text-[#082F49] leading-relaxed">
            {renderInlineFormatting(block.text)}
          </p>
        );
      })}
    </div>
  );
}

export default function SummaryDetailPage() {
  const { summaryId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const initialState = (location.state as { initialData?: SummaryDetailData } | null) || null;

  const [data, setData] = useState<SummaryDetailData | null>(initialState?.initialData || null);
  const [activeLang, setActiveLang] = useState<string>(
    initialState?.initialData?.active_language || 'Tamil',
  );
  const [loading, setLoading] = useState(!initialState?.initialData);
  const [translatingLang, setTranslatingLang] = useState<string | null>(null);
  const translating = Boolean(translatingLang);
  const [generatingRevision, setGeneratingRevision] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let ignore = false;
    const fetchSummary = async () => {
      if (data && String(data.summary_id) === String(summaryId)) return;
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/summaries/${summaryId}`);
        if (!ignore) {
          setData(res.data);
          setActiveLang(res.data.active_language || 'Tamil');
        }
      } catch (err) {
        if (!ignore) {
          setError(getErrorMessage(err, 'Could not load this lecture summary.'));
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    fetchSummary();
    return () => {
      ignore = true;
    };
  }, [summaryId]);

  const currentVersion = data?.versions?.[activeLang];
  const currentRevision = data?.quick_revisions?.[activeLang];

  const handleGenerateQuickRevision = async () => {
    if (!data) return;
    setGeneratingRevision(true);
    setError('');
    try {
      const res = await api.post(
        `/summaries/${data.summary_id}/quick-revision`,
        { target_language: activeLang },
        { timeout: 180000 },
      );
      setData((prev) =>
        prev
          ? {
              ...prev,
              quick_revisions: {
                ...(prev.quick_revisions || {}),
                [activeLang]: res.data,
              },
            }
          : prev,
      );
      setToast({ type: 'success', message: `Quick revision (${activeLang}) ready.` });
    } catch (err) {
      setError(getErrorMessage(err, `Failed to generate quick revision in ${activeLang}.`));
    } finally {
      setGeneratingRevision(false);
    }
  };

  const handleLanguageSwitch = async (lang: string) => {
    if (!data) return;
    if (data.versions?.[lang]) {
      setActiveLang(lang);
      setError('');
      return;
    }
    setTranslatingLang(lang);
    setError('');
    try {
      const res = await api.post(
        `/summaries/${data.summary_id}/translate`,
        { target_language: lang },
        { timeout: 180000 },
      );
      setData((prev) =>
        prev
          ? {
              ...prev,
              versions: {
                ...prev.versions,
                [lang]: res.data,
              },
            }
          : prev,
      );
      setActiveLang(lang);
      setToast({ type: 'success', message: `${lang} summary ready.` });
    } catch (err) {
      setError(getErrorMessage(err, `Failed to load ${lang} translation.`));
    } finally {
      setTranslatingLang(null);
    }
  };

  const handleSaveToLibrary = async () => {
    if (!data) return;
    setSaving(true);
    try {
      const res = await api.patch(`/summaries/${data.summary_id}/save`);
      setData((prev) =>
        prev ? { ...prev, is_saved_to_library: res.data.is_saved_to_library } : prev,
      );
      setToast({ type: 'success', message: 'Saved to your Revision Library.' });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save summary to library.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCopySummary = async () => {
    if (!currentVersion || !data) return;
    const pointsText = (currentVersion.key_points || [])
      .map((pt, idx) => `${idx + 1}. ${pt}`)
      .join('\n');
    const textToCopy = `${data.subject ? `${data.subject} – ` : ''}${data.title} (${activeLang})\n\nSummary:\n${currentVersion.summary_text}\n\nKey Points:\n${pointsText}`;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setToast({ type: 'success', message: `${activeLang} summary copied to clipboard.` });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy to clipboard in this browser.');
    }
  };

  const handleDeleteLecture = async () => {
    if (!data?.lecture_id) return;
    setDeleting(true);
    try {
      await api.delete(`/library/${data.lecture_id}`);
      navigate('/library', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete lecture.'));
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center text-[#0E7490]">
        <Loader2 className="w-6 h-6 animate-spin text-[#06B6D4] mb-2" />
        <p className="text-sm">Loading lecture summary...</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="glass-panel rounded-3xl p-8 text-center">
        <p className="text-sm text-rose-700">{error}</p>
        <button
          type="button"
          onClick={() => navigate('/library')}
          className="mt-4 px-4 py-2 rounded-xl btn-aqua text-xs"
        >
          Back to Revision Library
        </button>
      </div>
    );
  }

  if (!data) return null;

  const formattedDate = data.created_at
    ? new Date(data.created_at).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';

  return (
    <div>
      <Link
        to="/library"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E7490] hover:text-[#082F49] mb-3 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to revision library</span>
      </Link>

      {/* Top Header */}
      <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl sm:text-[28px] font-bold tracking-tight heading-glow">
            {data.subject ? `${data.subject} – ${data.title}` : data.title}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#0E7490]">
            Lecture: {data.source_language} · Summary: {activeLang}
            {data.summary_length
              ? ` · ${data.summary_length.charAt(0).toUpperCase()}${data.summary_length.slice(1)}`
              : ''}
            {data.chunk_count && data.chunk_count > 1
              ? ` · ${data.chunk_count} sections merged`
              : ''}
            {formattedDate ? ` · ${formattedDate}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {currentVersion && (
            <button
              type="button"
              onClick={handleCopySummary}
              className="btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#0284C7]" />
              )}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              navigate('/evaluation', {
                state: { lectureId: data.lecture_id, lectureTitle: data.title },
              })
            }
            className="btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-[#0284C7]" />
            <span>Evaluate</span>
          </button>
          {confirmDelete ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDeleteLecture}
                disabled={deleting}
                className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Confirm delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                className="btn-glass px-2.5 py-1.5 rounded-xl text-xs font-medium"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              disabled={deleting}
              title="Delete lecture"
              aria-label="Delete lecture"
              className="p-2 rounded-xl bg-white/80 border border-[#0EA5E9]/25 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 text-[#0E7490] transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Language Switcher Pills */}
      <div className="flex flex-wrap items-center gap-2 mb-5" role="group" aria-label="Summary language">
        {LANGUAGES.map((lang) => {
          const isActive = activeLang === lang;
          return (
            <button
              key={lang}
              type="button"
              aria-pressed={isActive}
              disabled={translating}
              onClick={() => handleLanguageSwitch(lang)}
              className={`px-4 py-1.5 rounded-full text-xs transition-all ${
                isActive ? 'pill-active' : 'pill-inactive'
              }`}
            >
              {lang}
            </button>
          );
        })}
        {translatingLang && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0284C7] ml-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Generating {translatingLang} version...
          </span>
        )}
      </div>

      {error && (
        <div
          className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-300 text-xs sm:text-sm text-rose-700"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-6">
            {translatingLang && !currentVersion ? (
              <div className="py-10 flex flex-col items-center text-[#0E7490]">
                <Loader2 className="w-5 h-5 animate-spin text-[#06B6D4] mb-2" />
                <p className="text-xs">Translating lecture summary to {translatingLang}...</p>
              </div>
            ) : currentVersion ? (
              <>
                <section>
                  <h2 className="text-base font-bold text-[#082F49] mb-3">Summary</h2>
                  <StructuredSummaryContent text={currentVersion.summary_text} />
                </section>

                <section className="pt-4 border-t border-[#0EA5E9]/20">
                  <h2 className="text-base font-bold text-[#082F49] mb-3.5">Key points</h2>
                  <ol className="space-y-3">
                    {(currentVersion.key_points || []).map((point, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#CFFAFE] to-[#BAE6FD] border border-[#06B6D4]/40 text-[#0369A1] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span className="text-sm text-[#082F49] leading-relaxed">
                          {renderInlineFormatting(point)}
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              </>
            ) : (
              <p className="text-sm text-[#0E7490]">
                Select a language above to generate or view its summary.
              </p>
            )}
          </div>

          <QuickRevisionCard
            revision={currentRevision}
            activeLang={activeLang}
            loading={generatingRevision}
            onGenerate={handleGenerateQuickRevision}
          />

          <DisclaimerBanner />

          <button
            type="button"
            onClick={handleSaveToLibrary}
            disabled={saving || !!data.is_saved_to_library}
            className={`w-full py-3 px-4 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
              data.is_saved_to_library
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                : 'btn-aqua'
            }`}
          >
            {data.is_saved_to_library && <BookmarkCheck className="w-4 h-4" />}
            <span>
              {data.is_saved_to_library
                ? 'Saved to library'
                : saving
                  ? 'Saving...'
                  : 'Save to library'}
            </span>
          </button>
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <GlossaryCard terms={data.glossary || []} />
        </div>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
