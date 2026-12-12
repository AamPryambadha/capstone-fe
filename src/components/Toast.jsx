import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const STYLES = {
  success: {
    container: 'bg-[#EDF9F1] border-[#B8E6CA] text-[#1E6B45]',
    icon: CheckCircle2,
  },
  error: {
    container: 'bg-[#FDF2F2] border-[#F5C6C2] text-[#B3463A]',
    icon: AlertCircle,
  },
  warning: {
    container: 'bg-[#FEF6E4] border-[#F4D99E] text-[#8C5B13]',
    icon: AlertTriangle,
  },
  info: {
    container: 'bg-[#EDF4FD] border-[#D9E4F2] text-[#245BA8]',
    icon: Info,
  },
};

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const style = STYLES[toast.type] || STYLES.info;
        const Icon = style.icon;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-2xl border p-3.5 shadow-lg flex items-start gap-3 transition-all ${style.container}`}
          >
            <Icon className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              {toast.title && (
                <p className="text-xs font-semibold leading-snug">
                  {toast.title}
                </p>
              )}
              {toast.message && (
                <p className="text-xs opacity-90 mt-0.5 leading-relaxed">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              onClick={() => onDismiss(toast.id)}
              className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}