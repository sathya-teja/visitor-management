import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Building2,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Hash,
  Loader2,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  User,
  UserRound,
  X
} from 'lucide-react';
import api, { messageOf } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { useNotifications } from '../context/NotificationContext';
import { Alert, SkeletonCards, SkeletonRows } from '../layouts/ui';
import { timeAgo } from '../utils/format';

const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CHECKED_OUT', 'EXPIRED'];
const STATUS_TABS = [
  { id: '', label: 'All visits' },
  { id: 'PENDING', label: 'Pending' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'REJECTED', label: 'Rejected' },
  { id: 'CHECKED_OUT', label: 'Checked out' },
  { id: 'EXPIRED', label: 'Expired' }
];
const BLANK = { status: '', search: '', host: '', from: '', to: '' };
const ACCENT = {
  PENDING: 'border-l-amber-400',
  APPROVED: 'border-l-emerald-500',
  REJECTED: 'border-l-rose-500',
  CHECKED_OUT: 'border-l-sky-500',
  EXPIRED: 'border-l-slate-300'
};
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const short = v =>
  v
    ? new Date(v).toLocaleString([], {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      })
    : '—';

export default function Visits() {
  const [params, setParams] = useSearchParams();
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState(() => {
    const s = params.get('status');
    return { ...BLANK, status: STATUSES.includes(s) ? s : '' };
  });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState('');
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const { refresh, newArrivals, pendingCount } = useNotifications();
  const seq = useRef(0);
  const prevFilters = useRef(f);

  // A ?status= link (from the Overview cards) only seeds the filter; drop it from the URL afterwards.
  useEffect(() => {
    if (params.has('status')) {
      const p = new URLSearchParams(params);
      p.delete('status');
      setParams(p, { replace: true });
    }
  }, []);

  const set = (k, v) => {
    setPage(1);
    setF(s => ({ ...s, [k]: v }));
  };
  const activeCount = Object.values(f).filter(Boolean).length;
  const extraCount = [f.host, f.from, f.to].filter(Boolean).length;

  const filterQuery = () => ({
    status: f.status || undefined,
    search: f.search.trim() || undefined,
    host: f.host.trim() || undefined,
    from: f.from ? new Date(f.from + 'T00:00:00').toISOString() : undefined,
    to: f.to ? new Date(f.to + 'T23:59:59.999').toISOString() : undefined
  });

  const load = (silent = false) => {
    const n = ++seq.current;
    if (!silent) setLoading(true);
    return api
      .get('/admin/visits', { params: { ...filterQuery(), page } })
      .then(r => {
        if (n === seq.current) {
          const list = r.data.visits || [];
          const p = r.data.pagination || { page, pageSize: 20, total: list.length, totalPages: 1 };
          setVisits(list);
          setPagination(p);
          setError('');
          if (p.total > 0 && page > p.totalPages) setPage(p.totalPages);
        }
      })
      .catch(e => {
        if (!silent && n === seq.current) setError(messageOf(e));
      })
      .finally(() => {
        if (n === seq.current) setLoading(false);
      });
  };

  useEffect(() => {
    const filtersChanged = prevFilters.current !== f;
    prevFilters.current = f;
    if (!filtersChanged) {
      load();
      return;
    }
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [f, page]);

  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    const tick = () => {
      if (!document.hidden) loadRef.current(true);
    };
    const id = setInterval(tick, 15000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    loadRef.current(true);
  }, [newArrivals, pendingCount]);

  useEffect(() => {
    const id = params.get('open');
    if (!id || !visits.length) return;
    const v = visits.find(x => String(x.id) === id);
    if (v) setSelected(v);
    const p = new URLSearchParams(params);
    p.delete('open');
    setParams(p, { replace: true });
  }, [visits, params]);

  useEffect(() => {
    if (!selected) return;
    const h = e => {
      if (e.key === 'Escape') setSelected(null);
    };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [selected]);

  const presetRange = days => {
    const t = new Date();
    const s = new Date();
    s.setDate(t.getDate() - (days - 1));
    return { from: iso(s), to: iso(t) };
  };

  const preset = days => {
    const r = presetRange(days);
    setPage(1);
    setF(x => ({ ...x, ...r }));
  };

  const isPresetActive = days => {
    const r = presetRange(days);
    return f.from === r.from && f.to === r.to;
  };

  const decide = async decision => {
    if (!selected) return;
    setBusy(true);
    setError('');
    try {
      await api.post(`/admin/visits/${selected.id}/${decision}`);
      setSelected(null);
      await load();
      refresh();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const exportData = async format => {
    setExporting(format);
    setError('');
    try {
      const r = await api.get('/admin/visits/export', {
        params: { ...filterQuery(), format, tz: Intl.DateTimeFormat().resolvedOptions().timeZone },
        responseType: 'blob'
      });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `visitors-${iso(new Date())}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      let m = messageOf(e);
      if (e.response?.data instanceof Blob) {
        try {
          m = JSON.parse(await e.response.data.text()).message || m;
        } catch {
          /* keep default */
        }
      }
      setError(m);
    } finally {
      setExporting('');
    }
  };

  return (
    <>
      {/* Header */}
      <div className="flex flex-wrap justify-between items-start gap-3 mb-5 sm:mb-6">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold">Visitor history</h1>
          <p className="muted text-sm mt-1">Review requests, authorization decisions and checkout timestamps.</p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button type="button" onClick={() => load()} disabled={loading} aria-label="Refresh visitor history" className="btn btn-secondary shrink-0">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button type="button" onClick={() => exportData('xlsx')} disabled={!!exporting} className="btn btn-primary flex-1 sm:flex-none whitespace-nowrap">
            <FileSpreadsheet size={16} />
            {exporting === 'xlsx' ? (
              'Exporting…'
            ) : (
              <>
                <span className="sm:hidden">Excel</span>
                <span className="hidden sm:inline">Export Excel</span>
              </>
            )}
          </button>
          <button type="button" onClick={() => exportData('csv')} disabled={!!exporting} className="btn btn-secondary flex-1 sm:flex-none whitespace-nowrap">
            <Download size={16} />
            {exporting === 'csv' ? 'Exporting…' : 'CSV'}
          </button>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="panel p-3.5 sm:p-4 mb-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-0 sm:min-w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={17} />
            <input
              type="search"
              className="field pl-10"
              placeholder="Search name, organization or host"
              value={f.search}
              onChange={e => set('search', e.target.value)}
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters(s => !s)}
            aria-expanded={showFilters}
            className="btn btn-secondary lg:hidden relative shrink-0"
          >
            <SlidersHorizontal size={16} /> Filters
            {extraCount > 0 && (
              <span className="min-w-5 h-5 px-1 rounded-full bg-blue-600 text-white text-[11px] font-bold grid place-items-center">
                {extraCount}
              </span>
            )}
          </button>

          <div className={`${showFilters ? 'grid' : 'hidden'} grid-cols-1 gap-2.5 w-full lg:contents`}>
            <div className="relative lg:w-48">
              <UserRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                className="field pl-9"
                placeholder="Filter by host"
                value={f.host}
                onChange={e => set('host', e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 min-[440px]:grid-cols-2 lg:flex items-center gap-2">
              <Calendar size={15} className="hidden lg:block text-slate-400 shrink-0" />
              <label className="block lg:contents">
                <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1 lg:hidden">From</span>
                <input
                  type="date"
                  aria-label="From date"
                  className="field w-full lg:w-auto"
                  value={f.from}
                  max={f.to || undefined}
                  onChange={e => set('from', e.target.value)}
                />
              </label>
              <span className="hidden lg:inline text-xs muted">to</span>
              <label className="block lg:contents">
                <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1 lg:hidden">To</span>
                <input
                  type="date"
                  aria-label="To date"
                  className="field w-full lg:w-auto"
                  value={f.to}
                  min={f.from || undefined}
                  onChange={e => set('to', e.target.value)}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-slate-100">
          {/* Status tabs */}
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter visits by status">
            {STATUS_TABS.map(tab => {
              const active = f.status === tab.id;
              return (
                <button
                  key={tab.id || 'all'}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => set('status', tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Date presets & reset */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              ['Today', 1],
              ['7 days', 7],
              ['30 days', 30]
            ].map(([label, days]) => {
              const active = isPresetActive(days);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => preset(days)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    active
                      ? 'border-blue-200 bg-blue-50 text-blue-700 font-semibold'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              );
            })}
            {activeCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setPage(1);
                  setF(BLANK);
                }}
                className="btn btn-secondary !py-1.5 !px-2.5 text-xs"
              >
                <RotateCcw size={13} /> Clear ({activeCount})
              </button>
            )}
          </div>
        </div>
      </div>

      {error && !selected && (
        <Alert className="mb-4" onRetry={() => load()}>
          {error}
        </Alert>
      )}

      <p className="text-xs muted mb-2" aria-live="polite">
        {loading ? (
          'Loading records…'
        ) : (
          <>
            {pagination.total} record{pagination.total === 1 ? '' : 's'}
            {pagination.totalPages > 1 && ` · Page ${pagination.page} of ${pagination.totalPages}`}
          </>
        )}
      </p>

      {/* Phones & tablets: compact summary cards (tap for full details) */}
      <ul className="lg:hidden space-y-2">
        {loading ? (
          <SkeletonCards rows={4} />
        ) : (
          visits.map(v => (
            <li
              key={v.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelected(v)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelected(v);
                }
              }}
              className={`panel px-3.5 py-3 border-l-4 ${ACCENT[v.status] || 'border-l-slate-300'} active:bg-slate-50 transition-colors cursor-pointer`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="avatar !w-9 !h-9 !text-xs shrink-0">{v.full_name?.[0]?.toUpperCase() || '?'}</div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm truncate text-slate-900">{v.full_name}</p>
                  <p className="text-xs muted truncate">
                    {v.organization} · {timeAgo(v.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <StatusBadge status={v.status} />
                  <ChevronRight size={16} className="text-slate-300" />
                </div>
              </div>
            </li>
          ))
        )}
        {!loading && !visits.length && (
          <li className="panel p-8 text-center">
            <div className="inline-flex p-3 rounded-2xl bg-slate-100 text-slate-500 mb-2">
              <ClipboardList size={22} />
            </div>
            <p className="font-semibold text-sm">No visitor records found</p>
            <p className="muted text-xs mt-1">
              {activeCount > 0 ? 'Try adjusting or clearing your active filters.' : 'Visitor registrations will appear here.'}
            </p>
          </li>
        )}
      </ul>

      {/* Desktop: structured table */}
      <div className="hidden lg:block panel table-wrap">
        <table className="min-w-[840px]">
          <thead>
            <tr>
              <th>Visitor</th>
              <th>Organization</th>
              <th>Host</th>
              <th>Registered</th>
              <th>Status</th>
              <th>Checkout</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <SkeletonRows cols={7} rows={6} />
            ) : (
              visits.map(v => (
                <tr key={v.id} onClick={() => setSelected(v)} className="cursor-pointer">
                  <td>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="avatar !w-9 !h-9 !text-xs shrink-0">{v.full_name?.[0]?.toUpperCase() || '?'}</div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate max-w-[180px]">{v.full_name}</p>
                        <p className="text-xs muted truncate">{v.mobile_number}</p>
                      </div>
                    </div>
                  </td>
                  <td className="max-w-[180px] truncate">{v.organization}</td>
                  <td className="max-w-[160px] truncate font-medium text-slate-800">{v.host_name}</td>
                  <td>
                    <p className="text-sm font-medium text-slate-800">{timeAgo(v.created_at)}</p>
                    <p className="text-xs muted">{short(v.created_at)}</p>
                  </td>
                  <td>
                    <StatusBadge status={v.status} />
                  </td>
                  <td>
                    {v.checkout_at ? (
                      <>
                        <p className="text-sm font-medium text-slate-800">{timeAgo(v.checkout_at)}</p>
                        <p className="text-xs muted">{short(v.checkout_at)}</p>
                      </>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="text-right" onClick={e => e.stopPropagation()}>
                    {v.status === 'PENDING' ? (
                      <button
                        type="button"
                        className="btn btn-primary !py-1.5 !px-3 text-xs"
                        onClick={() => setSelected(v)}
                        aria-label={`Review request for ${v.full_name}`}
                      >
                        Review
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary !py-1.5 !px-2.5 text-xs"
                        onClick={() => setSelected(v)}
                        aria-label={`View details for ${v.full_name}`}
                      >
                        <Eye size={14} /> Details
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
            {!loading && !visits.length && (
              <tr>
                <td colSpan="7" className="text-center py-12">
                  <div className="inline-flex p-3 rounded-2xl bg-slate-100 text-slate-500 mb-2">
                    <ClipboardList size={22} />
                  </div>
                  <p className="font-semibold text-sm">No visitor records found</p>
                  <p className="muted text-xs mt-1">
                    {activeCount > 0 ? 'Try clearing or widening your search filters.' : 'Visitor registrations will show up here.'}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {!loading && pagination.total > 0 && (
        <PaginationBar
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          pageSize={pagination.pageSize}
          onPageChange={next => {
            setPage(next);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {selected && <VisitorDetailsModal visit={selected} busy={busy} error={error} onClose={() => setSelected(null)} onDecide={decide} />}
    </>
  );
}

function getPageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [1];
  if (current > 3) pages.push('…');
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) pages.push(p);
  if (current < total - 2) pages.push('…');
  pages.push(total);
  return pages;
}

function PaginationBar({ page, totalPages, total, pageSize, onPageChange }) {
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const pages = getPageNumbers(page, totalPages);

  return (
    <div className="panel mt-4 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs sm:text-sm muted">
        Showing <span className="font-semibold text-slate-800">{start}–{end}</span> of{' '}
        <span className="font-semibold text-slate-800">{total}</span>
      </p>

      {totalPages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Pagination">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="btn btn-secondary !py-1.5 !px-2.5 text-xs"
            aria-label="Previous page"
          >
            <ChevronLeft size={15} />
            <span className="hidden sm:inline">Previous</span>
          </button>

          <div className="hidden min-[420px]:flex items-center gap-1">
            {pages.map((p, idx) =>
              p === '…' ? (
                <span key={`gap-${idx}`} className="px-2 text-xs muted select-none">
                  …
                </span>
              ) : (
                <button
                  key={p}
                  type="button"
                  onClick={() => onPageChange(p)}
                  aria-current={p === page ? 'page' : undefined}
                  className={`min-w-8 h-8 px-2 rounded-lg text-xs font-semibold transition-colors ${
                    p === page ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {p}
                </button>
              )
            )}
          </div>

          <span className="min-[420px]:hidden text-xs font-medium text-slate-600 px-2">
            {page} / {totalPages}
          </span>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="btn btn-secondary !py-1.5 !px-2.5 text-xs"
            aria-label="Next page"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight size={15} />
          </button>
        </nav>
      )}
    </div>
  );
}

