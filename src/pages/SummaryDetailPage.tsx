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
import LanguageSelector from '../components/LanguageSelector';
import QuickRevisionCard, { type QuickRevisionData } from '../components/QuickRevisionCard';
import Toast, { type ToastMessage } from '../components/Toast';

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
        <strong key={idx} className="font-semibold text-[#172B3A]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[#E8F6F6] border border-[#B8ECEB] text-[13px] font-mono text-[#087F8C]"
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
    <div className="space-y-3.5 max-w-[68ch]">
      {blocks.map((block, idx) => {
        if (block.type === 'h2') {
          return (
            <h3
              key={idx}
              className="text-[15px] font-bold text-[#087F8C] pt-3 first:pt-0 tracking-tight border-b border-[#EAF3F3] pb-1.5"
            >
              {renderInlineFormatting(block.text)}
            </h3>
          );
        }
        if (block.type === 'h3') {
          return (
            <h4 key={idx} className="text-sm font-semibold text-[#172B3A] pt-2">
              {renderInlineFormatting(block.text)}
            </h4>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol
              key={idx}
              className="list-decimal pl-5 space-y-2 text-sm text-[#172B3A] leading-[1.75] marker:text-[#087F8C] marker:font-semibold"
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
              className="list-disc pl-5 space-y-2 text-sm text-[#172B3A] leading-[1.75] marker:text-[#45C6C8]"
            >
              {block.items.map((item, j) => (
                <li key={j}>{renderInlineFormatting(item)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="text-sm text-[#172B3A] leading-[1.75]">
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
      <div className="py-16 flex flex-col items-center justify-center text-[#64748B]">
        <Loader2 className="w-6 h-6 animate-spin text-[#087F8C] mb-2" />
        <p className="text-sm">Loading lecture summary...</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="lm-card rounded-2xl p-8 text-center">
        <p className="text-sm text-rose-700">{error}</p>
        <button
          type="button"
          onClick={() => navigate('/library')}
          className="mt-4 px-4 py-2 rounded-xl lm-btn-primary text-xs min-h-[40px]"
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
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#087F8C] mb-3 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to revision library</span>
      </Link>

      <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-5">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl lg:text-[28px] font-bold tracking-tight text-[#172B3A]">
            {data.subject ? `${data.subject} – ${data.title}` : data.title}
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-[#64748B] tabular-nums">
            Source: {data.source_language} · Active: {activeLang}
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
              className="lm-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium min-h-[38px]"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#087F8C]" />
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
            className="lm-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium min-h-[38px]"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-[#087F8C]" />
            <span>Evaluate</span>
          </button>
          {confirmDelete ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDeleteLecture}
                disabled={deleting}
                className="px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-60 min-h-[38px]"
              >
                {deleting ? 'Deleting...' : 'Confirm delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                className="lm-btn-secondary px-3 py-2 rounded-xl text-xs font-medium min-h-[38px]"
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
              className="p-2 rounded-xl bg-white border border-[#DCEEEE] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 text-[#64748B] transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3 mb-5">
        <LanguageSelector
          value={activeLang}
          onChange={handleLanguageSwitch}
          disabled={translating}
          ariaLabel="Summary language"
        />
        {translatingLang && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#087F8C]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Generating {translatingLang} version...
          </span>
        )}
      </div>

      {error && (
        <div
          className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="lm-card rounded-2xl p-5 sm:p-7 space-y-6">
            {translatingLang && !currentVersion ? (
              <div className="py-10 flex flex-col items-center text-[#64748B]">
                <Loader2 className="w-5 h-5 animate-spin text-[#087F8C] mb-2" />
                <p className="text-xs">Translating lecture summary to {translatingLang}...</p>
              </div>
            ) : currentVersion ? (
              <>
                <section>
                  <h2 className="text-base font-bold text-[#172B3A] mb-3">Summary</h2>
                  <StructuredSummaryContent text={currentVersion.summary_text} />
                </section>

                <section className="pt-5 border-t border-[#EAF3F3]">
                  <h2 className="text-base font-bold text-[#172B3A] mb-3.5">Key points</h2>
                  <ol className="space-y-3 max-w-[68ch]">
                    {(currentVersion.key_points || []).map((point, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="w-6 h-6 rounded-lg bg-[#E8F6F6] text-[#087F8C] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="text-sm text-[#172B3A] leading-[1.75]">
                          {renderInlineFormatting(point)}
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              </>
            ) : (
              <p className="text-sm text-[#64748B]">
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
            className={`w-full py-3 px-4 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 min-h-[46px] ${
              data.is_saved_to_library
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'lm-btn-primary'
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

        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <GlossaryCard terms={data.glossary || []} />
        </div>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
