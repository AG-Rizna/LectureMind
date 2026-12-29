import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  Copy,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Toast, { type ToastMessage } from '../components/Toast';
import {
  EXTRA_UNIVERSITY_PHRASES,
  type ExtraPhraseItem,
} from '../data/extraUniversityPhrases';

const SITUATIONS = ['Assignment', 'Notes', 'Doubt', 'Thanks', 'Lecturer', 'Everyday'] as const;
const SAVED_TAB = 'Custom / Saved';
const SAMPLE_MESSAGE = 'හෙට assignment එක submit කරන්නේ කීයටද?';

interface PhraseItem {
  id?: number | string;
  sinhala_phrase: string;
  tamil_meaning: string;
  tamil_pronunciation?: string;
  situation?: string;
  category?: string;
  is_custom?: boolean;
  created_at?: string;
}

interface TranslationHistoryItem {
  id: number | string;
  sinhala_input: string;
  tamil_meaning: string;
  suggested_sinhala_reply?: string;
  reply_tamil_pronunciation?: string;
}

function getSavedPhrasesStorageKey(userId?: number): string | null {
  return userId ? `lecturemind_saved_phrases_user_${userId}` : null;
}

function loadSavedPhrasesFromStorage(userId?: number): PhraseItem[] {
  const storageKey = getSavedPhrasesStorageKey(userId);
  if (!storageKey) return [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function CommunicationHelperPage() {
  const { user } = useAuth();
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const [messageInput, setMessageInput] = useState(SAMPLE_MESSAGE);
  const [translationResult, setTranslationResult] = useState<TranslationHistoryItem | null>(null);
  const [translating, setTranslating] = useState(false);

  const [activeSituation, setActiveSituation] = useState<string>('Assignment');
  const [phrases, setPhrases] = useState<PhraseItem[]>([]);
  const [loadingPhrases, setLoadingPhrases] = useState(true);

  const [savedPhrases, setSavedPhrases] = useState<PhraseItem[]>(() =>
    loadSavedPhrasesFromStorage(user?.id),
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [customSinhala, setCustomSinhala] = useState('');
  const [customTamil, setCustomTamil] = useState('');
  const [customPronunciation, setCustomPronunciation] = useState('');
  const [customCategory, setCustomCategory] = useState('Everyday');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerQuery, setDrawerQuery] = useState('');
  const [drawerCategory, setDrawerCategory] = useState('All');

  const [history, setHistory] = useState<TranslationHistoryItem[]>([]);
  const [copiedKey, setCopiedKey] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loadedUserIdRef = useRef<number | null>(user?.id ?? null);
  useEffect(() => {
    loadedUserIdRef.current = user?.id ?? null;
    setSavedPhrases(loadSavedPhrasesFromStorage(user?.id));
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || loadedUserIdRef.current !== user.id) return;
    const storageKey = getSavedPhrasesStorageKey(user.id);
    if (!storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(savedPhrases));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedPhrases, user?.id]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const savedSinhalaSet = useMemo(
    () => new Set(savedPhrases.map((p) => (p.sinhala_phrase || '').trim())),
    [savedPhrases],
  );

  const handleCopyText = async (text: string, key: string, label = 'Copied!') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setToast({ type: 'success', message: label });
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      setError('Could not copy text in this browser.');
    }
  };

  const handleUsePhraseInInput = (sinhalaText: string) => {
    if (!sinhalaText) return;
    setMessageInput(sinhalaText);
    setDrawerOpen(false);
    setToast({ type: 'success', message: 'Phrase added to Sinhala message box.' });
    if (inputRef.current) {
      inputRef.current.focus();
      inputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleToggleSavePhrase = (phraseObj: PhraseItem | ExtraPhraseItem) => {
    const si = (phraseObj.sinhala_phrase || '').trim();
    if (!si) return;
    if (savedSinhalaSet.has(si)) {
      setSavedPhrases((prev) => prev.filter((p) => (p.sinhala_phrase || '').trim() !== si));
      setToast({ type: 'success', message: 'Removed from Custom / Saved.' });
      return;
    }
    const newItem: PhraseItem = {
      id: `saved-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sinhala_phrase: si,
      tamil_meaning: (phraseObj.tamil_meaning || '').trim(),
      tamil_pronunciation: (phraseObj.tamil_pronunciation || '').trim(),
      category:
        ('category' in phraseObj ? phraseObj.category : undefined) ||
        ('situation' in phraseObj ? phraseObj.situation : undefined) ||
        activeSituation ||
        'Custom',
      created_at: new Date().toISOString(),
    };
    setSavedPhrases((prev) => [newItem, ...prev]);
    setToast({ type: 'success', message: 'Saved to Custom / Saved tab.' });
  };

  const handleDeleteSavedPhrase = (id?: number | string) => {
    setSavedPhrases((prev) => prev.filter((p) => p.id !== id));
    setToast({ type: 'success', message: 'Saved phrase deleted.' });
  };

  const handleAddCustomPhrase = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const si = customSinhala.trim();
    const ta = customTamil.trim();
    if (!si || !ta) {
      setError('Please enter both the Sinhala text and Tamil meaning.');
      return;
    }
    const newItem: PhraseItem = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sinhala_phrase: si,
      tamil_meaning: ta,
      tamil_pronunciation: customPronunciation.trim(),
      category: customCategory || 'Custom',
      is_custom: true,
      created_at: new Date().toISOString(),
    };
    setSavedPhrases((prev) => [newItem, ...prev]);
    setCustomSinhala('');
    setCustomTamil('');
    setCustomPronunciation('');
    setShowAddForm(false);
    setToast({ type: 'success', message: 'Custom phrase saved!' });
  };

  const loadPhrases = async (situation: string) => {
    setLoadingPhrases(true);
    try {
      const { data } = await api.get('/helper/phrases', {
        params: { situation },
      });
      setPhrases(data.phrases || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load situation phrases.'));
    } finally {
      setLoadingPhrases(false);
    }
  };

  const loadHistory = async () => {
    try {
      const { data } = await api.get('/helper/history');
      setHistory(data.items || []);
    } catch {
      // Non-critical
    }
  };

  useEffect(() => {
    if (activeSituation !== SAVED_TAB) {
      loadPhrases(activeSituation);
    }
  }, [activeSituation]);

  useEffect(() => {
    loadHistory();
  }, []);

  const handleTranslate = async (e?: FormEvent) => {
    e?.preventDefault();
    setError('');
    const text = messageInput.trim();
    if (!text) {
      setError('Please enter a Sinhala message to translate.');
      return;
    }
    setTranslating(true);
    try {
      const { data } = await api.post('/helper/translate', {
        sinhala_message: text,
      });
      setTranslationResult(data);
      loadHistory();
    } catch (err) {
      setError(getErrorMessage(err, 'Translation failed. Please try again.'));
    } finally {
      setTranslating(false);
    }
  };

  const handleClear = () => {
    setMessageInput('');
    setTranslationResult(null);
    setError('');
  };

  const filteredDrawerPhrases = useMemo(() => {
    const q = drawerQuery.trim().toLowerCase();
    return EXTRA_UNIVERSITY_PHRASES.filter((item) => {
      const matchCategory = drawerCategory === 'All' || item.category === drawerCategory;
      if (!matchCategory) return false;
      if (!q) return true;
      return (
        item.sinhala_phrase.toLowerCase().includes(q) ||
        item.tamil_meaning.toLowerCase().includes(q) ||
        item.tamil_pronunciation.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [drawerQuery, drawerCategory]);

  const openMorePhrasesDrawer = () => {
    setDrawerCategory(
      (SITUATIONS as readonly string[]).includes(activeSituation) ? activeSituation : 'All',
    );
    setDrawerQuery('');
    setDrawerOpen(true);
  };

  return (
    <div className="min-w-0">
      <header className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1B7AC8]">
          Campus Language Bridge
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#172B3A]">
          Sinhala Communication Helper
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Understand Sinhala messages in Tamil and learn natural campus phrases with Tamil-script
          pronunciation.
        </p>
      </header>

      {error && (
        <div
          className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 space-y-4 min-w-0">
          <div className="lm-card rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-[#172B3A]">Understand a Sinhala message</h2>
            <form onSubmit={handleTranslate} className="space-y-3.5">
              <div>
                <label
                  htmlFor="sinhala-msg"
                  className="block text-xs font-semibold text-[#172B3A] mb-1.5"
                >
                  Sinhala message from classmate or lecturer
                </label>
                <textarea
                  ref={inputRef}
                  id="sinhala-msg"
                  rows={3}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Paste or type a Sinhala message..."
                  className="lm-input px-3.5 py-3 leading-[1.7] font-sinhala"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  disabled={translating}
                  className="lm-btn-primary px-4 py-2.5 rounded-xl disabled:opacity-60 text-xs sm:text-sm inline-flex items-center gap-2 min-h-[42px]"
                >
                  {translating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{translating ? 'Translating...' : 'Translate to Tamil'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="lm-btn-secondary px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium min-h-[42px]"
                >
                  Clear
                </button>
              </div>
            </form>
          </div>

          {translationResult && (
            <div className="space-y-4">
              <div className="lm-card rounded-2xl p-5 border-[#BCEEE7]">
                <p className="text-xs font-bold uppercase tracking-wider text-[#1B7AC8] mb-2">
                  Tamil Translation
                </p>
                <p className="text-sm sm:text-base font-semibold text-[#172B3A] leading-[1.75] break-words font-tamil">
                  {translationResult.tamil_meaning}
                </p>
              </div>

              {translationResult.suggested_sinhala_reply && (
                <div className="lm-card rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#1B7AC8]">
                      Suggested Sinhala Reply
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          translationResult.suggested_sinhala_reply || '',
                          'reply',
                          'Copied!',
                        )
                      }
                      className="lm-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium shrink-0"
                    >
                      {copiedKey === 'reply' ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3 text-[#1B7AC8]" />
                      )}
                      <span>{copiedKey === 'reply' ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="text-sm sm:text-[15px] font-semibold text-[#172B3A] leading-[1.75] break-words font-sinhala">
                    {translationResult.suggested_sinhala_reply}
                  </p>
                  {translationResult.reply_tamil_pronunciation && (
                    <div className="bg-[#F4F9FC] border border-[#E2EDF4] rounded-xl px-3 py-2 flex items-start gap-2">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#EBF5FB] text-[#1B7AC8] shrink-0 mt-0.5">
                        SAY
                      </span>
                      <p className="text-xs text-[#172B3A] leading-[1.7] break-words min-w-0 font-tamil">
                        {translationResult.reply_tamil_pronunciation}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {history.length > 0 && (
            <div className="lm-card rounded-2xl p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-3">
                Recent translations
              </p>
              <div className="divide-y divide-[#E3EEF4] max-h-56 overflow-y-auto pr-1">
                {history.slice(0, 5).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMessageInput(item.sinhala_input);
                      setTranslationResult(item);
                    }}
                    className="w-full text-left py-2.5 px-2 -mx-2 rounded-lg hover:bg-[#F4F9FC] transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#172B3A] truncate font-sinhala">
                      {item.sinhala_input}
                    </p>
                    <p className="text-xs text-[#64748B] truncate mt-0.5 font-tamil">
                      {item.tamil_meaning}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 lm-card rounded-2xl p-4 sm:p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#172B3A]">Situation phrases</h2>
              <p className="text-xs text-[#64748B]">
                Tap any phrase to load it into the translator
              </p>
            </div>
            <button
              type="button"
              onClick={openMorePhrasesDrawer}
              className="lm-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold shrink-0 min-h-[38px]"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#1B7AC8]" />
              <span>More phrases</span>
            </button>
          </div>

          <div
            className="flex flex-wrap gap-1 rounded-xl bg-[#EAF3F9] p-1 border border-[#CFE2EC]"
            role="tablist"
            aria-label="Phrase categories"
          >
            {SITUATIONS.map((sit) => {
              const active = activeSituation === sit;
              return (
                <button
                  key={sit}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveSituation(sit)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    active ? 'lm-segment-active' : 'lm-segment-inactive'
                  }`}
                >
                  {sit}
                </button>
              );
            })}
            <button
              type="button"
              role="tab"
              aria-selected={activeSituation === SAVED_TAB}
              onClick={() => setActiveSituation(SAVED_TAB)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all tabular-nums ${
                activeSituation === SAVED_TAB ? 'lm-segment-active' : 'lm-segment-inactive'
              }`}
            >
              <Bookmark className="w-3 h-3" />
              <span>{SAVED_TAB}</span>
              <span className="text-[11px] opacity-80">({savedPhrases.length})</span>
            </button>
          </div>

          {activeSituation === SAVED_TAB ? (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#64748B]">
                  Stored privately in your browser for quick access.
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddForm((prev) => !prev)}
                  className="lm-btn-primary inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs shrink-0 min-h-[38px]"
                >
                  {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>{showAddForm ? 'Cancel' : 'Add custom phrase'}</span>
                </button>
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleAddCustomPhrase}
                  className="rounded-xl bg-[#F4F9FC] border border-[#D6E6EE] p-4 space-y-3"
                >
                  <div>
                    <label
                      htmlFor="custom-sinhala"
                      className="block text-xs font-semibold text-[#172B3A] mb-1"
                    >
                      Sinhala text *
                    </label>
                    <input
                      id="custom-sinhala"
                      type="text"
                      value={customSinhala}
                      onChange={(e) => setCustomSinhala(e.target.value)}
                      placeholder="e.g., අපි library එකේ හම්බවෙමුද?"
                      className="lm-input px-3 py-2 text-xs sm:text-sm font-sinhala"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-tamil"
                      className="block text-xs font-semibold text-[#172B3A] mb-1"
                    >
                      Tamil meaning *
                    </label>
                    <input
                      id="custom-tamil"
                      type="text"
                      value={customTamil}
                      onChange={(e) => setCustomTamil(e.target.value)}
                      placeholder="e.g., நாம் நூலகத்தில் சந்திக்கலாமா?"
                      className="lm-input px-3 py-2 text-xs sm:text-sm font-tamil"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="custom-pron"
                        className="block text-xs font-semibold text-[#172B3A] mb-1"
                      >
                        Tamil pronunciation (optional)
                      </label>
                      <input
                        id="custom-pron"
                        type="text"
                        value={customPronunciation}
                        onChange={(e) => setCustomPronunciation(e.target.value)}
                        placeholder="e.g., அபி library எகே ஹம்பவெமுத?"
                        className="lm-input px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="custom-cat"
                        className="block text-xs font-semibold text-[#172B3A] mb-1"
                      >
                        Category (optional)
                      </label>
                      <select
                        id="custom-cat"
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        className="lm-input px-3 py-2 text-xs"
                      >
                        {[...SITUATIONS, 'Custom'].map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="lm-btn-primary w-full sm:w-auto px-4 py-2 rounded-xl text-xs min-h-[40px]"
                  >
                    Save phrase
                  </button>
                </form>
              )}

              {savedPhrases.length === 0 ? (
                <div className="rounded-xl bg-[#F4F9FC] border border-[#E2EDF4] p-6 text-center space-y-2.5">
                  <p className="text-sm font-semibold text-[#172B3A]">No saved phrases yet</p>
                  <p className="text-xs text-[#64748B] max-w-xs mx-auto leading-relaxed">
                    Bookmark phrases from any tab or the <strong>More phrases</strong> drawer, or
                    add your own custom phrase above.
                  </p>
                  <button
                    type="button"
                    onClick={openMorePhrasesDrawer}
                    className="lm-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#1B7AC8]" />
                    <span>Browse More phrases</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {savedPhrases.map((phrase) => (
                    <div
                      key={phrase.id}
                      onClick={() => handleUsePhraseInInput(phrase.sinhala_phrase)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleUsePhraseInInput(phrase.sinhala_phrase);
                        }
                      }}
                      className="rounded-xl border border-[#D6E6EE] bg-[#F6FAFC] p-3.5 sm:p-4 space-y-2 hover:border-[#22B89A] hover:bg-white hover:-translate-y-0.5 hover:shadow-[0_10px_22px_-16px_rgba(37, 124, 224,0.34)] transition-all duration-200 cursor-pointer min-w-0"
                    >
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="min-w-0 flex-1 space-y-0.5">
                          {phrase.category && (
                            <span className="block text-[11px] font-semibold text-[#1B7AC8]">
                              {phrase.category}
                            </span>
                          )}
                          <p className="text-sm font-semibold text-[#172B3A] leading-[1.7] break-words font-sinhala">
                            {phrase.sinhala_phrase}
                          </p>
                        </div>
                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyText(
                                phrase.sinhala_phrase,
                                `saved-${phrase.id}`,
                                'Copied!',
                              )
                            }
                            aria-label="Copy Sinhala phrase"
                            title="Copy Sinhala phrase"
                            className="lm-btn-secondary p-1.5 rounded-lg"
                          >
                            {copiedKey === `saved-${phrase.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-[#1B7AC8]" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSavedPhrase(phrase.id)}
                            aria-label="Delete saved phrase"
                            title="Delete saved phrase"
                            className="p-1.5 rounded-lg bg-white border border-[#D6E6EE] text-[#64748B] hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {phrase.tamil_pronunciation && (
                        <div className="flex items-start gap-2 min-w-0">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#EBF5FB] text-[#1B7AC8] shrink-0 mt-0.5">
                            SAY
                          </span>
                          <span className="text-xs text-[#172B3A] leading-[1.7] break-words min-w-0 font-tamil">
                            {phrase.tamil_pronunciation}
                          </span>
                        </div>
                      )}

                      <div className="flex items-start gap-2 min-w-0">
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 shrink-0 mt-0.5">
                          MEANS
                        </span>
                        <span className="text-xs text-[#172B3A] leading-[1.7] break-words min-w-0 font-tamil">
                          {phrase.tamil_meaning}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : loadingPhrases ? (
            <div className="py-10 flex flex-col items-center text-[#64748B]">
              <Loader2 className="w-5 h-5 animate-spin text-[#1B7AC8] mb-2" />
              <p className="text-xs">Loading {activeSituation} phrases...</p>
            </div>
          ) : phrases.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#64748B]">
              No phrases available for this situation yet.
            </p>
          ) : (
            <div className="space-y-3">
              {phrases.map((phrase, idx) => {
                const isSaved = savedSinhalaSet.has((phrase.sinhala_phrase || '').trim());
                const copyId = `phrase-${phrase.id || idx}`;
                return (
                  <div
                    key={`${phrase.id || idx}-${phrase.sinhala_phrase}`}
                    onClick={() => handleUsePhraseInInput(phrase.sinhala_phrase)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleUsePhraseInInput(phrase.sinhala_phrase);
                      }
                    }}
                    className="rounded-xl border border-[#D6E6EE] bg-[#F6FAFC] p-3.5 sm:p-4 space-y-2 hover:border-[#22B89A] hover:bg-white hover:-translate-y-0.5 hover:shadow-[0_10px_22px_-16px_rgba(37, 124, 224,0.34)] transition-all duration-200 cursor-pointer min-w-0"
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <p className="text-sm font-semibold text-[#172B3A] leading-[1.7] break-words min-w-0 flex-1 font-sinhala">
                        {phrase.sinhala_phrase}
                      </p>
                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleSavePhrase({
                              ...phrase,
                              category: activeSituation,
                            })
                          }
                          aria-label={isSaved ? 'Remove from saved phrases' : 'Save phrase'}
                          title={isSaved ? 'Saved' : 'Save phrase'}
                          className={`p-1.5 rounded-lg border transition-colors ${
                            isSaved
                              ? 'bg-[#EAF4FC] border-[#1B7AC8] text-[#1B7AC8]'
                              : 'lm-btn-secondary'
                          }`}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="w-3.5 h-3.5" />
                          ) : (
                            <Bookmark className="w-3.5 h-3.5 text-[#1B7AC8]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(phrase.sinhala_phrase, copyId, 'Copied!')
                          }
                          aria-label="Copy Sinhala phrase"
                          title="Copy Sinhala phrase"
                          className="lm-btn-secondary p-1.5 rounded-lg"
                        >
                          {copiedKey === copyId ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-[#1B7AC8]" />
                          )}
                        </button>
                      </div>
                    </div>

                    {phrase.tamil_pronunciation && (
                      <div className="flex items-start gap-2 min-w-0">
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#EBF5FB] text-[#1B7AC8] shrink-0 mt-0.5">
                          SAY
                        </span>
                        <span className="text-xs text-[#172B3A] leading-[1.7] break-words min-w-0 font-tamil">
                          {phrase.tamil_pronunciation}
                        </span>
                      </div>
                    )}

                    <div className="flex items-start gap-2 min-w-0">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 shrink-0 mt-0.5">
                        MEANS
                      </span>
                      <span className="text-xs text-[#172B3A] leading-[1.7] break-words min-w-0 font-tamil">
                        {phrase.tamil_meaning}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {drawerOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex justify-end bg-[#0E222E]/40 backdrop-blur-[2px] lm-fade-in"
            role="dialog"
            aria-modal="true"
            aria-label="More university phrases"
            onClick={() => setDrawerOpen(false)}
          >
            <div
              className="w-full max-w-lg h-full bg-[#F2F7FA] border-l border-[#D6E6EE] shadow-2xl flex flex-col lm-drawer-right"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-[#D6E6EE] bg-white flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-[#172B3A] flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#1B7AC8] shrink-0" />
                    <span>More University Phrases</span>
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Search, bookmark to Custom / Saved, or tap any card to translate
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close drawer"
                  className="lm-btn-secondary p-2 rounded-xl shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-5 py-3.5 border-b border-[#D6E6EE] space-y-3 bg-white/80">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={drawerQuery}
                    onChange={(e) => setDrawerQuery(e.target.value)}
                    placeholder="Search Sinhala, Tamil meaning, or category..."
                    aria-label="Search extra university phrases"
                    className="lm-input pl-10 pr-4 py-2 text-xs sm:text-sm"
                  />
                </div>
                <div className="flex flex-wrap gap-1 rounded-xl bg-[#EAF3F9] p-1 border border-[#CFE2EC]">
                  {['All', ...SITUATIONS].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setDrawerCategory(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                        drawerCategory === cat ? 'lm-segment-active' : 'lm-segment-inactive'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3">
                {filteredDrawerPhrases.length === 0 ? (
                  <div className="lm-card rounded-2xl p-8 text-center">
                    <p className="text-sm font-semibold text-[#172B3A]">No matching phrases</p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Try another search keyword or switch category to All.
                    </p>
                  </div>
                ) : (
                  filteredDrawerPhrases.map((phrase) => {
                    const isSaved = savedSinhalaSet.has(phrase.sinhala_phrase.trim());
                    const copyId = `drawer-${phrase.id}`;
                    return (
                      <div
                        key={phrase.id}
                        onClick={() => handleUsePhraseInInput(phrase.sinhala_phrase)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleUsePhraseInInput(phrase.sinhala_phrase);
                          }
                        }}
                        className="lm-card-interactive rounded-2xl p-4 space-y-2 cursor-pointer min-w-0"
                      >
                        <div className="flex items-start justify-between gap-2 min-w-0">
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <span className="block text-[11px] font-semibold text-[#1B7AC8]">
                              {phrase.category}
                            </span>
                            <p className="text-sm font-semibold text-[#172B3A] leading-[1.7] break-words font-sinhala">
                              {phrase.sinhala_phrase}
                            </p>
                          </div>
                          <div
                            className="flex items-center gap-1.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleSavePhrase(phrase)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                                isSaved
                                  ? 'bg-[#EAF4FC] border-[#1B7AC8] text-[#1B7AC8]'
                                  : 'lm-btn-secondary'
                              }`}
                            >
                              {isSaved ? (
                                <BookmarkCheck className="w-3.5 h-3.5" />
                              ) : (
                                <Bookmark className="w-3.5 h-3.5 text-[#1B7AC8]" />
                              )}
                              <span>{isSaved ? 'Saved' : 'Save'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(phrase.sinhala_phrase, copyId, 'Copied!')
                              }
                              aria-label="Copy Sinhala phrase"
                              title="Copy Sinhala phrase"
                              className="lm-btn-secondary p-1.5 rounded-lg"
                            >
                              {copiedKey === copyId ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5 text-[#1B7AC8]" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="flex items-start gap-2 min-w-0">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#EBF5FB] text-[#1B7AC8] shrink-0 mt-0.5">
                            SAY
                          </span>
                          <span className="text-xs text-[#172B3A] leading-[1.7] break-words min-w-0 font-tamil">
                            {phrase.tamil_pronunciation}
                          </span>
                        </div>

                        <div className="flex items-start gap-2 min-w-0">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 shrink-0 mt-0.5">
                            MEANS
                          </span>
                          <span className="text-xs text-[#172B3A] leading-[1.7] break-words min-w-0 font-tamil">
                            {phrase.tamil_meaning}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
