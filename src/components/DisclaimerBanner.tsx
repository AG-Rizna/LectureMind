import { AlertTriangle } from 'lucide-react';

export default function DisclaimerBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`bg-amber-50/90 text-amber-900 border border-amber-300/80 backdrop-blur-md rounded-xl flex items-start gap-2.5 ${
        compact ? 'px-3.5 py-2.5 text-xs' : 'px-4 py-3 text-xs sm:text-[13px]'
      }`}
      role="note"
    >
      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
      <span className="leading-relaxed">
        AI-generated summaries may contain inaccuracies. Please cross-check the information with
        your original lecture notes.
      </span>
    </div>
  );
}
