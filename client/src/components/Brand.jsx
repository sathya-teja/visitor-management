
import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

export default function Brand({ size = 'md', subtitle = '' }) {
  const [logoOk, setLogoOk] = useState(true);

  const isLarge = size === 'lg';

  return (
    <div className={`flex items-center ${isLarge ? 'gap-4' : 'gap-3'} min-w-0`}>

      {/* Agivant Brand */}
      <div className={`
        flex items-center justify-center shrink-0
        bg-white rounded-xl
        border border-slate-100
        shadow-sm
        ${isLarge ? 'px-3 py-2 h-12' : 'px-2.5 py-1.5 h-10'}
      `}>
        {logoOk ? (
          <img
            src={`${import.meta.env.BASE_URL}agivant-logo.png`}
            alt="Agivant"
            onError={() => setLogoOk(false)}
            className={`
              w-auto object-contain
              ${isLarge ? 'h-8 max-w-[145px]' : 'h-7 max-w-[125px]'}
            `}
          />
        ) : (
          <span className={`
            font-extrabold tracking-tight text-[#174A91]
            ${isLarge ? 'text-2xl' : 'text-xl'}
          `}>
            agivant<span className="text-red-500">.</span>
          </span>
        )}
      </div>

      {/* Separator */}
      <div className="h-8 w-px bg-gradient-to-b from-transparent via-slate-300 to-transparent shrink-0" />

      {/* VisitorDesk Brand */}
      <div className="flex items-center gap-2 min-w-0">
        {/* <div className={`
          flex items-center justify-center shrink-0
          rounded-lg bg-purple-50 text-purple-700
          ${isLarge ? 'w-10 h-10' : 'w-8 h-8'}
        `}>
          <ShieldCheck size={isLarge ? 21 : 18} strokeWidth={2.2} />
        </div> */}

        <div className="leading-tight min-w-0">
          <p className={`
            font-bold text-slate-900 tracking-tight whitespace-nowrap
            ${isLarge ? 'text-lg' : 'text-sm'}
          `}>
            Visitor<span className="text-purple-600">Desk</span>
          </p>

          {subtitle && (
            <p className="text-[10px] text-slate-500 mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>

    </div>
  );
}
