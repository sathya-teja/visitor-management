import { loginSchema } from '../validators/schemas.js'; import { login } from '../services/authService.js'; import { asyncHandler, AppError } from '../utils/errors.js';
export const signIn = asyncHandler(async (req,res) => { const parsed=loginSchema.safeParse(req.body); if(!parsed.success) throw new AppError('Enter a valid email and password'); res.json(await login(parsed.data)); });
export const me = (req,res) => res.json({ user:req.user });
