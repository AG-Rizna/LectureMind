import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Layers,
  ListChecks,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';

export interface QuickRevisionData {
  language: string;
  mcqs: Array<{
    question: string;
    options: string[];
    correct_index: number;
    explanation?: string | null;
  }>;
  flashcards: Array<{ front: string; back: string }>;
  short_questions: Array<{ question: string; answer: string }>;
}

const TABS = [
  { id: 'mcqs', label: 'MCQs', icon: ListChecks },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'short_questions', label: 'Short Q&A', icon: HelpCircle },
] as const;

export default function QuickRevisionCard({
  revision,
  activeLang,
  loading,
  onGenerate,
}: {
  revision?: QuickRevisionData;
  activeLang: string;
  loading: boolean;
  onGenerate: () => void;
}) {
  const [activeTab, setActiveTab] = useState<'mcqs' | 'flashcards' | 'short_questions'>('mcqs');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});
  const [openQuestions, setOpenQuestions] = useState<Record<number, boolean>>({});

  const mcqs = revision?.mcqs || [];
  const flashcards = revision?.flashcards || [];
  const shortQuestions = revision?.short_questions || [];

  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = mcqs.reduce(
    (acc, q, idx) => (selectedAnswers[idx] === q.correct_index ? acc + 1 : acc),
    0,
  );

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#082F49] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#0284C7]" />
            <span>Quick Revision Kit</span>
          </h2>
          <p className="text-xs text-[#0E7490] mt-0.5">
            Exam-focused MCQs, flip flashcards, and short questions in {activeLang}.
          </p>
        </div>

        {!revision && (
          <button
            type="button"
            disabled={loading}
            onClick={onGenerate}
            className="btn-aqua inline-flex items-center gap-1.5 px-4 py-2 rounded-xl disabled:opacity-60 text-xs"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{loading ? 'Generating...' : 'Generate Quick Revision'}</span>
          </button>
        )}
      </div>

      {loading && !revision ? (
        <div className="py-8 flex flex-col items-center text-[#0E7490]">
          <Loader2 className="w-5 h-5 animate-spin text-[#06B6D4] mb-2" />
          <p className="text-xs">
            Generating MCQs, flashcards, and short questions in {activeLang}...
          </p>
        </div>
      ) : !revision ? (
        <div className="glass-inset rounded-xl p-4 text-xs text-[#164E63] leading-relaxed">
          Click <strong className="text-[#0369A1]">Generate Quick Revision</strong> to create
          lecture-grounded MCQs, flip flashcards, and short exam questions for fast revision.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {TABS.map(({ id, label, icon: Icon }) => {
              const count =
                id === 'mcqs'
                  ? mcqs.length
                  : id === 'flashcards'
                    ? flashcards.length
                    : shortQuestions.length;
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs transition-all ${
                    isActive ? 'pill-active' : 'pill-inactive'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>
                    {label} ({count})
                  </span>
                </button>
              );
            })}
          </div>

          {activeTab === 'mcqs' && (
            <div className="space-y-4">
              {answeredCount > 0 && (
                <div className="flex items-center justify-between glass-inset rounded-xl px-3.5 py-2 text-xs">
                  <span className="font-semibold text-[#0369A1]">
                    Score: {correctCount}/{mcqs.length} ({answeredCount} answered)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedAnswers({})}
                    className="inline-flex items-center gap-1 text-[#0284C7] hover:text-[#082F49] font-medium"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>
              )}

              {mcqs.map((q, qIdx) => {
                const chosen = selectedAnswers[qIdx];
                const hasAnswered = chosen !== undefined;
                return (
                  <div key={qIdx} className="glass-inset rounded-2xl p-4 space-y-2.5">
                    <p className="text-sm font-semibold text-[#082F49] leading-relaxed">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="space-y-2">
                      {q.options.map((opt, oIdx) => {
                        const isSelected = chosen === oIdx;
                        const isCorrect = oIdx === q.correct_index;
                        let optStyle =
                          'bg-white/85 border-[#0EA5E9]/25 text-[#082F49] hover:border-[#06B6D4] hover:bg-white';
                        if (hasAnswered) {
                          if (isCorrect) {
                            optStyle = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-medium';
                          } else if (isSelected) {
                            optStyle = 'bg-rose-50 border-rose-400 text-rose-900';
                          } else {
                            optStyle = 'bg-white/50 border-[#0EA5E9]/15 text-[#0E7490]/75';
                          }
                        }

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() =>
                              setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                            }
                            className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-[13px] transition-all flex items-start justify-between gap-2 ${optStyle}`}
                          >
                            <span className="leading-relaxed">
                              <strong className="mr-1.5">{String.fromCharCode(65 + oIdx)}.</strong>
                              {opt}
                            </span>
                            {hasAnswered && isCorrect && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            )}
                            {hasAnswered && isSelected && !isCorrect && (
                              <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {hasAnswered && q.explanation && (
                      <p className="text-xs text-[#164E63] bg-white/85 border border-[#06B6D4]/25 rounded-xl px-3.5 py-2 leading-relaxed">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'flashcards' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {flashcards.map((card, idx) => {
                const flipped = !!flippedCards[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setFlippedCards((prev) => ({ ...prev, [idx]: !prev[idx] }))
                    }
                    className={`text-left rounded-2xl border p-4 transition-all duration-200 min-h-[130px] flex flex-col justify-between ${
                      flipped
                        ? 'bg-[#CFFAFE]/90 border-[#06B6D4] shadow-[0_6px_20px_rgba(6,182,212,0.18)]'
                        : 'glass-inset hover:border-[#06B6D4]/60 hover:bg-white/90'
                    }`}
                  >
                    <div>
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/90 border border-[#06B6D4]/30 text-[#0284C7] mb-2.5">
                        {flipped ? 'Answer' : `Card ${idx + 1} · Tap to flip`}
                      </span>
                      <p className="text-sm text-[#082F49] leading-relaxed font-medium">
                        {flipped ? card.back : card.front}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'short_questions' && (
            <div className="divide-y divide-[#0EA5E9]/15 glass-inset rounded-2xl px-4">
              {shortQuestions.map((sq, idx) => {
                const isOpen = !!openQuestions[idx];
                return (
                  <div key={idx} className="py-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenQuestions((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className="w-full text-left flex items-start justify-between gap-2 group"
                    >
                      <span className="text-sm font-semibold text-[#082F49] group-hover:text-[#0284C7] transition-colors leading-relaxed">
                        {idx + 1}. {sq.question}
                      </span>
                      <span className="text-[#0284C7] mt-0.5 shrink-0">
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-xs sm:text-[13px] text-[#082F49] bg-white/90 border border-[#06B6D4]/25 rounded-xl p-3 leading-relaxed">
                        {sq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
