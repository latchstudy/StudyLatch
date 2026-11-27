import { resolve } from 'node:path';

const webOrigins = [...(process.env.WEB_ORIGIN || '').split(','), 'https://studylatch.vercel.app', 'http://localhost:5173'].map((origin) => origin.trim()).filter(Boolean);

export const config = Object.freeze({
  port: Number(process.env.API_PORT || 3001),
  databasePath: resolve(process.env.DATABASE_PATH || './data/student-ai.sqlite'),
  webOrigin: (process.env.WEB_ORIGIN || '').split(',').map((origin) => origin.trim()).filter(Boolean)[0] || (process.env.NODE_ENV === 'production' ? 'https://studylatch.vercel.app' : 'http://localhost:5173'),
  webOrigins,
  production: process.env.NODE_ENV === 'production',
  sessionDays: 7,
  resetMinutes: 30,
  maxRequestBytes: 1_000_000,
  authLimit: 10,
  authWindowMs: 15 * 60 * 1000,
});
