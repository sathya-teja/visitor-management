import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  Building2,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  FileText,
  Hash,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  User,
  UserRound,
  XCircle
} from 'lucide-react';
import api, { messageOf } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { Alert } from '../layouts/ui';

const POLL_MS = 8000;

const formatDateTime = value =>
  value
    ? new Date(value).toLocaleString([], {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      })
    : '—';

const STATUS_META = {
  PENDING: {
    title: 'Awaiting administrator review',
    subtitle: 'Your host or front-desk administrator has been notified.',
    banner: 'bg-amber-50/90 border-amber-100 text-amber-950',
    iconWrap: 'bg-amber-100 text-amber-700',
    Icon: Clock3
  },
  APPROVED: {
    title: 'Approved for entry',
    subtitle: 'Please proceed as instructed by your host and check out when leaving.',
    banner: 'bg-emerald-50/90 border-emerald-100 text-emerald-950',
    iconWrap: 'bg-emerald-100 text-emerald-700',
    Icon: CheckCircle2
  },
  REJECTED: {
    title: 'Request not approved',
    subtitle: 'Please contact your host or reception desk if you need assistance.',
    banner: 'bg-rose-50/90 border-rose-100 text-rose-950',
    iconWrap: 'bg-rose-100 text-rose-700',
    Icon: XCircle
  },
  CHECKED_OUT: {
    title: 'Visit completed',
    subtitle: 'Your checkout has been recorded. Thank you for visiting.',
    banner: 'bg-sky-50/90 border-sky-100 text-sky-950',
    iconWrap: 'bg-sky-100 text-sky-700',
    Icon: LogOut
  },
  EXPIRED: {
    title: 'Request expired',
    subtitle: 'This request was not reviewed within 30 minutes and has expired.',
    banner: 'bg-slate-100/90 border-slate-200 text-slate-900',
    iconWrap: 'bg-slate-200 text-slate-600',
    Icon: Clock3
  }
};

function DetailItem({ icon: Icon, label, value, full = false }) {
  return (
    <div className={`rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 ${full ? 'sm:col-span-2' : ''}`}>
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        <Icon size={13} className="shrink-0" />
        <span>{label}</span>
      </div>
      <p className="mt-1 text-sm font-medium text-slate-900 break-words whitespace-pre-line">{value || '—'}</p>
    </div>
  );
}

function TimelineStep({ title, time, state, last = false }) {
  const dot =
    state === 'done'
      ? 'bg-emerald-500 ring-emerald-100'
      : state === 'rejected'
        ? 'bg-rose-500 ring-rose-100'
        : state === 'active'
          ? 'bg-amber-500 ring-amber-100 animate-pulse'
          : 'bg-slate-300 ring-slate-100';

  return (
    <li className="relative flex gap-3.5 pb-5 last:pb-0">
      {!last && <span className="absolute left-[7px] top-4 bottom-0 w-px bg-slate-200" aria-hidden="true" />}
      <span className={`relative z-10 mt-1 h-3.5 w-3.5 shrink-0 rounded-full ring-4 ${dot}`} aria-hidden="true" />
      <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5">
        <span className={`text-sm font-medium ${state === 'upcoming' ? 'text-slate-400' : 'text-slate-800'}`}>{title}</span>
        <span className="text-xs text-slate-500">{time}</span>
      </div>
    </li>
  );
}

function StatusSkeleton() {
  return (
    <div className="panel overflow-hidden p-6 space-y-5" aria-hidden="true">
      <div className="flex items-center gap-3">
        <div className="skeleton h-11 w-11 rounded-xl shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-4 w-44" />
          <div className="skeleton h-3 w-64 max-w-full" />
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="skeleton h-16 rounded-xl" />
        <div className="skeleton h-16 rounded-xl" />
        <div className="skeleton h-16 rounded-xl" />
        <div className="skeleton h-16 rounded-xl" />
        <div className="skeleton h-20 rounded-xl sm:col-span-2" />
      </div>
      <div className="skeleton h-24 rounded-xl" />
    </div>
  );
}

