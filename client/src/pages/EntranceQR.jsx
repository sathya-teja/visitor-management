import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Download, Printer, ShieldCheck } from 'lucide-react';
import { Alert } from '../layouts/ui';

const ORG_KEY = 'vms_poster_org';
const PRIVATE_HOST = /^(localhost|127\.|0\.0\.0\.0|\[?::1\]?$|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i;

const readOrg = () => { try { return localStorage.getItem(ORG_KEY) || ''; } catch { return ''; } };

export default function EntranceQR() {
  const base = (import.meta.env.VITE_PUBLIC_URL || window.location.origin).replace(/\/+$/, '');
  const url = `${base}/register`;
  const host = useMemo(() => { try { return new URL(url).hostname; } catch { return ''; } }, [url]);
  const unreachable = PRIVATE_HOST.test(host);

  const [org, setOrg] = useState(readOrg);
  const [copied, setCopied] = useState(false);
  const bigCanvas = useRef(null);

  useEffect(() => { try { localStorage.setItem(ORG_KEY, org); } catch { /* ignore */ } }, [org]);

  const download = () => {
    const canvas = bigCanvas.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'visitor-entrance-qr.png';
    document.body.appendChild(a); a.click(); a.remove();
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ }
  };

  return <>
    <h1 className="text-xl sm:text-2xl font-bold">Entrance QR code</h1>
    <p className="muted text-sm mt-1 mb-5 sm:mb-6">Visitors scan this to open the registration form. If the printed copy is torn or faded, print a new one here. Old copies keep working because the link never changes.</p>

    {unreachable && <Alert type="warning" className="mb-5">
      <span className="break-words">
        This page is open on <b>{host}</b>, which visitors' phones cannot reach. Open the admin panel from your deployed site (or set <code className="break-all">VITE_PUBLIC_URL</code>) before printing.
      </span>
    </Alert>}

    <div className="grid lg:grid-cols-5 gap-4 sm:gap-5">
      <section className="panel p-4 sm:p-7 lg:col-span-2 flex flex-col items-center text-center min-w-0">
        <div className="p-3 sm:p-4 bg-white rounded-2xl ring-1 ring-slate-200 w-full max-w-[264px] flex items-center justify-center">
          <QRCodeSVG value={url} size={240} level="H" marginSize={1} title="Visitor registration QR code" className="w-full h-auto max-w-[240px]" />
        </div>
        <p className="text-xs muted mt-4 break-all max-w-full px-1">{url}</p>
        <div className="flex gap-2 mt-4 sm:mt-5 w-full">
          <button type="button" onClick={copy} className="btn btn-secondary flex-1">{copied ? <><Check size={16} /> Copied</> : <><Copy size={16} /> Copy link</>}</button>
        </div>
      </section>

      <section className="panel p-4 sm:p-7 lg:col-span-3 min-w-0">
        <h2 className="font-semibold text-lg">Print or save</h2>
        <label className="block text-sm font-medium text-slate-700 mt-4">
          Organization name on the poster
          <input className="field block mt-1.5" value={org} maxLength={80} onChange={e => setOrg(e.target.value)} placeholder="e.g. Acme Industries" />
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 mt-5">
          <button type="button" onClick={() => window.print()} className="btn btn-primary flex-1"><Printer size={16} /> Print poster (A4)</button>
          <button type="button" onClick={download} className="btn btn-secondary flex-1"><Download size={16} /> Download PNG</button>
        </div>
        <ul className="text-sm muted mt-5 space-y-1.5 list-disc pl-5">
          <li>Print at least 8 cm wide, in dark ink on white paper.</li>
          <li>The code uses the highest error correction, so it still scans with minor tears or scuffs.</li>
          <li>Laminate it and keep a spare copy at the front desk.</li>
        </ul>
      </section>
    </div>

    {/* Hidden high-resolution canvas used for the PNG download */}
    <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden="true">
      <QRCodeCanvas ref={bigCanvas} value={url} size={1024} level="H" marginSize={4} />
    </div>

    {/* Poster: only visible when printing */}
    {createPortal(
      <div className="print-poster">
        <div className="poster-brand"><ShieldCheck size={44} /> Visitor<span>Desk</span></div>
        {org.trim() && <p className="poster-org">{org.trim()}</p>}
        <h1 className="poster-title">Scan to register your visit</h1>
        <div className="poster-qr"><QRCodeSVG value={url} size={520} level="H" marginSize={2} /></div>
        <ol className="poster-steps">
          <li>Open your phone camera and point it at the code</li>
          <li>Fill in your details and take a photo</li>
          <li>Wait for approval on your screen</li>
        </ol>
        <p className="poster-url">{url}</p>
      </div>,
      document.body
    )}
  </>;
}
