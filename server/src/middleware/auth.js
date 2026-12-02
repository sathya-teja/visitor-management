import jwt from 'jsonwebtoken';
import { supabase } from '../config/supabase.js';
import { asyncHandler, AppError } from '../utils/errors.js';
export const authenticate = asyncHandler(async (req,_res,next) => {
  const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null;
  if (!token) throw new AppError('Authentication required',401);
  let payload; try { payload = jwt.verify(token, process.env.JWT_SECRET); } catch { throw new AppError('Invalid or expired session',401); }
  const { data, error } = await supabase.from('admin_users').select('id,name,email,role,is_active').eq('id',payload.sub).single();
  if (error || !data || !data.is_active) throw new AppError('Account unavailable',401);
  req.user = data; next();
});
export const allowRoles = (...roles) => (req,_res,next) => roles.includes(req.user?.role) ? next() : next(new AppError('Insufficient permissions',403));
