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
  Wand2,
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
    <div className="lm-card rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#172B3A]">Quick Revision Kit</h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Exam-focused MCQs, flip flashcards, and short questions in {activeLang}.
          </p>
        </div>

        {!revision && (
          <button
            type="button"
            disabled={loading}
            onClick={onGenerate}
            className="lm-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl disabled:opacity-60 text-xs min-h-[40px]"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Wand2 className="w-3.5 h-3.5" />
            )}
            <span>{loading ? 'Generating...' : 'Generate Quick Revision'}</span>
          </button>
        )}
      </div>

      {loading && !revision ? (
        <div className="py-6 space-y-3 text-[#64748B]">
          <div className="flex items-center gap-2 text-xs font-medium text-[#1B7AC8]">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span>Generating MCQs, flashcards, and short questions in {activeLang}...</span>
          </div>
          <div className="lm-indeterminate-track" aria-hidden="true">
            <div className="lm-indeterminate-bar" />
          </div>
        </div>
      ) : !revision ? (
        <div className="rounded-xl bg-[#F4F9FC] border border-[#E2EDF4] p-4 text-xs text-[#475569] leading-relaxed">
          Click <strong className="text-[#172B3A]">Generate Quick Revision</strong> to create
          lecture-grounded MCQs, flip flashcards, and short exam questions for fast revision.
        </div>
      ) : (
        <>
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#EAF3F9] p-1 border border-[#CFE2EC]"
            role="tablist"
            aria-label="Revision kit sections"
          >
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
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all tabular-nums ${
                    isActive ? 'lm-segment-active' : 'lm-segment-inactive'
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
                <div className="flex items-center justify-between bg-[#F4F9FC] border border-[#D6E6EE] rounded-xl px-3.5 py-2 text-xs tabular-nums">
                  <span className="font-semibold text-[#1B7AC8]">
                    Score: {correctCount}/{mcqs.length} ({answeredCount} answered)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedAnswers({})}
                    className="inline-flex items-center gap-1 text-[#1B7AC8] hover:text-[#172B3A] font-medium"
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
                  <div
                    key={qIdx}
                    className="rounded-xl border border-[#E2EDF4] bg-[#F6FAFC] p-4 space-y-2.5"
                  >
                    <p className="text-sm font-semibold text-[#172B3A] leading-[1.7]">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="space-y-2">
                      {q.options.map((opt, oIdx) => {
                        const isSelected = chosen === oIdx;
                        const isCorrect = oIdx === q.correct_index;
                        let optStyle =
                          'bg-white border-[#D6E9E9] text-[#172B3A] hover:border-[#1B7AC8] hover:bg-[#F4F9FC]';
                        if (hasAnswered) {
                          if (isCorrect) {
                            optStyle = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-medium';
                          } else if (isSelected) {
                            optStyle = 'bg-rose-50 border-rose-300 text-rose-900';
                          } else {
                            optStyle = 'bg-white/70 border-[#E5EFEF] text-[#64748B]';
                          }
                        }

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() =>
                              setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                            }
                            className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-[13px] transition-all duration-150 flex items-start justify-between gap-2 min-h-[42px] ${optStyle} ${
                              hasAnswered && (isSelected || isCorrect) ? 'lm-answer-pop' : ''
                            }`}
                          >
                            <span className="leading-[1.65]">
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
                      <p className="text-xs text-[#475569] bg-white border border-[#D6E6EE] rounded-lg px-3.5 py-2 leading-relaxed">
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
                    className={`text-left rounded-xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_22px_-16px_rgba(37, 124, 224,0.32)] min-h-[132px] flex flex-col justify-between ${
                      flipped
                        ? 'bg-gradient-to-br from-[#E2F6F6] to-[#EFFBFB] border-[#1B7AC8]'
                        : 'bg-[#F6FAFC] border-[#D6E6EE] hover:border-[#22B89A]'
                    }`}
                  >
                    <div key={`${idx}-${flipped ? 'back' : 'front'}`} className="lm-card-flip-in">
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#1B7AC8] mb-2 tabular-nums">
                        {flipped ? 'Answer' : `Card ${idx + 1} · Tap to flip`}
                      </span>
                      <p className="text-sm text-[#172B3A] leading-[1.7] font-medium">
                        {flipped ? card.back : card.front}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'short_questions' && (
            <div className="divide-y divide-[#E3EEF4] border border-[#E2EDF4] bg-[#F6FAFC] rounded-xl px-4">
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
                      <span className="text-sm font-semibold text-[#172B3A] group-hover:text-[#1B7AC8] transition-colors leading-[1.7]">
                        {idx + 1}. {sq.question}
                      </span>
                      <span className="text-[#64748B] group-hover:text-[#1B7AC8] mt-1 shrink-0 transition-colors">
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-xs sm:text-[13px] text-[#172B3A] bg-white border border-[#D6E6EE] rounded-lg p-3 leading-[1.75] lm-expand-in">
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
