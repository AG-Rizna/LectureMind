export default function BrandMark({
  inverted = false,
  size = 'md',
}: {
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClass =
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-11 h-11 rounded-xl' : 'w-9 h-9 rounded-xl';
  const iconClass = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-5 h-5' : 'w-[18px] h-[18px]';

  return (
    <span
      className={`${sizeClass} inline-flex items-center justify-center shrink-0 transition-transform duration-200 hover:scale-105 ${
        inverted
          ? 'bg-white/18 border border-white/28 text-white shadow-[0_6px_16px_-6px_rgba(16,38,92,0.42)]'
          : 'bg-gradient-to-br from-[#5B52E8] via-[#2A82DC] to-[#18B98E] text-white shadow-[0_5px_14px_-4px_rgba(76,84,228,0.42)]'
      }`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" className={iconClass}>
        <path
          d="M4.5 6.5C4.5 5.4 5.4 4.5 6.5 4.5H11C12.1 4.5 13 5.4 13 6.5V19.5C12.3 18.9 11.4 18.5 10.4 18.5H6.5C5.4 18.5 4.5 17.6 4.5 16.5V6.5Z"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M19.5 6.5C19.5 5.4 18.6 4.5 17.5 4.5H15C13.9 4.5 13 5.4 13 6.5V19.5C13.7 18.9 14.6 18.5 15.6 18.5H17.5C18.6 18.5 19.5 17.6 19.5 16.5V6.5Z"
          stroke={inverted ? '#B9F5E8' : '#A9F2E4'}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
