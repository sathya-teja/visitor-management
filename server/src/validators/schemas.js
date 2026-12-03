import { z } from 'zod';
import { AppError } from '../utils/errors.js';

// Strips control characters and collapses whitespace. Non-strings become '' so the "required" message fires.
const squash = v => typeof v === 'string'
  ? v.normalize('NFC').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim()
  : '';

const NAME = /^[\p{L}\p{M}][\p{L}\p{M}' ’.-]*$/u;
const ORG = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} &.,'’()\/+@#-]*$/u;
const PHONE_CHARS = /^\+?[0-9 ()-]+$/;

const text = (label, min, max, pattern, patternMsg) => {
  let s = z.string()
    .min(1, `${label} is required.`)
    .min(min, `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be ${max} characters or fewer.`);
  if (pattern) s = s.regex(pattern, patternMsg);
  return z.preprocess(squash, s);
};

const NAME_MSG = label => `${label} can only contain letters, spaces, apostrophes, hyphens and full stops.`;

const email = z.preprocess(
  v => (typeof v === 'string' ? v.trim().toLowerCase() : ''),
  z.string().min(1, 'Email is required.').max(255, 'Email is too long.').email('Enter a valid email address.')
);

export const visitorSchema = z.object({
  fullName: text('Full name', 2, 100, NAME, NAME_MSG('Full name')),
  mobileNumber: z.preprocess(squash, z.string()
    .min(1, 'Mobile number is required.')
    .max(20, 'Mobile number must be 20 characters or fewer.')
    .regex(PHONE_CHARS, 'Mobile number can only contain digits, spaces, + ( ) and -.')
    .refine(v => { const n = v.replace(/\D/g, '').length; return n >= 7 && n <= 15; }, 'Mobile number must contain 7 to 15 digits.')),
  organization: text('Organization', 2, 120, ORG, 'Organization contains characters that are not allowed.'),
  hostName: text('Host name', 2, 100, NAME, NAME_MSG('Host name')),
  purpose: text('Purpose of visit', 3, 500, /[\p{L}\p{N}]/u, 'Purpose of visit must include some letters or numbers.')
});

export const loginSchema = z.object({
  email,
  password: z.preprocess(v => (typeof v === 'string' ? v : ''), z.string().min(1, 'Password is required.').max(200, 'Password is too long.'))
});

export const adminSchema = z.object({
  name: text('Full name', 2, 100, NAME, NAME_MSG('Full name')),
  email,
  password: z.preprocess(v => (typeof v === 'string' ? v : ''), z.string()
    .min(1, 'Password is required.')
    .min(12, 'Password must be at least 12 characters.')
    .max(128, 'Password must be 128 characters or fewer.')
    .regex(/[a-z]/, 'Password needs a lowercase letter.')
    .regex(/[A-Z]/, 'Password needs an uppercase letter.')
    .regex(/\d/, 'Password needs a number.'))
});

// Validates and returns clean data, or throws a 400 carrying one message per field.
export function parse(schema, data) {
  const r = schema.safeParse(data ?? {});
  if (r.success) return r.data;
  const errors = {};
  for (const i of r.error.issues) { const k = i.path[0] ?? '_'; if (!errors[k]) errors[k] = i.message; }
  throw new AppError(Object.values(errors)[0], 400, errors);
}