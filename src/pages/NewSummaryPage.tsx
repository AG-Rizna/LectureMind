import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  FileText,
  Loader2,
  Music,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { usePreferredLanguage } from '../hooks/usePreferredLanguage';
import { isSupportedLanguage, type SummaryLanguageId } from '../constants/languages';
import DisclaimerBanner from '../components/DisclaimerBanner';
import LanguageSelector from '../components/LanguageSelector';
import Toast, { type ToastMessage } from '../components/Toast';
import {
  extractLectureFileInBrowser,
  prepareImageForUpload,
} from '../utils/clientDocumentExtractor';
import { splitAudioFileForUpload } from '../utils/clientAudioSplitter';
import {
  AUDIO_ACCEPT_ATTR,
  getFileExtension,
  isAudioFile,
  isImageFile,
  isSupportedDocumentExt,
  LECTURE_ACCEPT_ATTR,
  SUPPORTED_UPLOAD_LABEL,
} from '../constants/fileTypes';

const SERVERLESS_SAFE_UPLOAD_BYTES = 3.5 * 1024 * 1024;
const MAX_LECTURE_CHARS = 150000;

interface EstimateResult {
  estimated_chunks: number;
  estimated_input_tokens: number;
  estimated_output_tokens: number;
  estimated_cost_usd: number;
}

interface SelectedFileMeta {
  name: string;
  size: number;
  ext: string;
  ocrPages: number;
}

