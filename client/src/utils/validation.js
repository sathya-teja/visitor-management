// Keep these rules and messages in sync with server/src/validators/schemas.js.
export const squash = s => String(s ?? '').normalize('NFC').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();

const NAME = /^[\p{L}\p{M}][\p{L}\p{M}' ’.-]*$/u;
const ORG = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} &.,'’()\/+@#-]*$/u;
const PHONE_CHARS = /^\+?[0-9 ()-]+$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const length = (v, label, min, max) =>
  !v ? `${label} is required.`
  : v.length < min ? `${label} must be at least ${min} characters.`
  : v.length > max ? `${label} must be ${max} characters or fewer.`
  : '';

const person = (label, max) => raw => {
  const v = squash(raw);
  return length(v, label, 2, max) || (NAME.test(v) ? '' : `${label} can only contain letters, spaces, apostrophes, hyphens and full stops.`);
};

const emailRule = raw => {
  const v = String(raw ?? '').trim();
  return !v ? 'Email is required.' : v.length > 255 ? 'Email is too long.' : EMAIL.test(v) ? '' : 'Enter a valid email address.';
};

const passwordRule = v =>
  !v ? 'Password is required.'
  : v.length < 12 ? 'Password must be at least 12 characters.'
  : v.length > 128 ? 'Password must be 128 characters or fewer.'
  : !/[a-z]/.test(v) ? 'Password needs a lowercase letter.'
  : !/[A-Z]/.test(v) ? 'Password needs an uppercase letter.'
  : !/\d/.test(v) ? 'Password needs a number.'
  : '';

// Order here is the on-screen order, so the first error found is the first field to focus.
export const visitorRules = {
  fullName: person('Full name', 100),
  mobileNumber: raw => {
    const v = squash(raw);
    if (!v) return 'Mobile number is required.';
    if (v.length > 20) return 'Mobile number must be 20 characters or fewer.';
    if (!PHONE_CHARS.test(v)) return 'Mobile number can only contain digits, spaces, + ( ) and -.';
    const n = v.replace(/\D/g, '').length;
    return n >= 7 && n <= 15 ? '' : 'Mobile number must contain 7 to 15 digits.';
  },
  organization: raw => {
    const v = squash(raw);
    return length(v, 'Organization', 2, 120) || (ORG.test(v) ? '' : 'Organization contains characters that are not allowed.');
  },
  hostName: person('Host name', 100),
  purpose: raw => {
    const v = squash(raw);
    return length(v, 'Purpose of visit', 3, 500) || (/[\p{L}\p{N}]/u.test(v) ? '' : 'Purpose of visit must include some letters or numbers.');
  }
};

export const loginRules = { email: emailRule, password: v => (v ? '' : 'Password is required.') };
export const adminRules = { name: person('Full name', 100), email: emailRule, password: passwordRule };

const run = (rules, values) =>
  Object.fromEntries(Object.entries(rules).map(([k, fn]) => [k, fn(values[k])]).filter(([, msg]) => msg));

export const validateVisitor = f => run(visitorRules, f);
export const validateLogin = f => run(loginRules, f);
export const validateAdmin = f => run(adminRules, f);
export const cleanVisitor = f => Object.fromEntries(Object.keys(visitorRules).map(k => [k, squash(f[k])]));