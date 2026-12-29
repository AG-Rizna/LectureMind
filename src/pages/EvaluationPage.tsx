import { useEffect, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { BarChart3, Download, Loader2 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import Toast, { type ToastMessage } from '../components/Toast';

const RATING_CRITERIA = [
  { key: 'accuracy_rating', label: 'Summary accuracy' },
  { key: 'clarity_rating', label: 'Summary clarity' },
  { key: 'completeness_rating', label: 'Summary completeness' },
  { key: 'usefulness_rating', label: 'Summary usefulness' },
  { key: 'translation_quality_rating', label: 'Translation quality (Sinhala/Tamil)' },
  { key: 'glossary_correctness_rating', label: 'Glossary correctness' },
  { key: 'helper_usefulness_rating', label: 'Communication Helper usefulness' },
] as const;

const SUS_ITEMS = [
  'I think that I would like to use LectureMind frequently.',
  'I found LectureMind unnecessarily complex.',
  'I thought LectureMind was easy to use.',
  'I think that I would need technical support to use LectureMind.',
  'I found the various functions in LectureMind well integrated.',
  'I thought there was too much inconsistency in LectureMind.',
  'I imagine most students would learn to use LectureMind very quickly.',
  'I found LectureMind very cumbersome to use.',
  'I felt very confident using LectureMind.',
  'I needed to learn a lot of things before I could get going with LectureMind.',
];

interface LectureOption {
  lecture_id: number;
  title: string;
  subject?: string;
}

interface EvaluationSummaryStats {
  total_responses: number;
  evaluator_breakdown?: Record<string, number>;
  average_sus_score?: number | null;
  averages?: Record<string, number | null>;
  baseline_averages?: Record<string, number | null>;
  reviewer_metrics?: {
    coverage_samples: number;
    error_samples: number;
    average_key_point_coverage_pct?: number | null;
    average_translation_error_count?: number | null;
  };
}

export default function EvaluationPage() {
  const location = useLocation();
  const initialState = (location.state as { lectureId?: number | string } | null) || null;

  const [tab, setTab] = useState<'submit' | 'results'>('submit');
  const [evaluatorType, setEvaluatorType] = useState<'student' | 'bilingual_reviewer'>('student');
  const [lectureId, setLectureId] = useState<string>(
    initialState?.lectureId ? String(initialState.lectureId) : '',
  );
  const [lectures, setLectures] = useState<LectureOption[]>([]);

  const [ratings, setRatings] = useState<Record<string, number>>({
    accuracy_rating: 4,
    clarity_rating: 4,
    completeness_rating: 4,
    usefulness_rating: 4,
    translation_quality_rating: 4,
    glossary_correctness_rating: 4,
    helper_usefulness_rating: 4,
  });

  const [susAnswers, setSusAnswers] = useState<number[]>(Array(10).fill(3));
  const [baselineScores, setBaselineScores] = useState<Record<string, number>>({
    version_1_lecturemind: 4,
    version_2_google_translate: 3,
    version_3_plain_ai: 3,
  });
  const [revealLabels, setRevealLabels] = useState(false);

  const [keyPointCoverage, setKeyPointCoverage] = useState('');
  const [translationErrorCount, setTranslationErrorCount] = useState('');
  const [comments, setComments] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [summaryStats, setSummaryStats] = useState<EvaluationSummaryStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    api
      .get('/library')
      .then((res) => setLectures(res.data.items || []))
      .catch(() => {});
  }, []);

  const loadStats = async () => {
    setLoadingStats(true);
    try {
      const { data } = await api.get('/evaluation/summary');
      setSummaryStats(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load evaluation results.'));
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    if (tab === 'results') {
      loadStats();
    }
  }, [tab]);

  const computeSusPreview = () => {
    let total = 0;
    susAnswers.forEach((val, idx) => {
      total += idx % 2 === 0 ? val - 1 : 5 - val;
    });
    return (total * 2.5).toFixed(1);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/evaluation/submit', {
        lecture_id: lectureId ? Number(lectureId) : null,
        evaluator_type: evaluatorType,
        ...ratings,
        sus_answers: susAnswers,
        baseline_comparison: {
          lecturemind: baselineScores.version_1_lecturemind,
          google_translate: baselineScores.version_2_google_translate,
          plain_ai: baselineScores.version_3_plain_ai,
        },
        key_point_coverage_pct: keyPointCoverage !== '' ? Number(keyPointCoverage) : null,
        translation_error_count:
          translationErrorCount !== '' ? Number(translationErrorCount) : null,
        comments: comments.trim() || null,
      });
      setToast({ type: 'success', message: 'Evaluation response recorded.' });
      setComments('');
      setTab('results');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to submit evaluation.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleExport = async (format: 'json' | 'csv' = 'json') => {
    try {
      const { data } = await api.get('/evaluation/export');
      if (format === 'csv') {
        const rows = (data.responses || []) as Array<Record<string, unknown>>;
        const headers = [
          'id',
          'evaluator_type',
          'lecture_id',
          'accuracy_rating',
          'clarity_rating',
          'completeness_rating',
          'usefulness_rating',
          'translation_quality_rating',
          'glossary_correctness_rating',
          'helper_usefulness_rating',
          'sus_score',
          'baseline_lecturemind',
          'baseline_google_translate',
          'baseline_plain_ai',
          'key_point_coverage_pct',
          'translation_error_count',
          'comments',
          'created_at',
        ];
        const escapeCell = (val: unknown) => {
          if (val === null || val === undefined) return '';
          const s = String(val).replace(/"/g, '""');
          return /[",\n]/.test(s) ? `"${s}"` : s;
        };
        const lines = [
          headers.join(','),
          ...rows.map((r) => {
            const baseline = (r.baseline_comparison as Record<string, unknown> | undefined) || {};
            return [
              r.id,
              r.evaluator_type,
              r.lecture_id,
              r.accuracy_rating,
              r.clarity_rating,
              r.completeness_rating,
              r.usefulness_rating,
              r.translation_quality_rating,
              r.glossary_correctness_rating,
              r.helper_usefulness_rating,
              r.sus_score,
              baseline.lecturemind ?? '',
              baseline.google_translate ?? '',
              baseline.plain_ai ?? '',
              r.key_point_coverage_pct,
              r.translation_error_count,
              r.comments,
              r.created_at,
            ]
              .map(escapeCell)
              .join(',');
          }),
        ];
        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'lecturemind_evaluation_results.csv';
        a.click();
        URL.revokeObjectURL(url);
        return;
      }

      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lecturemind_evaluation_results.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err, 'Export failed.'));
    }
  };

  const getSusGrade = (score?: number | null) => {
    if (score == null) return '';
    if (score >= 80.3) return 'Grade A (Excellent)';
    if (score >= 68) return 'Grade B (Good)';
    if (score >= 51) return 'Grade C (OK)';
    return 'Needs Improvement';
  };

  return (
    <div>
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B7AC8]">
            Academic Research
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#172B3A]">
            Student Evaluation &amp; Baseline Study
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Rate summary quality, complete the System Usability Scale (SUS), and compare blinded
            outputs.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-xl bg-[#EAF3F9] p-1 border border-[#CFE2EC] shrink-0 self-start sm:self-auto"
          role="tablist"
          aria-label="Evaluation views"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'submit'}
            onClick={() => setTab('submit')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              tab === 'submit' ? 'lm-segment-active' : 'lm-segment-inactive'
            }`}
          >
            Submit evaluation
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'results'}
            onClick={() => setTab('results')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              tab === 'results' ? 'lm-segment-active' : 'lm-segment-inactive'
            }`}
          >
            Collected results
          </button>
        </div>
      </header>

      {error && (
        <div
          className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800"
          role="alert"
        >
          {error}
        </div>
      )}

      {tab === 'submit' ? (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="lm-card rounded-2xl p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#172B3A] mb-2">
                Evaluator role
              </label>
              <div className="inline-flex flex-wrap gap-1 rounded-xl bg-[#EAF3F9] p-1 border border-[#CFE2EC]">
                {(
                  [
                    { id: 'student', label: 'Student participant' },
                    { id: 'bilingual_reviewer', label: 'Bilingual reviewer' },
                  ] as const
                ).map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setEvaluatorType(role.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      evaluatorType === role.id ? 'lm-segment-active' : 'lm-segment-inactive'
                    }`}
                  >
                    {role.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="eval-lecture"
                className="block text-xs font-semibold text-[#172B3A] mb-2"
              >
                Evaluated lecture (optional)
              </label>
              <select
                id="eval-lecture"
                value={lectureId}
                onChange={(e) => setLectureId(e.target.value)}
                className="lm-input px-3.5 py-2.5"
              >
                <option value="">General system evaluation</option>
                {lectures.map((lec) => (
                  <option key={lec.lecture_id} value={lec.lecture_id}>
                    {lec.title} ({lec.subject})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6 lm-card rounded-2xl p-5 sm:p-6 space-y-4">
              <h2 className="text-base font-bold text-[#172B3A]">
                1. Quality ratings (1 = Poor, 5 = Excellent)
              </h2>
              <div className="space-y-3">
                {RATING_CRITERIA.map((crit) => (
                  <div
                    key={crit.key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E3EEF4] last:border-0 last:pb-0"
                  >
                    <span className="text-xs sm:text-sm text-[#172B3A]">{crit.label}</span>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((score) => (
                        <button
                          key={score}
                          type="button"
                          onClick={() =>
                            setRatings((prev) => ({ ...prev, [crit.key]: score }))
                          }
                          className={`w-9 h-9 rounded-lg text-xs font-semibold transition-colors tabular-nums border ${
                            ratings[crit.key] === score
                              ? 'bg-[#1B7AC8] text-white border-[#1B7AC8]'
                              : 'bg-white text-[#64748B] border-[#D6E6EE] hover:border-[#1B7AC8] hover:text-[#172B3A]'
                          }`}
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 lm-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#172B3A]">
                  2. Blinded baseline comparison (1–5)
                </h2>
                <button
                  type="button"
                  onClick={() => setRevealLabels((p) => !p)}
                  className="text-xs font-semibold text-[#1B7AC8] hover:text-[#172B3A] transition-colors"
                >
                  {revealLabels ? 'Hide labels' : 'Reveal labels'}
                </button>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed">
                {revealLabels
                  ? 'Revealed mapping: (A) LectureMind structured summary + glossary, (B) Direct Google Translate, (C) Plain single-prompt AI summary.'
                  : 'Compare the three anonymized summary outputs side-by-side without knowing which system generated each version.'}
              </p>

              <div className="space-y-3">
                {[
                  {
                    key: 'version_1_lecturemind',
                    blinded: 'Sample Version A',
                    revealed: 'A: LectureMind Structured + Glossary',
                  },
                  {
                    key: 'version_2_google_translate',
                    blinded: 'Sample Version B',
                    revealed: 'B: Direct Google Translate Output',
                  },
                  {
                    key: 'version_3_plain_ai',
                    blinded: 'Sample Version C',
                    revealed: 'C: Plain Single-Prompt AI Summary',
                  },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-[#F6FAFC] border border-[#E2EDF4]"
                  >
                    <span className="text-xs sm:text-sm font-medium text-[#172B3A]">
                      {revealLabels ? item.revealed : item.blinded}
                    </span>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((score) => (
                        <button
                          key={score}
                          type="button"
                          onClick={() =>
                            setBaselineScores((prev) => ({
                              ...prev,
                              [item.key]: score,
                            }))
                          }
                          className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors tabular-nums border ${
                            baselineScores[item.key] === score
                              ? 'bg-[#1B7AC8] text-white border-[#1B7AC8]'
                              : 'bg-white text-[#64748B] border-[#D6E6EE] hover:border-[#1B7AC8] hover:text-[#172B3A]'
                          }`}
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {evaluatorType === 'bilingual_reviewer' && (
                <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="coverage-pct"
                      className="block text-xs font-semibold text-[#172B3A] mb-1"
                    >
                      Key-point coverage (%)
                    </label>
                    <input
                      id="coverage-pct"
                      type="number"
                      min="0"
                      max="100"
                      value={keyPointCoverage}
                      onChange={(e) => setKeyPointCoverage(e.target.value)}
                      placeholder="e.g., 90"
                      className="lm-input px-3 py-2"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="error-count"
                      className="block text-xs font-semibold text-[#172B3A] mb-1"
                    >
                      Translation error count
                    </label>
                    <input
                      id="error-count"
                      type="number"
                      min="0"
                      value={translationErrorCount}
                      onChange={(e) => setTranslationErrorCount(e.target.value)}
                      placeholder="e.g., 1"
                      className="lm-input px-3 py-2"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lm-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#172B3A]">
                3. System Usability Scale (SUS) — 1 (Strongly disagree) to 5 (Strongly agree)
              </h2>
              <span className="text-xs font-bold text-[#1B7AC8] tabular-nums">
                Preview SUS: {computeSusPreview()} / 100
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {SUS_ITEMS.map((stmt, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-[#F6FAFC] border border-[#E2EDF4] flex flex-col justify-between gap-2.5"
                >
                  <p className="text-xs text-[#172B3A] leading-relaxed">
                    <span className="font-semibold text-[#1B7AC8] mr-1 tabular-nums">
                      {idx + 1}.
                    </span>
                    {stmt}
                  </p>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() =>
                          setSusAnswers((prev) => prev.map((old, i) => (i === idx ? val : old)))
                        }
                        className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors tabular-nums border ${
                          susAnswers[idx] === val
                            ? 'bg-[#1B7AC8] text-white border-[#1B7AC8]'
                            : 'bg-white text-[#64748B] border-[#D6E6EE] hover:border-[#1B7AC8] hover:text-[#172B3A]'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label
                htmlFor="eval-comments"
                className="block text-xs font-semibold text-[#172B3A] mb-1.5"
              >
                Qualitative feedback / limitations observed
              </label>
              <textarea
                id="eval-comments"
                rows={3}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Note any translation inaccuracies, missing technical terms, or usability comments..."
                className="lm-input px-3.5 py-2.5"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl lm-btn-primary disabled:opacity-60 text-sm min-h-[44px]"
            >
              {submitting ? 'Submitting...' : 'Submit evaluation response'}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-5">
          {loadingStats ? (
            <div className="py-16 flex flex-col items-center text-[#64748B]">
              <Loader2 className="w-6 h-6 animate-spin text-[#1B7AC8] mb-2" />
              <p className="text-sm">Loading collected evaluation metrics...</p>
            </div>
          ) : !summaryStats || summaryStats.total_responses === 0 ? (
            <div className="lm-card rounded-2xl p-10 text-center">
              <BarChart3 className="w-8 h-8 text-[#1B7AC8] mx-auto mb-2.5" />
              <h2 className="text-base font-bold text-[#172B3A]">
                No evaluation responses collected yet
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#64748B]">
                Submitted student ratings, SUS scores, and baseline comparisons appear here once
                recorded.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="lm-card rounded-2xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                    Total responses
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#172B3A] tabular-nums">
                    {summaryStats.total_responses}
                  </p>
                  {summaryStats.evaluator_breakdown && (
                    <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                      {summaryStats.evaluator_breakdown.student || 0} student ·{' '}
                      {summaryStats.evaluator_breakdown.bilingual_reviewer || 0} reviewer
                    </p>
                  )}
                </div>
                <div className="lm-card rounded-2xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                    Mean SUS score
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#1B7AC8] tabular-nums">
                    {summaryStats.average_sus_score?.toFixed(1) ?? '—'}
                    <span className="text-xs font-medium text-[#64748B]"> / 100</span>
                  </p>
                  {summaryStats.average_sus_score != null && (
                    <p className="mt-1 text-xs font-semibold text-emerald-700">
                      {getSusGrade(summaryStats.average_sus_score)}
                    </p>
                  )}
                </div>
                <div className="lm-card rounded-2xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                    Avg. accuracy
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#172B3A] tabular-nums">
                    {summaryStats.averages?.accuracy_rating?.toFixed(2) ?? '—'} / 5
                  </p>
                </div>
                <div className="lm-card rounded-2xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                    Avg. translation
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#172B3A] tabular-nums">
                    {summaryStats.averages?.translation_quality_rating?.toFixed(2) ?? '—'} / 5
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-7 lm-card rounded-2xl p-5 sm:p-6 space-y-3.5">
                  <h2 className="text-base font-bold text-[#172B3A]">
                    Quality ratings breakdown (1–5)
                  </h2>
                  <div className="space-y-3.5">
                    {RATING_CRITERIA.map((crit) => {
                      const val = summaryStats.averages?.[crit.key] ?? 0;
                      const pct = Math.min(100, Math.max(0, (val / 5) * 100));
                      return (
                        <div key={crit.key}>
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="font-medium text-[#172B3A]">{crit.label}</span>
                            <span className="font-semibold text-[#1B7AC8] tabular-nums">
                              {val ? `${val.toFixed(2)} / 5` : '—'}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#EAF3F9] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#1B7AC8] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div className="lm-card rounded-2xl p-5 sm:p-6 space-y-3.5">
                    <h2 className="text-base font-bold text-[#172B3A]">
                      Blinded baseline comparison (1–5)
                    </h2>
                    {Object.keys(summaryStats.baseline_averages || {}).length === 0 ? (
                      <p className="text-xs text-[#64748B]">No baseline ratings submitted yet.</p>
                    ) : (
                      <div className="space-y-3.5">
                        {[
                          {
                            key: 'lecturemind',
                            label: 'A: LectureMind Structured + Glossary',
                            barClass: 'bg-[#1B7AC8]',
                            textClass: 'text-[#1B7AC8]',
                          },
                          {
                            key: 'plain_ai',
                            label: 'C: Plain Single-Prompt AI',
                            barClass: 'bg-[#22B89A]',
                            textClass: 'text-[#1B7AC8]',
                          },
                          {
                            key: 'google_translate',
                            label: 'B: Direct Google Translate',
                            barClass: 'bg-amber-500',
                            textClass: 'text-amber-700',
                          },
                        ].map((item) => {
                          const val = summaryStats.baseline_averages?.[item.key];
                          if (val == null) return null;
                          const pct = Math.min(100, Math.max(0, (val / 5) * 100));
                          return (
                            <div key={item.key}>
                              <div className="flex items-center justify-between text-xs mb-1.5">
                                <span className="font-medium text-[#172B3A]">{item.label}</span>
                                <span className={`font-semibold tabular-nums ${item.textClass}`}>
                                  {val.toFixed(2)} / 5
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-[#EAF3F9] overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${item.barClass}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {summaryStats.reviewer_metrics &&
                    (summaryStats.reviewer_metrics.coverage_samples > 0 ||
                      summaryStats.reviewer_metrics.error_samples > 0) && (
                      <div className="lm-card rounded-2xl p-5 space-y-2.5">
                        <h2 className="text-base font-bold text-[#172B3A]">
                          Bilingual reviewer accuracy checks
                        </h2>
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <div className="bg-[#F6FAFC] border border-[#E2EDF4] rounded-xl p-3">
                            <p className="text-[11px] text-[#64748B]">Avg. key-point coverage</p>
                            <p className="mt-1 text-lg font-bold text-[#1B7AC8] tabular-nums">
                              {summaryStats.reviewer_metrics.average_key_point_coverage_pct != null
                                ? `${summaryStats.reviewer_metrics.average_key_point_coverage_pct.toFixed(1)}%`
                                : '—'}
                            </p>
                          </div>
                          <div className="bg-[#F6FAFC] border border-[#E2EDF4] rounded-xl p-3">
                            <p className="text-[11px] text-[#64748B]">Avg. translation errors</p>
                            <p className="mt-1 text-lg font-bold text-[#172B3A] tabular-nums">
                              {summaryStats.reviewer_metrics.average_translation_error_count != null
                                ? summaryStats.reviewer_metrics.average_translation_error_count.toFixed(
                                    2,
                                  )
                                : '—'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                </div>
              </div>

              <div className="lm-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#172B3A]">Export research dataset</h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Download recorded evaluations for academic reporting or spreadsheet analysis.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleExport('csv')}
                    className="lm-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold min-h-[40px]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#1B7AC8]" />
                    <span>Export CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('json')}
                    className="lm-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs min-h-[40px]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export JSON</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
