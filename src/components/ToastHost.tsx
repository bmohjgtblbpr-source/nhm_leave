import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../types/portal';

interface ToastHostProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed top-16 left-4 right-4 sm:top-auto sm:left-auto sm:bottom-5 sm:right-5 z-50 flex flex-col gap-2 sm:max-w-sm pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const tone =
          t.type === 'error'
            ? 'bg-red-700 text-white'
            : t.type === 'info'
              ? 'bg-slate-900 text-white'
              : 'bg-emerald-700 text-white';
        const Icon =
          t.type === 'error'
            ? AlertCircle
            : t.type === 'info'
              ? Info
              : CheckCircle2;

        return (
          <div
            key={t.id}
            className={`${tone} pointer-events-auto flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm font-medium shadow-lg transition-opacity duration-200`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="opacity-80 hover:opacity-100 -mr-1 -mt-0.5 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