function ModalField({icon:Icon,label,children,full=false}){
  return (
    <div className={`rounded-xl border border-slate-100 bg-slate-50/70 p-3 ${full?'sm:col-span-2':''}`}>
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        <Icon size={12} className="shrink-0"/>
        <span>{label}</span>
      </div>
      <div className="mt-1 text-sm font-medium text-slate-900 break-words min-w-0">{children}</div>
    </div>
  );
}

function VisitorDetailsModal({visit,busy,error,onClose,onDecide}){
  const [photo,setPhoto]=useState({url:null,loading:true,error:''});
  const [photoAttempt,setPhotoAttempt]=useState(0);

  useEffect(()=>{
    let cancelled=false;
    setPhoto({url:null,loading:true,error:''});
    api.get(`/admin/visits/${visit.id}/photo`)
      .then(r=>{if(!cancelled)setPhoto({url:r.data.photoUrl||null,loading:false,error:''});})
      .catch(e=>{if(!cancelled)setPhoto({url:null,loading:false,error:messageOf(e)});});
    return()=>{cancelled=true;};
  },[visit.id,photoAttempt]);

  const refCode=visit.id?`#${String(visit.id).slice(0,8).toUpperCase()}`:'—';
  const timeline=[
    {label:'Registered',value:short(visit.created_at),active:true},
    {label:'Decision',value:visit.decision_at?short(visit.decision_at):visit.status==='PENDING'?'Awaiting review':visit.status==='EXPIRED'?'Expired after 30m':'—',active:Boolean(visit.decision_at)},
    {label:'Checkout',value:visit.checkout_at?short(visit.checkout_at):visit.status==='APPROVED'?'Not checked out':'—',active:Boolean(visit.checkout_at)}
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card !p-0 overflow-hidden !max-w-3xl flex flex-col max-h-[92vh] sm:max-h-[90vh]" role="dialog" aria-modal="true" aria-label="Visitor details" onClick={e=>e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-slate-100 bg-slate-50/60 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="avatar !w-10 !h-10 sm:!w-11 sm:!h-11 !text-sm sm:!text-base shrink-0">{visit.full_name?.[0]?.toUpperCase()||'?'}</div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-xl font-bold text-slate-900 truncate">{visit.full_name}</h2>
                <StatusBadge status={visit.status}/>
              </div>
              <p className="text-xs sm:text-sm muted truncate mt-0.5">{visit.organization}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-2 -mr-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors shrink-0">
            <X size={18}/>
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0">
          <div className="grid md:grid-cols-5 gap-5 items-start">
            {/* Live photo */}
            <div className="md:col-span-2">
              <div className="relative aspect-[4/3] md:aspect-[3/4] w-full overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
                {photo.loading ? (
                  <div className="skeleton w-full h-full flex items-center justify-center">
                    <Loader2 size={24} className="animate-spin text-slate-400"/>
                  </div>
                ) : photo.url ? (
                  <>
                    <img src={photo.url} alt={visit.full_name} className="w-full h-full object-cover"/>
                    <span className="absolute bottom-2.5 left-2.5 rounded-full bg-slate-900/75 backdrop-blur-sm text-white text-[11px] font-medium px-2.5 py-1">
                      Live capture
                    </span>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400 p-4 text-center">
                    <User size={28}/>
                    <span className="text-xs font-medium">{photo.error || 'Photo unavailable'}</span>
                    {photo.error && (
                      <button type="button" onClick={()=>setPhotoAttempt(a=>a+1)} className="btn btn-secondary !py-1 !px-2.5 text-xs mt-1">
                        <RefreshCw size={12}/> Retry
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Structured details & timestamps */}
            <div className="md:col-span-3 space-y-4 min-w-0">
              <div className="grid sm:grid-cols-2 gap-2.5">
                <ModalField icon={Phone} label="Mobile number">
                  {visit.mobile_number ? (
                    <a href={`tel:${visit.mobile_number}`} className="text-blue-700 hover:underline">{visit.mobile_number}</a>
                  ) : '—'}
                </ModalField>
                <ModalField icon={Building2} label="Organization">{visit.organization||'—'}</ModalField>
                <ModalField icon={UserRound} label="Host / Visiting">{visit.host_name||'—'}</ModalField>
                <ModalField icon={Hash} label="Visit reference">{refCode}</ModalField>
                <ModalField icon={FileText} label="Purpose of visit" full>
                  <span className="whitespace-pre-line font-normal text-slate-700">{visit.purpose||'—'}</span>
                </ModalField>
              </div>

              <div className="rounded-xl border border-slate-100 bg-white p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2.5">
                  <Clock3 size={12}/>
                  <span>Visit timeline</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {timeline.map(t=>(
                    <div key={t.label} className="rounded-lg bg-slate-50 px-3 py-2">
                      <p className="text-[11px] font-medium text-slate-400">{t.label}</p>
                      <p className={`text-xs font-semibold mt-0.5 ${t.active?'text-slate-800':'text-slate-500'}`}>{t.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {error&&<div role="alert" className="alert alert-error mt-4">{error}</div>}
        </div>

        {/* Footer actions */}
        <div className="px-5 py-4 sm:px-6 border-t border-slate-100 bg-slate-50/60 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
          {visit.status==='PENDING' ? (
            <>
              <button type="button" disabled={busy} onClick={()=>onDecide('reject')} className="btn btn-danger flex-1 sm:flex-initial sm:min-w-32">
                {busy?<Loader2 size={16} className="animate-spin"/>:<X size={16}/>} Reject
              </button>
              <button type="button" disabled={busy} onClick={()=>onDecide('approve')} className="btn btn-primary flex-1 sm:flex-initial sm:min-w-36">
                {busy?<Loader2 size={16} className="animate-spin"/>:<Check size={16}/>} Approve visit
              </button>
            </>
          ) : (
            <button type="button" onClick={onClose} className="btn btn-secondary w-full sm:w-auto">Close</button>
          )}
        </div>
      </div>
    </div>
  );
}