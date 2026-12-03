import { loginSchema, parse } from '../validators/schemas.js'; import { login } from '../services/authService.js'; import { asyncHandler } from '../utils/errors.js';
export const signIn = asyncHandler(async (req,res) => res.json(await login(parse(loginSchema, req.body))));
export const me = (req,res) => res.json({ user:req.user });