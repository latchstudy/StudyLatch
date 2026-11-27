import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const id = () => randomBytes(16).toString('hex');
export const token = () => randomBytes(32).toString('base64url');
export const hashToken = (value) => createHash('sha256').update(value).digest('hex');
export const hashPassword = (password, salt = randomBytes(16).toString('hex')) => `scrypt:${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
export const verifyPassword = (password, stored) => {
  const [, salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  return timingSafeEqual(scryptSync(password, salt, expected.length), expected);
};
export const safeUser = (row) => row && ({ id: row.id, name: row.name, email: row.email, role: row.role, status: row.status, createdAt: row.created_at });
export const validPassword = (password) => password.length >= 10 && password.length <= 128 && /[A-Za-z]/.test(password) && /[0-9]/.test(password);
export const validEmail = (email) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
