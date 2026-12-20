import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type ToastTone = 'default' | 'success' | 'error';

export interface ToastOptions {
  message: string;
  action?: { label: string; onClick: () => void };
  tone?: ToastTone;
  duration?: number;
}

interface ToastEntry extends ToastOptions {
  id: number;
}

interface ToastContextValue {
  showToast: (message: string, options?: Omit<ToastOptions, 'message'>) => void;
  dismissToast: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastEntry | null>(null);
  const counterRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    clearTimer();
    setToast(null);
  }, [clearTimer]);

  const showToast = useCallback(
    (message: string, options: Omit<ToastOptions, 'message'> = {}) => {
      clearTimer();
      counterRef.current += 1;
      const entry: ToastEntry = {
        id: counterRef.current,
        message,
        tone: options.tone ?? 'default',
        action: options.action,
        duration: options.duration ?? (options.action ? 6000 : 3800),
      };
      setToast(entry);
      timerRef.current = window.setTimeout(() => {
        setToast((current) => (current?.id === entry.id ? null : current));
        timerRef.current = null;
      }, entry.duration);
    },
    [clearTimer],
  );

  useEffect(() => clearTimer, [clearTimer]);

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);

  const ToneIcon = toast?.tone === 'success' ? CheckCircle2 : toast?.tone === 'error' ? XCircle : Info;

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="true">
        {toast && (
          <div
            key={toast.id}
            className={`toast toast--${toast.tone ?? 'default'}`}
            role="status"
          >
            <span className="toast__icon" aria-hidden="true">
              <ToneIcon size={18} strokeWidth={2.4} />
            </span>
            <p className="toast__message">{toast.message}</p>
            {toast.action && (
              <button
                type="button"
                className="toast__action"
                onClick={() => {
                  const action = toast.action;
                  dismissToast();
                  action?.onClick();
                }}
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              className="toast__close"
              aria-label="Dismiss notification"
              onClick={dismissToast}
            >
              <X size={16} strokeWidth={2.4} />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
