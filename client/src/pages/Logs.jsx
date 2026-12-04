import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock3,
  Download,
  LogOut,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserX,
  XCircle
} from 'lucide-react';
import api, { messageOf } from '../services/api';
import { Alert, SkeletonRows } from '../layouts/ui';
import { timeAgo } from '../utils/format';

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

const ACTION_META = {
  VISITOR_REGISTERED: {
    label: 'Visitor registered',
    category: 'visitor',
    badge: 'bg-blue-50 text-blue-700 ring-blue-200/70',
    accent: 'border-l-blue-500',
    iconBg: 'bg-blue-50 text-blue-600',
    Icon: UserPlus
  },
  VISIT_APPROVED: {
    label: 'Visit approved',
    category: 'decision',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200/70',
    accent: 'border-l-emerald-500',
    iconBg: 'bg-emerald-50 text-emerald-600',
    Icon: CheckCircle2
  },
  VISIT_REJECTED: {
    label: 'Visit rejected',
    category: 'decision',
    badge: 'bg-rose-50 text-rose-700 ring-rose-200/70',
    accent: 'border-l-rose-500',
    iconBg: 'bg-rose-50 text-rose-600',
    Icon: XCircle
  },
  VISITOR_CHECKED_OUT: {
    label: 'Visitor checked out',
    category: 'visitor',
    badge: 'bg-sky-50 text-sky-700 ring-sky-200/70',
    accent: 'border-l-sky-500',
    iconBg: 'bg-sky-50 text-sky-600',
    Icon: LogOut
  },
  VISIT_EXPIRED: {
    label: 'Request expired',
    category: 'visitor',
    badge: 'bg-slate-100 text-slate-700 ring-slate-200/70',
    accent: 'border-l-slate-400',
    iconBg: 'bg-slate-100 text-slate-600',
    Icon: Clock3
  },
  VISITS_EXPORTED: {
    label: 'Records exported',
    category: 'export',
    badge: 'bg-violet-50 text-violet-700 ring-violet-200/70',
    accent: 'border-l-violet-500',
    iconBg: 'bg-violet-50 text-violet-600',
    Icon: Download
  },
  ADMIN_CREATED: {
    label: 'Admin created',
    category: 'admin',
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200/70',
    accent: 'border-l-indigo-500',
    iconBg: 'bg-indigo-50 text-indigo-600',
    Icon: ShieldCheck
  },
  ADMIN_ACTIVATED: {
    label: 'Admin activated',
    category: 'admin',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200/70',
    accent: 'border-l-emerald-500',
    iconBg: 'bg-emerald-50 text-emerald-600',
    Icon: UserCheck
  },
  ADMIN_DEACTIVATED: {
    label: 'Admin deactivated',
    category: 'admin',
    badge: 'bg-rose-50 text-rose-700 ring-rose-200/70',
    accent: 'border-l-rose-500',
    iconBg: 'bg-rose-50 text-rose-600',
    Icon: UserX
  }
};

const CATEGORIES = [
  { id: 'all', label: 'All events' },
  { id: 'visitor', label: 'Visitor activity' },
  { id: 'decision', label: 'Approvals & rejections' },
  { id: 'export', label: 'Exports' },
  { id: 'admin', label: 'Admin accounts' }
];

function getActionMeta(action) {
  return (
    ACTION_META[action] || {
      label: String(action || 'Event').replace(/_/g, ' '),
      category: 'other',
      badge: 'bg-slate-100 text-slate-700 ring-slate-200/70',
      accent: 'border-l-slate-400',
      iconBg: 'bg-slate-100 text-slate-600',
      Icon: ShieldAlert
    }
  );
}

function buildDetailChips(log) {
  const m = log.metadata;
  if (!m || typeof m !== 'object') return [];

  if (log.action === 'VISITS_EXPORTED') {
    const chips = [];
    if (m.format) chips.push({ key: 'Format', value: String(m.format).toUpperCase() });
    if (m.count !== undefined) chips.push({ key: 'Rows', value: `${m.count} record${m.count === 1 ? '' : 's'}` });
    if (m.filters && typeof m.filters === 'object') {
      Object.entries(m.filters)
        .filter(([, v]) => v !== undefined && v !== null && v !== '')
        .forEach(([k, v]) => chips.push({ key: `Filter (${k})`, value: String(v) }));
    }
    return chips;
  }

  return Object.entries(m)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => {
      if (k === 'adminId') {
        const s = String(v);
        return { key: 'Account', value: `#${s.slice(0, 8).toUpperCase()}`, title: s };
      }
      const val =
        typeof v === 'object'
          ? Object.entries(v)
              .filter(([, x]) => x !== undefined && x !== null && x !== '')
              .map(([a, b]) => `${a}: ${b}`)
              .join(', ') || 'none'
          : String(v);
      return { key: k, value: val };
    });
}