export default function NewSummaryPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshProfile } = useAuth();
  const [preferredLanguage, setPreferredLanguage] = usePreferredLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const lectureTextRef = useRef<HTMLTextAreaElement>(null);
  const consumedPendingFileRef = useRef(false);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [lectureText, setLectureText] = useState('');
  const [summaryLanguage, setSummaryLanguage] = useState<SummaryLanguageId>(preferredLanguage);
  const [summaryLength, setSummaryLength] = useState('Detailed');
  const [includeGlossary, setIncludeGlossary] = useState(true);

  const [selectedFile, setSelectedFile] = useState<SelectedFileMeta | null>(null);
  const [audioFile, setAudioFile] = useState<string | null>(null);
  const [audioNote, setAudioNote] = useState('');
  const [audioStatus, setAudioStatus] = useState<'ok' | 'partial' | 'error'>('ok');
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [audioProgress, setAudioProgress] = useState('');
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [extracting, setExtracting] = useState(false);
  const [extractStatus, setExtractStatus] = useState('Extracting readable text from your document...');
  const [dragging, setDragging] = useState(false);
  const [estimate, setEstimate] = useState<EstimateResult | null>(null);
  const [generating, setGenerating] = useState(false);
  const [extractWarning, setExtractWarning] = useState('');
  const [lowTextBaseline, setLowTextBaseline] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const handleLanguageChange = (nextLang: string) => {
    if (isSupportedLanguage(nextLang)) {
      setSummaryLanguage(nextLang);
      setPreferredLanguage(nextLang);
    }
  };

  const segmentBtn = (active: boolean) =>
    `flex-1 min-w-[120px] px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-150 ${
      active ? 'lm-segment-active' : 'lm-segment-inactive'
    }`;

  const runCostEstimate = async (
    textOverride?: string,
    lengthOverride = summaryLength,
    glossaryOverride = includeGlossary,
  ) => {
    const content = (textOverride ?? lectureText).trim();
    if (content.length < 30) {
      setEstimate(null);
      return;
    }
    try {
      const { data } = await api.post('/summaries/estimate', {
        text: content,
        summary_length: lengthOverride.toLowerCase(),
        include_glossary: glossaryOverride,
      });
      setEstimate(data);
    } catch {
      // Non-blocking estimation failure
    }
  };

  useEffect(() => {
    if (lectureText.trim().length < 30) {
      setEstimate(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      void runCostEstimate(lectureText, summaryLength, includeGlossary);
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lectureText, summaryLength, includeGlossary]);

  const handleAudioSelect = async (file?: File) => {
    if (!file) return;
    setError('');
    if (!isAudioFile(file.name, file.type)) {
      setError(
        'Unsupported audio format. Supported formats: .mp3, .wav, .m4a, .ogg, .opus, .aac, .flac, .webm, .aiff, .mp4, .amr, .3gp.',
      );
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError('Audio file exceeds the 50 MB limit.');
      return;
    }
    setUploadingAudio(true);
    setAudioProgress('Preparing audio...');
    setUploadProgress(5);
    try {
      const chunks = await splitAudioFileForUpload(file, {
        onStatus: (msg) => setAudioProgress(msg),
      });

      const transcripts: string[] = [];
      let suggestedTitle = '';
      let lastMessage = '';
      let failedParts = 0;
      let stoppedForQuota = false;

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        if (i > 0) {
          await new Promise((r) => setTimeout(r, 1200));
        }
        setAudioProgress(
          chunks.length > 1
            ? `Transcribing part ${i + 1} of ${chunks.length}...`
            : 'Transcribing audio...',
        );
        setUploadProgress(Math.max(10, Math.round((i / chunks.length) * 100)));

        let transcribedChunk = false;
        for (let attempt = 0; attempt < 2; attempt++) {
          const formData = new FormData();
          formData.append('file', chunk);

          try {
            const { data } = await api.post('/lectures/audio-optional', formData, {
              headers: { 'Content-Type': 'multipart/form-data' },
              timeout: 120000,
            });
            if (!suggestedTitle && data.suggested_title) {
              suggestedTitle = data.suggested_title;
            }
            if (data.message) {
              lastMessage = data.message;
            }
            if (data.transcribed_text) {
              transcripts.push(String(data.transcribed_text).trim());
              transcribedChunk = true;
              break;
            }
            if (data.error_code === 'rate_limit' && attempt === 0) {
              setAudioProgress(
                chunks.length > 1
                  ? `Rate limited on part ${i + 1} of ${chunks.length}, retrying...`
                  : 'Rate limited briefly, retrying...',
              );
              await new Promise((r) => setTimeout(r, 4000));
              continue;
            }
            if (data.error_code === 'quota') {
              stoppedForQuota = true;
            }
            break;
          } catch (chunkErr) {
            lastMessage = getErrorMessage(chunkErr, 'Could not process audio clip.');
            if (/daily|per day/i.test(lastMessage)) {
              stoppedForQuota = true;
              break;
            }
            if (/rate limit|too many requests|429/i.test(lastMessage) && attempt === 0) {
              setAudioProgress(
                chunks.length > 1
                  ? `Rate limited on part ${i + 1} of ${chunks.length}, retrying...`
                  : 'Rate limited briefly, retrying...',
              );
              await new Promise((r) => setTimeout(r, 4000));
              continue;
            }
            break;
          }
        }

        if (!transcribedChunk) {
          failedParts += 1;
          if (stoppedForQuota) {
            break;
          }
        }

        setUploadProgress(Math.round(((i + 1) / chunks.length) * 100));
      }

      const combinedTranscript = transcripts.filter(Boolean).join('\n\n').trim();
      setAudioFile(file.name);

      if (!title.trim()) {
        const fallbackTitle =
          suggestedTitle ||
          file.name
            .replace(/\.[^.]+$/, '')
            .replace(/[_-]+/g, ' ')
            .trim();
        if (fallbackTitle) {
          setTitle(fallbackTitle);
        }
      }

      if (combinedTranscript) {
        setLectureText((prev) =>
          prev.trim()
            ? `${prev.trim()}\n\n--- Audio Transcription ---\n${combinedTranscript}`
            : combinedTranscript,
        );
        setExtractWarning('');
        setLowTextBaseline('');

        if (failedParts === 0) {
          const note =
            chunks.length > 1
              ? `Transcribed all ${chunks.length} parts successfully.`
              : lastMessage || 'Full audio transcribed successfully.';
          setAudioStatus('ok');
          setAudioNote(note);
          setToast({
            type: 'success',
            message:
              chunks.length > 1
                ? `Audio split into ${chunks.length} parts, transcribed, and added below.`
                : 'Full audio transcribed and added below.',
          });
        } else {
          const note = `Transcribed ${transcripts.length} of ${chunks.length} parts.${lastMessage ? ` ${lastMessage}` : ''}`;
          setAudioStatus('partial');
          setAudioNote(note);
          setError(note);
        }
      } else if (failedParts > 0 || stoppedForQuota) {
        const msg = lastMessage || 'Could not transcribe this audio file right now.';
        setAudioStatus('error');
        setAudioNote(msg);
        setError(msg);
      } else {
        setAudioStatus('ok');
        setAudioNote(lastMessage || 'Optional audio attached.');
        setToast({ type: 'success', message: 'Optional audio attached.' });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not process audio file.'));
    } finally {
      setUploadingAudio(false);
      setAudioProgress('');
      setUploadProgress(0);
      if (audioInputRef.current) audioInputRef.current.value = '';
    }
  };

  const handleFileExtract = async (file?: File) => {
    if (!file) return;
    setError('');
    const ext = getFileExtension(file.name);
    const isAudio = isAudioFile(file.name, file.type);
    const isImg = isImageFile(file.name, file.type);

    if (isAudio) {
      await handleAudioSelect(file);
      return;
    }
    if (!isImg && !isSupportedDocumentExt(ext)) {
      setError(
        'Unsupported file type. Upload PDF, Word (.docx, .doc), PowerPoint (.pptx), Excel (.xlsx), OpenDocument (.odt, .odp), RTF, HTML, Markdown, CSV, JSON, XML, TXT, images (PNG, JPG, WebP, GIF, BMP, TIFF, HEIC), or audio recordings.',
      );
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setError('File exceeds the 25 MB maximum upload size.');
      return;
    }

    setExtracting(true);
    setExtractStatus(
      isImg
        ? 'Preparing image and extracting text (OCR)...'
        : 'Extracting readable text from your document...',
    );
    setUploadProgress(10);
    try {
      let data: {
        filename: string;
        file_size_bytes: number;
        page_count: number;
        ocr_pages_used?: number;
        is_low_text?: boolean;
        warning?: string | null;
        extracted_text: string;
        suggested_title?: string;
      };

      if (isImg) {
        const prepared = await prepareImageForUpload(file);
        setExtractStatus('Extracting text from image (OCR)...');
        setUploadProgress(35);
        const formData = new FormData();
        formData.append('file', prepared);
        const res = await api.post('/lectures/extract', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 180000,
          onUploadProgress: (evt) => {
            if (evt.total) {
              setUploadProgress(Math.max(35, Math.round((evt.loaded * 100) / evt.total)));
            }
          },
        });
        data = res.data;
      } else if (ext !== 'doc') {
        try {
          data = await extractLectureFileInBrowser(file, setUploadProgress);
        } catch (browserErr) {
          const msg = browserErr instanceof Error ? browserErr.message : String(browserErr);
          const isUserContentError =
            /empty|no readable text|no extractable|scanned images|zero pages|does not match a valid|missing slides|missing worksheets/i.test(
              msg,
            );
          if (isUserContentError || file.size > SERVERLESS_SAFE_UPLOAD_BYTES) {
            throw new Error(
              isUserContentError
                ? msg
                : `Could not read this large file in your browser (${msg}). Please try a smaller file, export as text/DOCX, or paste the lecture text below.`,
            );
          }
          // Small file fallback to server extraction
          const formData = new FormData();
          formData.append('file', file);
          const res = await api.post('/lectures/extract', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 180000,
            onUploadProgress: (evt) => {
              if (evt.total) {
                setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
              }
            },
          });
          data = res.data;
        }
      } else {
        if (file.size > SERVERLESS_SAFE_UPLOAD_BYTES) {
          setError(
            'Legacy .doc files over 3.5 MB cannot be uploaded to the server. Please save the file as .docx or .pdf and try again.',
          );
          return;
        }
        const formData = new FormData();
        formData.append('file', file);
        const res = await api.post('/lectures/extract', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 180000,
          onUploadProgress: (evt) => {
            if (evt.total) {
              setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
            }
          },
        });
        data = res.data;
      }

      setSelectedFile({
        name: data.filename,
        size: data.file_size_bytes,
        ext: isImg ? 'image' : ext || 'txt',
        ocrPages: data.ocr_pages_used || 0,
      });
      setPageCount(data.page_count);
      setLectureText(data.extracted_text);
      if (!title.trim() && data.suggested_title) {
        setTitle(data.suggested_title);
      }
      if (data.extracted_text.length > MAX_LECTURE_CHARS) {
        setExtractWarning(
          `This document is very long (${data.extracted_text.length.toLocaleString()} characters). Summaries support up to ${MAX_LECTURE_CHARS.toLocaleString()} characters per request — please trim the text below to the chapters you want to summarize.`,
        );
        setLowTextBaseline('');
      } else if (data.is_low_text && data.warning) {
        setExtractWarning(data.warning);
        setLowTextBaseline(data.extracted_text || '');
      } else {
        setExtractWarning('');
        setLowTextBaseline('');
        const ocrNote =
          (data.ocr_pages_used || 0) > 0 ? ' via image OCR' : '';
        setToast({
          type: 'success',
          message: `Lecture text extracted${ocrNote}. Review below before generating.`,
        });
      }
      await runCostEstimate(data.extracted_text.slice(0, MAX_LECTURE_CHARS));
    } catch (err) {
      setExtractWarning('');
      setLowTextBaseline('');
      setError(getErrorMessage(err, 'Failed to extract text from the uploaded file.'));
    } finally {
      setExtracting(false);
      setExtractStatus('Extracting readable text from your document...');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    if (consumedPendingFileRef.current) return;
    const state = location.state as { pendingFile?: File } | null;
    if (state?.pendingFile instanceof File) {
      consumedPendingFileRef.current = true;
      const pending = state.pendingFile;
      navigate(location.pathname, { replace: true, state: null });
      void handleFileExtract(pending);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const clearAudio = () => {
    setAudioFile(null);
    setAudioNote('');
    setAudioStatus('ok');
    if (audioInputRef.current) audioInputRef.current.value = '';
  };

  const clearUpload = () => {
    setSelectedFile(null);
    setPageCount(null);
    setUploadProgress(0);
    setExtractWarning('');
    setLowTextBaseline('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const content = lectureText.trim();
    const wordCount = content ? content.split(/\s+/).length : 0;
    if (content.length < 40 || wordCount < 12) {
      setError(
        'Please upload text-based lecture notes or paste at least 12 words of lecture content.',
      );
      lectureTextRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      lectureTextRef.current?.focus();
      return;
    }
    if (content.length > MAX_LECTURE_CHARS) {
      setError(
        `This lecture is too long for a single summary (${content.length.toLocaleString()} characters). Please trim it to under ${MAX_LECTURE_CHARS.toLocaleString()} characters (for example, one or two chapters at a time).`,
      );
      return;
    }
    if (
      extractWarning &&
      lowTextBaseline &&
      (content === lowTextBaseline.trim() || wordCount < 35)
    ) {
      setError(
        'Too little lecture text was extracted from this PDF (it may be scanned or image-based slides). Please paste the lecture text below or upload a text-based PDF/notes before generating.',
      );
      return;
    }

    setGenerating(true);
    try {
      const { data } = await api.post(
        '/summaries/generate',
        {
          title: title.trim() || 'Untitled Lecture',
          subject: subject.trim() || 'General Studies',
          source_language: 'Auto',
          summary_language: summaryLanguage,
          summary_length: summaryLength.toLowerCase(),
          include_glossary: includeGlossary,
          input_type: selectedFile ? selectedFile.ext || 'txt' : audioFile ? 'audio' : 'text',
          original_filename: selectedFile?.name || audioFile || null,
          file_size_bytes: selectedFile?.size || null,
          page_count: pageCount,
          content_text: content,
        },
        { timeout: 180000 },
      );
      await refreshProfile();
      navigate(`/summary/${data.summary_id}`, { state: { initialData: data } });
    } catch (err) {
      setError(getErrorMessage(err, 'Summary generation failed. Please try again.'));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div>
      <header className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1B7AC8]">
          AI Lecture Processor
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#172B3A]">
          New Summary
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Upload lecture PDFs, Word notes, slides, spreadsheets, images, text files, or audio
          recordings — source language is detected automatically.
        </p>
      </header>

      {error && (
        <div
          className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 lm-shake"
          role="alert"
        >
          {error}
        </div>
      )}

      {(extracting || uploadingAudio || generating) && (
        <div
          className="mb-5 lm-card rounded-2xl px-4 py-3.5 space-y-2.5 lm-fade-up"
          role="status"
          aria-live="polite"
        >
          <div className="flex flex-wrap items-center gap-3">
            <Loader2 className="w-4 h-4 animate-spin text-[#1B7AC8] shrink-0" />
            <span className="text-xs sm:text-sm font-medium text-[#172B3A]">
              {uploadingAudio
                ? audioProgress || 'Transcribing audio recording...'
                : extracting
                  ? extractStatus
                  : `Generating structured ${summaryLanguage} summary and revision glossary...`}
            </span>
            {uploadProgress > 0 && (extracting || uploadingAudio) && (
              <span className="ml-auto text-xs font-semibold text-[#1B7AC8] tabular-nums">
                {uploadProgress}%
              </span>
            )}
          </div>
          <div className="lm-indeterminate-track" aria-hidden="true">
            <div className="lm-indeterminate-bar" />
          </div>
        </div>
      )}

      <form onSubmit={handleGenerate} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="lm-card rounded-2xl p-5 sm:p-6">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void handleFileExtract(e.dataTransfer.files?.[0]);
              }}
              className={`group rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-all duration-200 ${
                dragging
                  ? 'lm-dropzone-active'
                  : 'border-[#9ED0E6] bg-gradient-to-b from-[#F4F9FC] to-[#ECF6FB] hover:border-[#159CB0] hover:shadow-[0_12px_28px_-18px_rgba(37, 124, 224,0.3)]'
              }`}
            >
              <div className="lm-icon-float lm-float-gentle w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1B7AC8] to-[#22B89A] text-white flex items-center justify-center mx-auto shadow-[0_8px_18px_-6px_rgba(37, 124, 224,0.42)]">
                <Upload className="w-5 h-5" strokeWidth={2} />
              </div>
              <p className="mt-3.5 text-sm font-semibold text-[#172B3A]">
                Drag and drop a lecture file here, or browse
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                {SUPPORTED_UPLOAD_LABEL}
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept={LECTURE_ACCEPT_ATTR}
                className="hidden"
                onChange={(e) => void handleFileExtract(e.target.files?.[0])}
              />
              <input
                ref={audioInputRef}
                type="file"
                accept={AUDIO_ACCEPT_ATTR}
                className="hidden"
                onChange={(e) => void handleAudioSelect(e.target.files?.[0])}
              />

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={extracting}
                  className="lm-btn-primary px-4 py-2.5 rounded-xl text-xs min-h-[42px]"
                >
                  {extracting ? 'Extracting...' : 'Choose file'}
                </button>
                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  disabled={uploadingAudio}
                  className="lm-btn-secondary px-4 py-2.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 min-h-[42px]"
                >
                  <Music className="w-3.5 h-3.5 text-[#1B7AC8]" />
                  <span>
                    {uploadingAudio ? audioProgress || 'Transcribing audio...' : 'Optional audio'}
                  </span>
                </button>
              </div>

              {(extracting || uploadingAudio) && uploadProgress > 0 && (
                <div className="mt-4 max-w-xs mx-auto">
                  <div className="h-1.5 rounded-full bg-[#D6E6EE] overflow-hidden">
                    <div
                      className="h-full bg-[#1B7AC8] transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {selectedFile && (
                <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#EAF4FC] border border-[#BCEEE7] text-xs text-[#172B3A] font-medium max-w-full">
                  <FileText className="w-3.5 h-3.5 text-[#1B7AC8] shrink-0" />
                  <span className="truncate">
                    {selectedFile.name}
                    {pageCount && selectedFile.ext !== 'image'
                      ? ` (${pageCount} ${
                          selectedFile.ext === 'pptx'
                            ? `slide${pageCount > 1 ? 's' : ''}`
                            : selectedFile.ext === 'xlsx'
                              ? `sheet${pageCount > 1 ? 's' : ''}`
                              : `page${pageCount > 1 ? 's' : ''}`
                        })`
                      : ''}
                    {selectedFile.ocrPages > 0 ? ' · OCR applied' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={clearUpload}
                    aria-label="Remove uploaded file"
                    className="text-[#64748B] hover:text-[#172B3A] transition-colors shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {audioFile && (
                <div
                  className={`mt-2.5 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium max-w-full ${
                    audioStatus === 'error'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : audioStatus === 'partial'
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}
                >
                  <Music className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {audioFile}: {audioNote}
                  </span>
                  <button
                    type="button"
                    onClick={clearAudio}
                    aria-label="Remove audio attachment"
                    className="opacity-75 hover:opacity-100 ml-1 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {extractWarning && (
              <div
                className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-[13px] text-amber-900 flex items-start gap-2.5"
                role="alert"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <p className="font-semibold">Limited text extracted</p>
                  <p className="mt-0.5 leading-relaxed">{extractWarning}</p>
                </div>
              </div>
            )}
          </div>

          <div className="lm-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="lecture-title"
                  className="block text-xs font-semibold text-[#172B3A] mb-1.5"
                >
                  Lecture title
                </label>
                <input
                  id="lecture-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Lecture 4: Normalization"
                  className="lm-input px-3.5 py-2.5"
                />
              </div>
              <div>
                <label
                  htmlFor="lecture-subject"
                  className="block text-xs font-semibold text-[#172B3A] mb-1.5"
                >
                  Subject / Course
                </label>
                <input
                  id="lecture-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., Database Systems"
                  className="lm-input px-3.5 py-2.5"
                />
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="lecture-text"
                  className="block text-xs font-semibold text-[#172B3A]"
                >
                  {selectedFile
                    ? 'Extracted lecture text preview (original language)'
                    : 'Or paste lecture text (any language)'}
                </label>
                {(() => {
                  const trimmed = lectureText.trim();
                  const wc = trimmed ? trimmed.split(/\s+/).length : 0;
                  const ready = trimmed.length >= 40 && wc >= 12;
                  return (
                    <span
                      className={`text-[11px] font-medium tabular-nums ${
                        ready ? 'text-[#1B7AC8]' : 'text-[#64748B]'
                      }`}
                    >
                      {wc > 0
                        ? ready
                          ? `${wc.toLocaleString()} words · ${lectureText.length.toLocaleString()} chars · Ready`
                          : `${wc} / 12 words min`
                        : 'Minimum 12 words'}
                    </span>
                  );
                })()}
              </div>
              <textarea
                ref={lectureTextRef}
                id="lecture-text"
                rows={8}
                value={lectureText}
                onChange={(e) => setLectureText(e.target.value)}
                onBlur={() => void runCostEstimate()}
                placeholder="Paste your lecture notes or transcript here..."
                className="lm-input px-3.5 py-3 resize-y leading-relaxed"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 lm-card rounded-2xl p-5 sm:p-6 space-y-5 lg:sticky lg:top-20">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E3EEF4]">
            <h2 className="text-base font-bold text-[#172B3A]">Summary settings</h2>
            <span className="text-xs text-[#64748B]">Auto-detect source</span>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="text-xs font-semibold text-[#172B3A]">Summary language</p>
              <span
                data-testid="selected-summary-language"
                className="text-xs font-semibold text-[#1B7AC8]"
              >
                {summaryLanguage}
              </span>
            </div>
            <LanguageSelector
              value={summaryLanguage}
              onChange={handleLanguageChange}
              fullWidth
              ariaLabel="Summary language"
            />
            <p className="mt-2 text-xs text-[#64748B] leading-relaxed">
              The summary will be written in{' '}
              <strong className="font-semibold text-[#172B3A]">{summaryLanguage}</strong>. Your
              extracted preview stays in its original language.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#172B3A] mb-2">Summary depth</p>
            <div
              className="inline-flex w-full items-center gap-1 rounded-xl bg-[#EAF3F9] p-1 border border-[#CFE2EC]"
              role="group"
              aria-label="Summary length"
            >
              {[
                { value: 'Short', label: 'Short · 5 points' },
                { value: 'Detailed', label: 'Detailed · Topic-wise' },
              ].map((opt) => {
                const isActive = summaryLength === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSummaryLength(opt.value)}
                    className={segmentBtn(isActive)}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer select-none lm-inset rounded-xl px-3.5 py-3 hover:border-[#22B89A] transition-colors">
            <button
              type="button"
              role="checkbox"
              aria-checked={includeGlossary}
              aria-label="Include technical glossary (EN · SI · TA)"
              onClick={() => setIncludeGlossary((prev) => !prev)}
              className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                includeGlossary
                  ? 'bg-[#1B7AC8] border-[#1B7AC8] text-white'
                  : 'bg-white border-[#CBD5E1]'
              }`}
            >
              {includeGlossary && <Check className="w-3 h-3 stroke-[3]" />}
            </button>
            <span className="text-xs sm:text-[13px] font-medium text-[#172B3A]">
              Include technical glossary (EN · SI · TA)
            </span>
          </label>

          {estimate && (
            <div className="lm-inset rounded-xl px-3.5 py-2.5 text-xs text-[#64748B] flex items-center justify-between tabular-nums">
              <span>
                Est. {estimate.estimated_chunks} chunk{estimate.estimated_chunks > 1 ? 's' : ''} ·{' '}
                ~{estimate.estimated_input_tokens} tokens
              </span>
              <span className="font-semibold text-[#172B3A]">
                ~${estimate.estimated_cost_usd.toFixed(5)}
              </span>
            </div>
          )}

          <DisclaimerBanner compact />

          <button
            type="submit"
            disabled={generating}
            className="w-full py-3 px-4 rounded-xl lm-btn-primary disabled:opacity-60 text-sm flex items-center justify-center gap-2 min-h-[46px]"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Wand2 className="w-4 h-4" />
            )}
            <span>
              {generating
                ? `Generating ${summaryLanguage} summary...`
                : `Generate ${summaryLanguage} summary`}
            </span>
          </button>
        </div>
      </form>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
