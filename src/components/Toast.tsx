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
    <div className="fixed bottom-5 right-4 left-4 sm:left-auto z-50 max-w-sm sm:w-full lm-toast-in">
      <div
        className={`flex items-start gap-2.5 px-4 py-3 rounded-xl shadow-[0_14px_32px_-10px_rgba(8,127,140,0.28)] border text-sm ${
          isError
            ? 'bg-rose-50 border-rose-200 text-rose-900'
            : 'bg-white border-[#B8D8DA] text-[#172B3A]'
        }`}
        role="status"
      >
        {isError ? (
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-[#1B7AC8] shrink-0 mt-0.5" />
        )}
        <span className="flex-1 leading-relaxed">{toast.message}</span>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="text-[#64748B] hover:text-[#172B3A] transition-colors p-0.5 rounded"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
