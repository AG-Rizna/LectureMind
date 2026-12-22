import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  type: 'success' | 'error';
  message: string;
}

export default function Toast({
  toast,
  onDismiss,
  duration = 4000,
}: {
  toast: ToastMessage | null;
  onDismiss?: () => void;
  duration?: number;
}) {
  useEffect(() => {
    if (!toast || !onDismiss || !duration) return undefined;
    const timer = setTimeout(() => {
      onDismiss();
    }, duration);
    return () => clearTimeout(timer);
  }, [toast, onDismiss, duration]);

  if (!toast) return null;
  const isError = toast.type === 'error';

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm w-full sm:w-auto">
      <div
        className={`flex items-start gap-2.5 px-4 py-3 rounded-2xl backdrop-blur-xl shadow-[0_10px_30px_rgba(14,116,144,0.18)] border text-sm ${
          isError
            ? 'bg-rose-50/95 border-rose-300 text-rose-900'
            : 'bg-white/92 border-[#06B6D4]/45 text-[#082F49]'
        }`}
        role="status"
      >
        {isError ? (
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
        )}
        <span className="flex-1 leading-relaxed">{toast.message}</span>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="text-[#0E7490] hover:text-[#082F49] transition-colors"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
