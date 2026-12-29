import { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react';

export type StatCardTone = 'teal' | 'lagoon' | 'ocean' | 'mint';

interface StatCardProps {
  label: string;
  value: number;
  detail?: string;
  icon: LucideIcon;
  loading?: boolean;
  tone?: StatCardTone;
  className?: string;
}

const TONE_STYLES: Record<StatCardTone, { iconBg: string; iconText: string; glow: string }> = {
  teal: {
    iconBg: 'bg-gradient-to-br from-[#ECEBFE] to-[#F3F2FF] border border-[#D4D1FA]',
    iconText: 'text-[#5B52E8]',
    glow: 'hover:border-[#8982EF]',
  },
  lagoon: {
    iconBg: 'bg-gradient-to-br from-[#DFEFFB] to-[#EEF7FD] border border-[#C2DEF4]',
    iconText: 'text-[#1E78D4]',
    glow: 'hover:border-[#5BA8E4]',
  },
  ocean: {
    iconBg: 'bg-gradient-to-br from-[#DCF3F5] to-[#ECF9FA] border border-[#BDE4E8]',
    iconText: 'text-[#0E92A0]',
    glow: 'hover:border-[#49C2CC]',
  },
  mint: {
    iconBg: 'bg-gradient-to-br from-[#DAF6EE] to-[#ECFBF7] border border-[#B9E9DB]',
    iconText: 'text-[#10A482]',
    glow: 'hover:border-[#42C8A6]',
  },
};

export default function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  loading = false,
  tone = 'teal',
  className = '',
}: StatCardProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const styles = TONE_STYLES[tone];

  useEffect(() => {
    if (loading) return undefined;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || value === 0) {
      setDisplayValue(value);
      return undefined;
    }

    const duration = 420;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * value));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, loading]);

  return (
    <div
      className={`lm-card-interactive group rounded-2xl p-5 flex flex-col justify-between gap-4 min-h-[124px] ${styles.glow} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">{label}</p>
        <span
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${styles.iconBg} ${styles.iconText}`}
          aria-hidden="true"
        >
          <Icon className="w-[18px] h-[18px]" strokeWidth={1.9} />
        </span>
      </div>

      <div>
        {loading ? (
          <div className="space-y-2">
            <div className="lm-skeleton h-8 w-16" />
            <div className="lm-skeleton h-3 w-28" />
          </div>
        ) : (
          <>
            <p className="text-3xl font-bold tracking-tight text-[#172B3A] tabular-nums leading-none">
              {displayValue.toLocaleString()}
            </p>
            {detail ? (
              <p className="mt-2 text-xs text-[#64748B] tabular-nums">{detail}</p>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
