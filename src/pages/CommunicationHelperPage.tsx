import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Loader2,
  Plus,
  Search,
  Sparkles,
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
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight heading-glow">
          Sinhala Communication Helper
        </h1>
        <p className="mt-1 text-sm text-[#164E63]">
          Understand Sinhala messages in Tamil and learn natural campus phrases with Tamil-script
          pronunciation.
        </p>
      </header>

      {error && (
        <div
          className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-300 text-xs sm:text-sm text-rose-700"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Glass Translation Workspace */}
        <div className="lg:col-span-6 space-y-4 min-w-0">
          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-[#082F49]">Understand a Sinhala message</h2>
            <form onSubmit={handleTranslate} className="space-y-3.5">
              <div>
                <label
                  htmlFor="sinhala-msg"
                  className="block text-xs font-semibold text-[#0E7490] mb-1.5"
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
                  className="glass-input px-3.5 py-3 leading-relaxed"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  disabled={translating}
                  className="btn-aqua px-4 py-2.5 rounded-xl disabled:opacity-60 text-xs sm:text-sm inline-flex items-center gap-2"
                >
                  {translating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{translating ? 'Translating...' : 'Translate to Tamil'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="btn-glass px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium"
                >
                  Clear
                </button>
              </div>
            </form>
          </div>

          {translationResult && (
            <div className="space-y-4">
              <div className="glass-panel rounded-3xl p-5 border-[#06B6D4]/55 shadow-[0_6px_24px_rgba(6,182,212,0.16)]">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0284C7] mb-2">
                  Tamil Translation
                </p>
                <p className="text-sm sm:text-base font-semibold text-[#082F49] leading-relaxed break-words">
                  {translationResult.tamil_meaning}
                </p>
              </div>

              {translationResult.suggested_sinhala_reply && (
                <div className="glass-panel rounded-3xl p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#0284C7]">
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
                      className="btn-glass inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium shrink-0"
                    >
                      {copiedKey === 'reply' ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3 text-[#0284C7]" />
                      )}
                      <span>{copiedKey === 'reply' ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="text-sm sm:text-[15px] font-semibold text-[#082F49] leading-relaxed break-words">
                    {translationResult.suggested_sinhala_reply}
                  </p>
                  {translationResult.reply_tamil_pronunciation && (
                    <div className="glass-inset rounded-xl px-3 py-2 flex items-start gap-2">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#CCFBF1] text-[#0F766E] shrink-0 mt-0.5">
                        SAY
                      </span>
                      <p className="text-xs text-[#164E63] leading-relaxed break-words min-w-0">
                        {translationResult.reply_tamil_pronunciation}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {history.length > 0 && (
            <div className="glass-panel rounded-3xl p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0E7490] mb-3">
                Recent translations
              </p>
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {history.slice(0, 5).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMessageInput(item.sinhala_input);
                      setTranslationResult(item);
                    }}
                    className="w-full text-left p-3 rounded-xl glass-inset hover:border-[#06B6D4]/60 hover:bg-white/95 transition-all"
                  >
                    <p className="text-xs font-semibold text-[#082F49] truncate">
                      {item.sinhala_input}
                    </p>
                    <p className="text-xs text-[#0E7490] truncate mt-0.5">
                      {item.tamil_meaning}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Situation Phrases + Custom / Saved Tab */}
        <div className="lg:col-span-6 glass-panel rounded-3xl p-4 sm:p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#082F49]">Situation phrases</h2>
              <p className="text-[11px] text-[#0E7490]">
                Tap any phrase to auto-fill it into the translator
              </p>
            </div>
            <button
              type="button"
              onClick={openMorePhrasesDrawer}
              className="btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#0284C7]" />
              <span>More phrases</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Phrase categories">
            {SITUATIONS.map((sit) => {
              const active = activeSituation === sit;
              return (
                <button
                  key={sit}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveSituation(sit)}
                  className={`px-3 py-1.5 rounded-full text-xs transition-all ${
                    active ? 'pill-active' : 'pill-inactive'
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs transition-all ${
                activeSituation === SAVED_TAB ? 'pill-active' : 'pill-inactive'
              }`}
            >
              <Bookmark className="w-3 h-3" />
              <span>{SAVED_TAB}</span>
              <span
                className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold ${
                  activeSituation === SAVED_TAB
                    ? 'bg-white/25 text-white'
                    : 'bg-[#CFFAFE] text-[#0369A1]'
                }`}
              >
                {savedPhrases.length}
              </span>
            </button>
          </div>

          {activeSituation === SAVED_TAB ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#0E7490]">
                  Stored privately in your browser for quick access.
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddForm((prev) => !prev)}
                  className="btn-aqua inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs shrink-0"
                >
                  {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>{showAddForm ? 'Cancel' : 'Add custom phrase'}</span>
                </button>
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleAddCustomPhrase}
                  className="glass-inset rounded-2xl p-4 space-y-3 border-[#06B6D4]/45"
                >
                  <div>
                    <label
                      htmlFor="custom-sinhala"
                      className="block text-xs font-semibold text-[#0E7490] mb-1"
                    >
                      Sinhala text *
                    </label>
                    <input
                      id="custom-sinhala"
                      type="text"
                      value={customSinhala}
                      onChange={(e) => setCustomSinhala(e.target.value)}
                      placeholder="e.g., අපි library එකේ හම්බවෙමුද?"
                      className="glass-input px-3 py-2 text-xs sm:text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-tamil"
                      className="block text-xs font-semibold text-[#0E7490] mb-1"
                    >
                      Tamil meaning *
                    </label>
                    <input
                      id="custom-tamil"
                      type="text"
                      value={customTamil}
                      onChange={(e) => setCustomTamil(e.target.value)}
                      placeholder="e.g., நாம் நூலகத்தில் சந்திக்கலாமா?"
                      className="glass-input px-3 py-2 text-xs sm:text-sm"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="custom-pron"
                        className="block text-xs font-semibold text-[#0E7490] mb-1"
                      >
                        Tamil pronunciation (optional)
                      </label>
                      <input
                        id="custom-pron"
                        type="text"
                        value={customPronunciation}
                        onChange={(e) => setCustomPronunciation(e.target.value)}
                        placeholder="e.g., அபி library எகே ஹம்பவெமுத?"
                        className="glass-input px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="custom-cat"
                        className="block text-xs font-semibold text-[#0E7490] mb-1"
                      >
                        Category (optional)
                      </label>
                      <select
                        id="custom-cat"
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        className="glass-input px-3 py-2 text-xs"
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
                    className="btn-aqua w-full sm:w-auto px-4 py-2 rounded-xl text-xs"
                  >
                    Save phrase
                  </button>
                </form>
              )}

              {savedPhrases.length === 0 ? (
                <div className="glass-inset rounded-2xl p-6 text-center space-y-2.5">
                  <p className="text-sm font-semibold text-[#082F49]">No saved phrases yet</p>
                  <p className="text-xs text-[#0E7490] max-w-xs mx-auto leading-relaxed">
                    Bookmark phrases from any tab or the <strong>More phrases</strong> drawer, or
                    add your own custom phrase above.
                  </p>
                  <button
                    type="button"
                    onClick={openMorePhrasesDrawer}
                    className="btn-glass inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#0284C7]" />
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
                      className="glass-inset rounded-2xl p-3.5 sm:p-4 space-y-2.5 hover:border-[#06B6D4]/65 hover:bg-white/95 transition-all cursor-pointer min-w-0"
                    >
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="min-w-0 flex-1 space-y-1">
                          {phrase.category && (
                            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#CFFAFE] text-[#0E7490] border border-[#06B6D4]/30">
                              {phrase.category}
                            </span>
                          )}
                          <p className="text-sm font-semibold text-[#082F49] leading-relaxed break-words">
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
                            className="btn-glass p-1.5 rounded-lg"
                          >
                            {copiedKey === `saved-${phrase.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-[#0284C7]" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSavedPhrase(phrase.id)}
                            aria-label="Delete saved phrase"
                            title="Delete saved phrase"
                            className="p-1.5 rounded-lg bg-white/80 border border-[#0EA5E9]/25 text-[#0E7490] hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {phrase.tamil_pronunciation && (
                        <div className="flex items-start gap-2 min-w-0">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#CCFBF1] text-[#0F766E] shrink-0 mt-0.5">
                            SAY
                          </span>
                          <span className="text-xs text-[#082F49] leading-relaxed break-words min-w-0">
                            {phrase.tamil_pronunciation}
                          </span>
                        </div>
                      )}

                      <div className="flex items-start gap-2 min-w-0">
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 shrink-0 mt-0.5">
                          MEANS
                        </span>
                        <span className="text-xs text-[#082F49] leading-relaxed break-words min-w-0">
                          {phrase.tamil_meaning}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : loadingPhrases ? (
            <div className="py-10 flex flex-col items-center text-[#0E7490]">
              <Loader2 className="w-5 h-5 animate-spin text-[#06B6D4] mb-2" />
              <p className="text-xs">Loading {activeSituation} phrases...</p>
            </div>
          ) : phrases.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#0E7490]">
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
                    className="glass-inset rounded-2xl p-3.5 sm:p-4 space-y-2.5 hover:border-[#06B6D4]/65 hover:bg-white/95 transition-all cursor-pointer min-w-0"
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <p className="text-sm font-semibold text-[#082F49] leading-relaxed break-words min-w-0 flex-1">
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
                              ? 'bg-[#CFFAFE] border-[#06B6D4] text-[#0369A1]'
                              : 'btn-glass'
                          }`}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="w-3.5 h-3.5" />
                          ) : (
                            <Bookmark className="w-3.5 h-3.5 text-[#0284C7]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(phrase.sinhala_phrase, copyId, 'Copied!')
                          }
                          aria-label="Copy Sinhala phrase"
                          title="Copy Sinhala phrase"
                          className="btn-glass p-1.5 rounded-lg"
                        >
                          {copiedKey === copyId ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-[#0284C7]" />
                          )}
                        </button>
                      </div>
                    </div>

                    {phrase.tamil_pronunciation && (
                      <div className="flex items-start gap-2 min-w-0">
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#CCFBF1] text-[#0F766E] shrink-0 mt-0.5">
                          SAY
                        </span>
                        <span className="text-xs text-[#082F49] leading-relaxed break-words min-w-0">
                          {phrase.tamil_pronunciation}
                        </span>
                      </div>
                    )}

                    <div className="flex items-start gap-2 min-w-0">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 shrink-0 mt-0.5">
                        MEANS
                      </span>
                      <span className="text-xs text-[#082F49] leading-relaxed break-words min-w-0">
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

      {/* "More phrases" Slide-Over Drawer */}
      {drawerOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex justify-end bg-[#082F49]/35 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label="More university phrases"
            onClick={() => setDrawerOpen(false)}
          >
          <div
            className="w-full max-w-lg h-full bg-gradient-to-b from-[#ECFEFF] via-[#F0FDFF] to-[#E0F2FE] border-l border-[#06B6D4]/35 shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#0EA5E9]/20 bg-white/75 backdrop-blur-xl flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#082F49] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#0284C7] shrink-0" />
                  <span>More University Phrases</span>
                </h2>
                <p className="text-xs text-[#0E7490] mt-0.5">
                  Search, bookmark to Custom / Saved, or tap any card to translate
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close drawer"
                className="btn-glass p-2 rounded-xl shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3.5 border-b border-[#0EA5E9]/15 space-y-3 bg-white/55">
              <div className="relative">
                <Search className="w-4 h-4 text-[#0284C7] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={drawerQuery}
                  onChange={(e) => setDrawerQuery(e.target.value)}
                  placeholder="Search Sinhala, Tamil meaning, or category..."
                  aria-label="Search extra university phrases"
                  className="glass-input pl-10 pr-4 py-2 text-xs sm:text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['All', ...SITUATIONS].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setDrawerCategory(cat)}
                    className={`px-3 py-1 rounded-full text-[11px] transition-all ${
                      drawerCategory === cat ? 'pill-active' : 'pill-inactive'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3">
              {filteredDrawerPhrases.length === 0 ? (
                <div className="glass-panel rounded-2xl p-8 text-center">
                  <p className="text-sm font-semibold text-[#082F49]">No matching phrases</p>
                  <p className="mt-1 text-xs text-[#0E7490]">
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
                      className="glass-panel rounded-2xl p-4 space-y-2.5 hover:border-[#06B6D4]/65 transition-all cursor-pointer min-w-0"
                    >
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="min-w-0 flex-1 space-y-1">
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#CFFAFE] text-[#0E7490] border border-[#06B6D4]/30">
                            {phrase.category}
                          </span>
                          <p className="text-sm font-semibold text-[#082F49] leading-relaxed break-words">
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
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${
                              isSaved
                                ? 'bg-[#CFFAFE] border-[#06B6D4] text-[#0369A1]'
                                : 'btn-glass'
                            }`}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="w-3.5 h-3.5" />
                            ) : (
                              <Bookmark className="w-3.5 h-3.5 text-[#0284C7]" />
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
                            className="btn-glass p-1.5 rounded-lg"
                          >
                            {copiedKey === copyId ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-[#0284C7]" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-start gap-2 min-w-0">
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#CCFBF1] text-[#0F766E] shrink-0 mt-0.5">
                          SAY
                        </span>
                        <span className="text-xs text-[#082F49] leading-relaxed break-words min-w-0">
                          {phrase.tamil_pronunciation}
                        </span>
                      </div>

                      <div className="flex items-start gap-2 min-w-0">
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 shrink-0 mt-0.5">
                          MEANS
                        </span>
                        <span className="text-xs text-[#082F49] leading-relaxed break-words min-w-0">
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
