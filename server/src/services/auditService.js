import { supabase } from '../config/supabase.js';
export async function audit({ actorId=null, visitId=null, action, metadata={} }) {
  const { error } = await supabase.from('audit_logs').insert({ actor_id:actorId, visit_id:visitId, action, metadata });
  if (error) throw error;
}