function ActionBadge({ action }) {
  const { label, badge, iconBg, Icon } = getActionMeta(action);
  return (
    <div className="inline-flex items-center gap-2">
      <span className={`p-1.5 rounded-lg shrink-0 ${iconBg}`}>
        <Icon size={14} />
      </span>
      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset whitespace-nowrap ${badge}`}>
        {label}
      </span>
    </div>
  );
}

function ActorCell({ actor }) {
  if (!actor) {
    return (
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="avatar !w-8 !h-8 !text-xs !bg-slate-100 !text-slate-600 shrink-0">V</span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-700 truncate">Visitor / Self-service</p>
          <p className="text-xs muted truncate">Public portal</p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <span className="avatar !w-8 !h-8 !text-xs shrink-0">{actor.name?.[0]?.toUpperCase() || 'A'}</span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-900 truncate">{actor.name}</p>
        {actor.email && <p className="text-xs muted truncate">{actor.email}</p>}
      </div>
    </div>
  );
}

function DetailChips({ log }) {
  const chips = buildDetailChips(log);
  if (!chips.length) return <span className="text-slate-400 text-xs">—</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {chips.map((c, idx) => (
        <span
          key={`${c.key}-${idx}`}
          title={c.title}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-xs text-slate-700 break-all"
        >
          <span className="font-semibold text-slate-500">{c.key}:</span>
          <span>{c.value}</span>
        </span>
      ))}
    </div>
  );
}

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const load = () => {
    setLoading(true);
    setError('');
    return api
      .get('/admin/logs')
      .then(r => setLogs(r.data.logs || []))
      .catch(e => setError(messageOf(e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter(l => {
      const meta = getActionMeta(l.action);
      if (category !== 'all' && meta.category !== category) return false;
      if (!q) return true;
      const haystack = [
        l.action,
        meta.label,
        l.admin_users?.name,
        l.admin_users?.email,
        l.visits?.full_name,
        l.metadata ? JSON.stringify(l.metadata) : ''
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [logs, search, category]);

  const hasFilters = Boolean(search.trim() || category !== 'all');

  return (
    <>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5 sm:mb-6">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold">Audit logs</h1>
          <p className="muted text-sm mt-1">Chronological record of visitor activity, approvals, exports and account changes.</p>
        </div>
        <button type="button" onClick={load} disabled={loading} className="btn btn-secondary w-full sm:w-auto shrink-0">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {/* Filter toolbar */}
      <div className="panel p-3 sm:p-4 mb-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-0 sm:min-w-64">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by actor, visitor, action or details"
              className="field pl-10"
            />
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('all');
              }}
              className="btn btn-secondary !py-2 text-sm"
            >
              <RotateCcw size={14} /> Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter audit events by category">
          {CATEGORIES.map(c => {
            const active = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(c.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <Alert className="mb-4" onRetry={load}>
          {error}
        </Alert>
      )}

      <p className="text-xs muted mb-2" aria-live="polite">
        {loading
          ? 'Loading audit events…'
          : hasFilters
            ? `Showing ${filtered.length} matching event${filtered.length === 1 ? '' : 's'} (out of latest ${logs.length})`
            : `Showing the latest ${logs.length} event${logs.length === 1 ? '' : 's'}`}
        {!loading && filtered.length > 0 && <span className="lg:hidden"> · swipe sideways to view all columns</span>}
      </p>

      {/* Table view (all screen sizes) */}
      <div className="panel table-wrap">
        <table className="min-w-[820px]">
          <thead>
            <tr>
              <th>Event</th>
              <th>Performed by</th>
              <th>Visitor</th>
              <th>Details</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {loading && <SkeletonRows cols={5} rows={6} />}
            {!loading &&
              filtered.map(l => (
                <tr key={l.id}>
                  <td>
                    <ActionBadge action={l.action} />
                  </td>
                  <td className="max-w-[220px]">
                    <ActorCell actor={l.admin_users} />
                  </td>
                  <td>
                    {l.visits?.full_name ? (
                      l.visit_id ? (
                        <Link to={`/admin/visits?open=${l.visit_id}`} className="font-medium text-blue-700 hover:underline">
                          {l.visits.full_name}
                        </Link>
                      ) : (
                        <span className="font-medium text-slate-900">{l.visits.full_name}</span>
                      )
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="!whitespace-normal min-w-[220px]">
                    <DetailChips log={l} />
                  </td>
                  <td>
                    <p className="text-sm font-medium text-slate-800">{timeAgo(l.created_at)}</p>
                    <p className="text-xs muted">{short(l.created_at)}</p>
                  </td>
                </tr>
              ))}
            {!loading && !error && !filtered.length && (
              <tr>
                <td colSpan="5" className="text-center py-12">
                  <div className="inline-flex p-3 rounded-2xl bg-slate-100 text-slate-500 mb-2">
                    <ScrollText size={22} />
                  </div>
                  <p className="font-semibold text-sm">{hasFilters ? 'No matching audit events' : 'No audit events recorded yet'}</p>
                  <p className="muted text-xs mt-1">
                    {hasFilters ? 'Try adjusting your search query or selected category.' : 'Recorded activity will show up here automatically.'}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}