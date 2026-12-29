import { useState } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';

export interface GlossaryItem {
  id?: number;
  term_en: string;
  meaning_si: string;
  meaning_ta: string;
  explanation?: string | null;
}

export default function GlossaryCard({
  terms = [],
  searchable = true,
}: {
  terms?: GlossaryItem[];
  searchable?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const filtered = terms.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.term_en?.toLowerCase().includes(q) ||
      item.meaning_si?.toLowerCase().includes(q) ||
      item.meaning_ta?.toLowerCase().includes(q) ||
      item.explanation?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="lm-card rounded-2xl p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-2 mb-3.5">
        <h2 className="text-base font-bold text-[#172B3A]">Technical glossary</h2>
        <span className="text-xs font-medium text-[#64748B] tabular-nums">
          {terms.length} {terms.length === 1 ? 'term' : 'terms'}
        </span>
      </div>

      {searchable && terms.length > 3 && (
        <div className="relative mb-3.5">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter terms..."
            aria-label="Filter glossary terms"
            className="lm-input pl-8 pr-3 py-2 text-xs"
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="text-xs text-[#64748B] py-6 text-center bg-[#F4F9FC] rounded-xl border border-[#E2EDF4]">
          {terms.length === 0
            ? 'No technical glossary terms were generated for this lecture.'
            : 'No glossary terms match your filter.'}
        </p>
      ) : (
        <div className="divide-y divide-[#E3EEF4]">
          {filtered.map((item, idx) => {
            const isExpanded = expandedIndex === idx;
            return (
              <div key={`${item.term_en}-${idx}`} className="py-3.5 first:pt-1 last:pb-1">
                <button
                  type="button"
                  onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                  className="w-full text-left flex items-start justify-between gap-2 group"
                >
                  <span className="text-sm font-semibold text-[#172B3A] group-hover:text-[#1B7AC8] transition-colors">
                    {item.term_en}
                  </span>
                  {item.explanation && (
                    <span className="text-[#64748B] group-hover:text-[#1B7AC8] mt-0.5 shrink-0 transition-colors">
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  )}
                </button>
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-start gap-2">
                    <span className="inline-flex items-center justify-center w-6 py-0.5 rounded text-[10px] font-bold bg-[#E6F2FA] text-[#1E5CB8] shrink-0 mt-0.5">
                      SI
                    </span>
                    <span className="text-xs text-[#172B3A] leading-[1.7] font-sinhala">
                      {item.meaning_si}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="inline-flex items-center justify-center w-6 py-0.5 rounded text-[10px] font-bold bg-[#EBF5FB] text-[#1B7AC8] shrink-0 mt-0.5">
                      TA
                    </span>
                    <span className="text-xs text-[#172B3A] leading-[1.7] font-tamil">
                      {item.meaning_ta}
                    </span>
                  </div>
                </div>
                {isExpanded && item.explanation && (
                  <p className="mt-2.5 text-xs text-[#475569] bg-[#F4F9FC] border border-[#E2EDF4] rounded-xl p-3 leading-relaxed lm-expand-in">
                    {item.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
