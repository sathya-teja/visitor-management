import crypto from 'node:crypto';
export const newToken = () => crypto.randomBytes(32).toString('base64url');
export const hashToken = value => crypto.createHash('sha256').update(value).digest('hex');
