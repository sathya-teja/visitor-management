import { ShieldCheck } from 'lucide-react';

// Shared logo lockup (gradient mark + wordmark). Swap the icon for your Agivant SVG logo here
// and every screen that uses <Brand /> updates at once.
export default function Brand({ dark = false, size = 'md', subtitle = '' }) {
  const box = size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const icon = size === 'lg' ? 22 : 18;
  return (
    <div className="flex items-center gap-3">
      <div className={`brand-mark ${box}`}><ShieldCheck size={icon} /></div>
      <div className={`font-extrabold leading-tight ${size === 'lg' ? 'text-xl' : 'text-base'} ${dark ? 'text-white' : 'text-slate-900'}`}>
        Visitor<span className="gradient-text">Desk</span>
        {subtitle && <p className={`text-xs font-medium mt-0.5 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{subtitle}</p>}
      </div>
    </div>
  );
}
