import { z } from 'zod';
export const visitorSchema = z.object({ fullName:z.string().trim().min(2).max(100), mobileNumber:z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/), organization:z.string().trim().min(2).max(120), purpose:z.string().trim().min(3).max(500), hostName:z.string().trim().min(2).max(100) });
export const loginSchema = z.object({ email:z.string().email().max(255), password:z.string().min(1).max(200) });
export const adminSchema = z.object({ name:z.string().trim().min(2).max(100), email:z.string().email().max(255), password:z.string().min(12).max(200), role:z.enum(['ADMIN']) });
