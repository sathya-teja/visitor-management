import { AlertCircle, CheckCircle2, Info, RefreshCw } from 'lucide-react';

const tone = {
  error: { cls: 'alert-error', Icon: AlertCircle },
  success: { cls: 'alert-success', Icon: CheckCircle2 },
  info: { cls: 'alert-info', Icon: Info },
  warning: { cls: 'alert-warning', Icon: AlertCircle }
};

export function Alert({ type = 'error', children, onRetry, className = '' }) {
  const { cls, Icon } = tone[type];
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`alert ${cls} ${className}`}>
      <Icon size={18} className="shrink-0 mt-0.5" />
      <div className="flex-1">{children}</div>
      {onRetry && <button type="button" onClick={onRetry} className="alert-retry"><RefreshCw size={14} /> Retry</button>}
    </div>
  );
}

export function FieldError({ children, id }) {
  return children ? <p id={id} className="field-error" role="alert">{children}</p> : null;
}

// Placeholder cards that mirror the phone layout of the visitor list.
export function SkeletonCards({ rows = 4 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <li key={i} className="panel p-4 border-l-4 border-l-slate-200" aria-hidden="true">
      <div className="flex items-start gap-3">
        <div className="skeleton w-10 h-10 rounded-full shrink-0" />
        <div className="flex-1 space-y-2"><div className="skeleton h-4 w-2/3" /><div className="skeleton h-3 w-1/2" /></div>
        <div className="skeleton h-6 w-20 rounded-full" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3"><div className="skeleton h-3 w-3/4" /><div className="skeleton h-3 w-3/4" /></div>
      <div className="mt-4 pt-3 border-t border-slate-100"><div className="skeleton h-4 w-28" /></div>
    </li>
  ));
}

export function SkeletonRows({ cols, rows = 5 }) {
  return Array.from({ length: rows }).map((_, r) => (
    <tr key={r}>{Array.from({ length: cols }).map((__, c) => <td key={c}><div className="skeleton h-4 w-full max-w-[140px]" /></td>)}</tr>
  ));
}