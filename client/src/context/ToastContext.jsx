import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertCircle, BellRing, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);
const icons = { success: CheckCircle2, error: AlertCircle, info: Info, notify: BellRing };
const colors = { success: 'text-emerald-600', error: 'text-red-600', info: 'text-blue-600', notify: 'text-amber-600' };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0), timers = useRef({});

  const dismiss = useCallback(id => {
    clearTimeout(timers.current[id]); delete timers.current[id];
    setToasts(list => list.filter(t => t.id !== id));
  }, []);

  const push = useCallback((type, message, { title, duration = 5000, action } = {}) => {
    const id = ++idRef.current;
    setToasts(list => [...list.slice(-3), { id, type, message, title, action }]);
    if (duration) timers.current[id] = setTimeout(() => dismiss(id), duration);
    return id;
  }, [dismiss]);

  const toast = useMemo(() => ({
    success: (m, o) => push('success', m, o),
    error: (m, o) => push('error', m, { duration: 7000, ...o }),
    info: (m, o) => push('info', m, o),
    notify: (m, o) => push('notify', m, { duration: 9000, ...o }),
    dismiss
  }), [push, dismiss]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map(t => {
          const Icon = icons[t.type];
          return (
            <div key={t.id} className={`toast toast-${t.type}`} role={t.type === 'error' ? 'alert' : 'status'}>
              <Icon size={20} className={`shrink-0 mt-0.5 ${colors[t.type]}`} />
              <div className="flex-1 min-w-0 text-sm">
                {t.title && <p className="font-semibold">{t.title}</p>}
                <p className="text-slate-600">{t.message}</p>
                {t.action && <button onClick={() => { t.action.onClick(); dismiss(t.id); }} className="mt-2 text-sm font-semibold text-blue-700 underline">{t.action.label}</button>}
              </div>
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);
