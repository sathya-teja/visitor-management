import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

// Shared logo lockup.
// Put the official logo at  client/public/agivant-logo.svg  (download: https://www.agivant.com/logos/agivant-logo-full.svg).
// Until that file exists, a text wordmark is shown instead, so nothing breaks.
export default function Brand({ size = 'md', subtitle = '' }) {
  const [logoOk, setLogoOk] = useState(true);
  const h = size === 'lg' ? 'h-9' : 'h-7';
  return (
    <div className="flex items-center gap-3 min-w-0">
      {logoOk
        ? <img src={`${import.meta.env.BASE_URL}agivant-logo.svg`} alt="Agivant" className={`${h} w-auto shrink-0`} onError={() => setLogoOk(false)} />
        : <span className={`font-bold text-navy tracking-tight shrink-0 ${size === 'lg' ? 'text-3xl' : 'text-2xl'}`}>agivant</span>}
      <span className="h-6 w-px bg-slate-300 shrink-0" aria-hidden="true" />
      <div className="leading-tight min-w-0">
        <p className={`font-semibold text-slate-900 flex items-center gap-1.5 ${size === 'lg' ? 'text-base' : 'text-sm'}`}>
          <ShieldCheck size={size === 'lg' ? 18 : 15} className="text-blue-600 shrink-0" />
          Visitor<span className="gradient-text">Desk</span>
        </p>
        {subtitle && <p className="text-[11px] text-slate-500 mt-0.5 truncate">{subtitle}</p>}
      </div>
    </div>
  );
}