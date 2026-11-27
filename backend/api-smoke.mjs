import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const tempDirectory = mkdtempSync(join(tmpdir(), 'student-ai-api-'));
process.env.NODE_ENV = 'test'; process.env.RESEND_API_KEY = ''; process.env.EMAIL_FROM = '';
process.env.DATABASE_PATH = join(tempDirectory, 'test.sqlite');
const { api, db } = await import('./server.mjs');
await new Promise((resolve) => api.listen(0, '127.0.0.1', resolve));
const address = api.address();
const origin = `http://127.0.0.1:${address.port}`;
const call = (route, options = {}) => fetch(`${origin}${route}`, options);
const signup = async (payload) => {
  let code = ''; const prior = console.info;
  console.info = (...args) => { const match = args.join(' ').match(/Development email verification code:\s+\S+\s+(\d{6})/); if (match) code = match[1]; };
  try {
    const response = await call('/api/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    const result = await response.json();
    if (!response.ok) return { response, result };
    const verified = await call('/api/auth/verify-email', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: payload.email, code }) });
    return { response: verified, result: await verified.json(), signupResult: result };
  } finally { console.info = prior; }
};
try {
  const health = await call('/api/health'); assert.equal(health.status, 200); assert.equal((await health.json()).database, 'connected');
  const weak = await call('/api/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Test Student', email: 'student@example.test', password: 'short' }) }); assert.equal(weak.status, 400);
  const { response: registered, result: created, signupResult } = await signup({ name: 'Test Student', email: 'student@example.test', password: 'SecurePassword123' }); assert.equal(registered.status, 201);
  assert.equal(signupResult.verificationRequired, true); assert.equal(created.user.role, 'student');
  const cookie = registered.headers.get('set-cookie').split(';')[0];
  const me = await call('/api/auth/me', { headers: { cookie } }); assert.equal((await me.json()).user.email, 'student@example.test');
  const adminOnly = await call('/api/users', { headers: { cookie } }); assert.equal(adminOnly.status, 403);
  const duplicate = await call('/api/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Another Student', email: 'student@example.test', password: 'SecurePassword123' }) }); assert.equal(duplicate.status, 409);
  const logout = await call('/api/auth/logout', { method: 'POST', headers: { cookie } }); assert.equal(logout.status, 200);
  const signedOut = await call('/api/auth/me', { headers: { cookie: logout.headers.get('set-cookie').split(';')[0] } }); assert.equal(signedOut.status, 401);
  const login = await call('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'student@example.test', password: 'SecurePassword123' }) }); assert.equal(login.status, 200);
  console.log('API smoke check passed: health, validation, email verification, signup, session, role protection, duplicate email, logout, and login.');
} finally {
  await new Promise((resolve) => api.close(resolve)); db.close(); rmSync(tempDirectory, { recursive: true, force: true });
}
