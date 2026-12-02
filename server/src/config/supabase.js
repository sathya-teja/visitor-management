import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';
export const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
export { env };
