import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

const DISMISS_MS = 4500;

const TONES = {
  success: { icon: CheckCircle2, accent: 'text-teal-300', bar: 'bg-teal-400', ring: 'border-teal-400/25' },
  warning: { icon: AlertTriangle, accent: 'text-amber-300', bar: 'bg-amber-400', ring: 'border-amber-400/25' },
  error: { icon: XCircle, accent: 'text-coral-300', bar: 'bg-coral-400', ring: 'border-coral-400/25' },
  info: { icon: Info, accent: 'text-cyan-300', bar: 'bg-cyan-400', ring: 'border-cyan-400/25' },
};

const ToastContext = createContext(null);

function ToastItem({ toast, onClose }) {
  const tone = TONES[toast.tone] || TONES.info;
  const Icon = tone.icon;

  useEffect(() => {
    const id = setTimeout(() => onClose(toast.id), DISMISS_MS);
    return () => clearTimeout(id);
  }, [toast.id, onClose]);

  return (
    <div
      role={toast.tone === 'error' ? 'alert' : 'status'}
      className={`pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-2xl border ${tone.ring} bg-navy-800/90 p-4 pl-5 shadow-2xl shadow-black/40 backdrop-blur-md animate-slide-up`}
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${tone.bar}`} aria-hidden="true" />
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${tone.accent}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {toast.title && <p className="text-sm font-semibold text-slate-100">{toast.title}</p>}
        {toast.message && <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{toast.message}</p>}
      </div>
      <button
        type="button"
        onClick={() => onClose(toast.id)}
        className="-m-1 rounded-lg p-1 text-slate-500 transition-colors hover:bg-white/5 hover:text-slate-200"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(({ tone = 'info', title, message } = {}) => {
    const id = ++nextId.current;
    setToasts((list) => [...list.slice(-4), { id, tone, title, message }]);
    return id;
  }, []);

  const value = useMemo(() => ({ notify, dismiss }), [notify, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-4 bottom-20 z-[1100] flex flex-col items-stretch gap-2 sm:inset-x-auto sm:right-6 sm:w-96 md:bottom-6"
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onClose={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}
