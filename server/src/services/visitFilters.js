import { pendingCutoffIso } from './visitExpiry.js';

const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CHECKED_OUT', 'EXPIRED'];
const clean = v => String(v).replace(/[(),%\\]/g, ' ').trim().slice(0, 80);
const toIso = v => { const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d.toISOString(); };

export function applyVisitFilters(q, { status, search, host, from, to } = {}) {
  const s = status ? String(status) : '';
  if (s && STATUSES.includes(s)) {
    const cutoff = pendingCutoffIso();
    if (s === 'PENDING') {
      q = q.eq('status', 'PENDING').gt('created_at', cutoff);
    } else if (s === 'EXPIRED') {
      q = q.or(`status.eq.EXPIRED,and(status.eq.PENDING,created_at.lte.${cutoff})`);
    } else {
      q = q.eq('status', s);
    }
  }
  if (search) {
    const t = clean(search);
    if (t) q = q.or(`full_name.ilike.%${t}%,organization.ilike.%${t}%,host_name.ilike.%${t}%`);
  }
  if (host) { const t = clean(host); if (t) q = q.ilike('host_name', `%${t}%`); }
  const f = from && toIso(from), t2 = to && toIso(to);
  if (f) q = q.gte('created_at', f);
  if (t2) q = q.lte('created_at', t2);
  return q;
}
