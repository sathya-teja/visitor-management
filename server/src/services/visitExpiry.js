import { supabase } from '../config/supabase.js';

export const PENDING_TTL_MS = 30 * 60 * 1000;
const SWEEP_GAP_MS = 15 * 1000;

let lastSweepAt = 0;
let inFlight = null;
let constraintUnsupported = false;

export const pendingCutoffIso = () => new Date(Date.now() - PENDING_TTL_MS).toISOString();

export function isExpiredPending(visit) {
  if (!visit || visit.status !== 'PENDING' || !visit.created_at) return false;
  return Date.now() - new Date(visit.created_at).getTime() >= PENDING_TTL_MS;
}

export const normalizeVisitStatus = visit => (isExpiredPending(visit) ? { ...visit, status: 'EXPIRED' } : visit);

/**
 * Transitions stale PENDING visits (>= 30 minutes old) to EXPIRED in Supabase.
 * Safe to call repeatedly: throttled and gracefully skips DB writes if the
 * 002_expire_pending.sql check constraint migration has not been applied yet.
 */
export async function expireStaleVisits({ force = false } = {}) {
  if (constraintUnsupported) return 0;
  const now = Date.now();
  if (!force && now - lastSweepAt < SWEEP_GAP_MS) return 0;
  if (inFlight) return inFlight;

  lastSweepAt = now;
  inFlight = (async () => {
    try {
      const { data, error } = await supabase
        .from('visits')
        .update({ status: 'EXPIRED' })
        .eq('status', 'PENDING')
        .lte('created_at', pendingCutoffIso())
        .select('id');

      if (error) {
        if (error.code === '23514') {
          constraintUnsupported = true;
          return 0;
        }
        console.error('Failed to expire stale pending visits:', error.message);
        return 0;
      }

      if (data?.length) {
        const { error: auditErr } = await supabase.from('audit_logs').insert(
          data.map(v => ({
            visit_id: v.id,
            action: 'VISIT_EXPIRED',
            metadata: { reason: 'Timed out after 30 minutes' }
          }))
        );
        if (auditErr) console.error('Failed to log expired visits:', auditErr.message);
      }

      return data?.length || 0;
    } catch (err) {
      console.error('Error sweeping expired visits:', err.message);
      return 0;
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}
