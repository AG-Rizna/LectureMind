import { SUPPORTED_LANGUAGES, type SummaryLanguageId } from '../constants/languages';

interface LanguageSelectorProps {
  value: string;
  onChange: (lang: SummaryLanguageId) => void;
  disabled?: boolean;
  ariaLabel?: string;
  size?: 'sm' | 'md';
  showNative?: boolean;
  fullWidth?: boolean;
}

export default function LanguageSelector({
  value,
  onChange,
  disabled = false,
  ariaLabel = 'Summary language',
  size = 'md',
  showNative = false,
  fullWidth = false,
}: LanguageSelectorProps) {
  const padClass = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-[13px]';

  return (
    <div
      className={`${fullWidth ? 'flex w-full' : 'inline-flex'} flex-wrap items-center gap-1 p-1 rounded-xl bg-[#EAF5F5] border border-[#D8EAEB]`}
      role="group"
      aria-label={ariaLabel}
    >
      {SUPPORTED_LANGUAGES.map((lang) => {
        const isActive = value === lang.id;
        return (
          <button
            key={lang.id}
            type="button"
            aria-pressed={isActive}
            disabled={disabled}
            onClick={() => onChange(lang.id)}
            className={`${padClass} ${fullWidth ? 'flex-1 text-center' : ''} rounded-lg transition-all whitespace-nowrap shrink-0 disabled:opacity-60 ${
              isActive
                ? 'bg-[#FFFFFF] text-[#087F8C] font-semibold shadow-[0_1px_2px_rgba(23,43,58,0.08)] border border-[#D8EAEB]'
                : 'text-[#64748B] hover:text-[#172B3A] font-medium border border-transparent'
            }`}
          >
            {showNative && lang.nativeLabel !== lang.label
              ? `${lang.label} · ${lang.nativeLabel}`
              : lang.label}
          </button>
        );
      })}
    </div>
  );
}
