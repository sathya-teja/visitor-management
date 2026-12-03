const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CHECKED_OUT'];
const clean = v => String(v).replace(/[(),%\\]/g, ' ').trim().slice(0, 80);
const toIso = v => { const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d.toISOString(); };

export function applyVisitFilters(q, { status, search, host, from, to } = {}) {
  if (status && STATUSES.includes(String(status))) q = q.eq('status', String(status));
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