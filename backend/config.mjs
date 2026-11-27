import { resolve } from 'node:path';

const webOrigins = (process.env.WEB_ORIGIN || 'http://localhost:5173').split(',').map((origin) => origin.trim()).filter(Boolean);

export const config = Object.freeze({
  port: Number(process.env.API_PORT || 3001),
  databasePath: resolve(process.env.DATABASE_PATH || './data/student-ai.sqlite'),
  webOrigin: webOrigins[0] || 'http://localhost:5173',
  webOrigins,
  production: process.env.NODE_ENV === 'production',
  sessionDays: 7,
  resetMinutes: 30,
  maxRequestBytes: 1_000_000,
  authLimit: 10,
  authWindowMs: 15 * 60 * 1000,
});
