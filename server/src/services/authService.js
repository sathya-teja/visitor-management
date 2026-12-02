import bcrypt from 'bcryptjs'; import jwt from 'jsonwebtoken';
import { supabase, env } from '../config/supabase.js'; import { AppError } from '../utils/errors.js';
export async function login({email,password}) {
  let account;
  if (email.toLowerCase() === process.env.SUPER_ADMIN_EMAIL.toLowerCase()) {
    if (password !== process.env.SUPER_ADMIN_PASSWORD) throw new AppError('Invalid email or password',401);
    const { data, error } = await supabase.from('admin_users').upsert({ name:process.env.SUPER_ADMIN_NAME || 'Super Administrator', email:process.env.SUPER_ADMIN_EMAIL.toLowerCase(), password_hash:await bcrypt.hash(password,12), role:'SUPER_ADMIN', is_active:true }, { onConflict:'email' }).select('id,name,email,role,is_active').single();
    if (error) throw error; account = data;
  } else {
    const { data, error } = await supabase.from('admin_users').select('*').eq('email',email.toLowerCase()).single();
    if (error || !data || !data.is_active || !await bcrypt.compare(password,data.password_hash)) throw new AppError('Invalid email or password',401);
    account = data;
  }
  const token = jwt.sign({ sub:account.id, role:account.role }, process.env.JWT_SECRET, { expiresIn:env.jwtExpiresIn });
  return { token, user:{ id:account.id,name:account.name,email:account.email,role:account.role } };
}
