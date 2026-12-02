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

export function FieldError({ children }) {
  return children ? <p className="field-error" role="alert">{children}</p> : null;
}

export function SkeletonRows({ cols, rows = 5 }) {
  return Array.from({ length: rows }).map((_, r) => (
    <tr key={r}>{Array.from({ length: cols }).map((__, c) => <td key={c}><div className="skeleton h-4 w-full max-w-[140px]" /></td>)}</tr>
  ));
}