export default function Status() {
  const { token } = useParams();
  const loc = useLocation();
  const [visit, setVisit] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const r = await api.get(`/public/visits/status/${token}`);
        setVisit(r.data.visit);
        setError('');
      } catch (e) {
        if (e.response?.status === 404) {
          setStopped(true);
          setError(messageOf(e));
        } else if (!silent) {
          setError(messageOf(e));
        }
      } finally {
        if (!silent) setRefreshing(false);
      }
    },
    [token]
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (visit?.status !== 'PENDING' || stopped) return;
    const tick = () => {
      if (!document.hidden) load(true);
    };
    const id = setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [visit?.status, stopped, load]);

  const checkout = async () => {
    setBusy(true);
    setError('');
    try {
      await api.post(`/public/visits/checkout/${token}`);
      await load();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard may be unavailable in restricted contexts */
    }
  };

  const meta = visit ? STATUS_META[visit.status] || STATUS_META.PENDING : null;
  const StatusIcon = meta?.Icon || Clock3;
  const refCode = visit?.id ? `#${String(visit.id).slice(0, 8).toUpperCase()}` : '—';

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 via-slate-50 to-slate-50 py-6 sm:py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-full pl-1.5 pr-3.5 py-1.5 shadow-sm mb-3">
            <span className="bg-blue-600 text-white p-1.5 rounded-full">
              <ShieldCheck size={16} />
            </span>
            <span className="text-sm font-semibold">
              Visitor<span className="text-blue-600">Desk</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Visitor pass &amp; status</h1>
          <p className="muted text-sm mt-1">Keep this private link to check your approval or record checkout.</p>
        </div>

        {loc.state?.newVisit && (
          <Alert type="success" className="mb-4">
            Your visit request has been submitted. Bookmark or copy this page link for updates and checkout.
          </Alert>
        )}

        {error && (
          <Alert type="error" onRetry={!stopped ? () => load() : undefined} className="mb-4">
            <div>
              <p className="font-medium">{error}</p>
              {stopped && (
                <Link to="/register" className="inline-block mt-1 text-xs font-semibold underline">
                  Register a new visit
                </Link>
              )}
            </div>
          </Alert>
        )}

        {!visit && !error && <StatusSkeleton />}

        {visit && meta && (
          <div className="panel overflow-hidden">
            {/* Status header banner */}
            <div className={`border-b px-5 py-4 sm:px-7 sm:py-5 ${meta.banner}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className={`p-2.5 rounded-xl shrink-0 ${meta.iconWrap}`}>
                    <StatusIcon size={22} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold leading-snug">{meta.title}</h2>
                      <StatusBadge status={visit.status} />
                    </div>
                    <p className="text-sm opacity-85 mt-0.5">{meta.subtitle}</p>
                  </div>
                </div>
              </div>

              {visit.status === 'PENDING' && (
                <div className="mt-3 pt-3 border-t border-amber-200/70 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800">
                  <span className="inline-flex items-center gap-2 font-medium">
                    <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                    Auto-updating live · expires after 30 min if unreviewed
                  </span>
                  <button
                    type="button"
                    onClick={() => load()}
                    disabled={refreshing}
                    className="inline-flex items-center gap-1.5 font-semibold hover:underline"
                  >
                    <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
                    {refreshing ? 'Checking…' : 'Check now'}
                  </button>
                </div>
              )}
            </div>

            <div className="p-5 sm:p-7 space-y-6">
              {/* Visitor identity bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-100">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="avatar !w-11 !h-11 !text-base shrink-0">
                    {visit.full_name?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-base text-slate-900 truncate">{visit.full_name}</p>
                    <p className="text-sm muted truncate">{visit.organization || 'Visitor'}</p>
                  </div>
                </div>

                <button type="button" onClick={copyLink} className="btn btn-secondary !py-2 !px-3 text-xs">
                  {copied ? (
                    <>
                      <Check size={14} className="text-emerald-600" /> Link copied
                    </>
                  ) : (
                    <>
                      <Copy size={14} /> Copy status link
                    </>
                  )}
                </button>
              </div>

              {/* Structured visit details */}
              <section aria-labelledby="visit-details-heading">
                <h3 id="visit-details-heading" className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Visit details
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <DetailItem icon={User} label="Visitor name" value={visit.full_name} />
                  <DetailItem icon={Building2} label="Organization" value={visit.organization} />
                  <DetailItem icon={UserRound} label="Host / Person visiting" value={visit.host_name} />
                  <DetailItem icon={Hash} label="Pass reference" value={refCode} />
                  <DetailItem icon={FileText} label="Purpose of visit" value={visit.purpose} full />
                </div>
              </section>

              {visit.status === 'REJECTED' && visit.rejection_reason && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-sm text-rose-900">
                  <p className="text-xs font-semibold uppercase tracking-wide text-rose-700 mb-1">Reason provided</p>
                  <p className="break-words">{visit.rejection_reason}</p>
                </div>
              )}

              {/* Visit timeline */}
              <section aria-labelledby="visit-timeline-heading" className="pt-1">
                <h3 id="visit-timeline-heading" className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3.5">
                  Activity timeline
                </h3>
                <ol className="m-0 p-0 list-none">
                  <TimelineStep title="Registration submitted" time={formatDateTime(visit.created_at)} state="done" />
                  <TimelineStep
                    title={
                      visit.status === 'REJECTED'
                        ? 'Request declined'
                        : visit.status === 'EXPIRED'
                          ? 'Request expired'
                          : visit.decision_at
                            ? 'Request approved'
                            : 'Administrator review'
                    }
                    time={
                      visit.decision_at
                        ? formatDateTime(visit.decision_at)
                        : visit.status === 'EXPIRED'
                          ? formatDateTime(new Date(new Date(visit.created_at).getTime() + 30 * 60 * 1000))
                          : 'Waiting for decision…'
                    }
                    state={
                      visit.status === 'REJECTED' || visit.status === 'EXPIRED'
                        ? 'rejected'
                        : visit.decision_at
                          ? 'done'
                          : 'active'
                    }
                    last={visit.status === 'REJECTED' || visit.status === 'EXPIRED'}
                  />
                  {visit.status !== 'REJECTED' && visit.status !== 'EXPIRED' && (
                    <TimelineStep
                      title="Visitor checkout"
                      time={
                        visit.checkout_at
                          ? formatDateTime(visit.checkout_at)
                          : visit.status === 'APPROVED'
                            ? 'Available when leaving'
                            : 'Pending approval'
                      }
                      state={visit.checkout_at ? 'done' : 'upcoming'}
                      last
                    />
                  )}
                </ol>
              </section>

              {/* Actions */}
              {visit.status === 'APPROVED' && (
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <button type="button" onClick={checkout} disabled={busy} className="btn btn-primary w-full !py-3">
                    {busy ? (
                      <>
                        <Loader2 size={17} className="animate-spin" /> Recording checkout…
                      </>
                    ) : (
                      <>
                        <LogOut size={17} /> Check out now
                      </>
                    )}
                  </button>
                  <p className="text-xs muted text-center">Press this button once you leave the premises.</p>
                </div>
              )}

              {(visit.status === 'CHECKED_OUT' || visit.status === 'REJECTED' || visit.status === 'EXPIRED') && (
                <div className="pt-4 border-t border-slate-100 text-center">
                  <Link to="/register" className="btn btn-secondary w-full sm:w-auto">
                    Register another visit
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        <p className="text-center text-xs muted mt-6">Secure visitor pass • Do not share this URL publicly</p>
      </div>
    </div>
  );
}
