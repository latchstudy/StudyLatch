import { createServer } from 'node:http';
import { createHash, createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { config } from './config.mjs';
import { db } from './database.mjs';
import { hashPassword, hashToken, id, safeUser, token, validEmail, validPassword, verifyPassword } from './security.mjs';

const { port, webOrigin, webOrigins, maxRequestBytes } = config;
const json = (res, status, data, headers = {}) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers }); res.end(JSON.stringify(data)); };
const body = async (req) => {
  const chunks = []; let length = 0;
  for await (const chunk of req) { length += chunk.length; if (length > maxRequestBytes) throw Object.assign(new Error('Request too large'), { status: 413 }); chunks.push(chunk); }
  try { const parsed=JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); if(!parsed||Array.isArray(parsed)||typeof parsed!=='object')throw new Error(); return parsed; } catch { throw Object.assign(new Error('Invalid JSON object'), { status: 400 }); }
};
const cookieToken = (req) => req.headers.cookie?.split(';').map((x) => x.trim()).find((x) => x.startsWith('student_session='))?.slice('student_session='.length);
const getUser = async (req) => {
  const tokenValue = cookieToken(req); if (!tokenValue) return null;
  const hash = hashToken(decodeURIComponent(tokenValue));
  const row = await db.prepare("SELECT users.* FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.token_hash=? AND sessions.expires_at>? AND users.status='active'").get(hash, Date.now());
  return safeUser(row);
};
const roles = (...allowed) => (user) => user && allowed.includes(user.role);
const resources = new Set(['subjects','timetable','attendance','notifications','submissions','materials','events','results','study-materials']);
const authAttempts = new Map();
const verificationCodeHash = (email, code) => createHmac('sha256', process.env.RESEND_API_KEY || 'local-email-verification-key').update(`${email}:${code}`).digest('hex');
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
function emailLayout({ preheader, eyebrow, title, greeting, content, note }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><title>${escapeHtml(title)}</title></head><body style="margin:0;padding:0;background:#f3f6fb;font-family:Arial,Helvetica,sans-serif;color:#10254b;-webkit-text-size-adjust:100%"><div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(preheader)}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f3f6fb"><tr><td align="center" style="padding:36px 16px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background:#ffffff;border:1px solid #e3eaf4;border-radius:20px;overflow:hidden"><tr><td style="padding:28px 36px;background:#102b5c;border-bottom:4px solid #f2b544"><div style="font-size:23px;line-height:30px;font-weight:700;letter-spacing:-.4px;color:#ffffff">Study Latch</div><div style="margin-top:4px;font-size:12px;line-height:18px;letter-spacing:1.5px;text-transform:uppercase;color:#c7d7f3">Your college workspace</div></td></tr><tr><td style="padding:36px 36px 12px"><div style="font-size:12px;line-height:18px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#a36512">${escapeHtml(eyebrow)}</div><h1 style="margin:10px 0 16px;font-size:28px;line-height:36px;letter-spacing:-.7px;color:#10254b">${escapeHtml(title)}</h1><p style="margin:0 0 12px;font-size:16px;line-height:26px;color:#344563">${greeting}</p>${content}</td></tr><tr><td style="padding:0 36px 32px"><div style="border-top:1px solid #e8edf5;padding-top:20px;font-size:13px;line-height:21px;color:#64748b">${note}</div></td></tr></table><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px"><tr><td align="center" style="padding:18px 12px 0;font-size:12px;line-height:19px;color:#73819a">Study Latch Â· G.P. Koirala Memorial College<br>Need help? <a href="mailto:latchstudy@gmail.com" style="color:#244b86;text-decoration:underline">Contact our team</a></td></tr></table></td></tr></table></body></html>`;
}
const publicProfileDetails = (raw) => {
  let data = {};
  try { data = JSON.parse(raw || '{}'); } catch {}
  const keys = ['coverUrl', 'bio', 'skills', 'website', 'linkedin', 'github', 'qualification', 'research', 'office', 'officeHours'];
  return Object.fromEntries(keys.map((key) => [key, String(data[key] ?? '').trim().slice(0, key === 'bio' ? 600 : 500)]).filter(([, value]) => value));
};
const createVerificationCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0');
async function consumeVerificationEmailLimit(email) {
  const now = Date.now();
  const prior = await db.prepare('SELECT window_started_at,send_count FROM email_verification_limits WHERE email=?').get(email);
  if (!prior || now - prior.window_started_at >= 60 * 60 * 1000) {
    await db.prepare('INSERT INTO email_verification_limits(email,window_started_at,send_count) VALUES(?,?,1) ON CONFLICT(email) DO UPDATE SET window_started_at=excluded.window_started_at,send_count=1').run(email, now);
    return true;
  }
  if (prior.send_count >= 5) return false;
  await db.prepare('UPDATE email_verification_limits SET send_count=send_count+1 WHERE email=?').run(email);
  return true;
}
async function sendEmail(email, subject, html, developmentMessage) {
  if (process.env.EMAIL_PROVIDER === 'emailjs') {
    const { EMAILJS_SERVICE_ID: serviceId, EMAILJS_TEMPLATE_ID: templateId, EMAILJS_PUBLIC_KEY: publicKey, EMAILJS_PRIVATE_KEY: privateKey } = process.env;
    if (!serviceId || !templateId || !publicKey) throw new Error('EmailJS is not configured. Set the EmailJS service, template, and public key on the API server.');
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(15000),
      body: JSON.stringify({ service_id: serviceId, template_id: templateId, user_id: publicKey, ...(privateKey ? { accessToken: privateKey } : {}), template_params: { to_email: email, subject, html_content: html } }),
    });
    const providerMessage = (await response.text()).slice(0, 240);
    if (!response.ok) {
      console.error('EmailJS rejected email:', response.status, providerMessage);
      throw new Error('Email could not be sent. Check the EmailJS service and template settings on the API server.');
    }
    return;
  }
  if (process.env.EMAIL_PROVIDER === 'smtp') {
    const host = process.env.SMTP_HOST;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS?.replace(/\s/g, '');
    const port = Number(process.env.SMTP_PORT || 465);
    if (!host || !user || !pass) throw new Error('SMTP email is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS on the API server.');
    if (host === 'smtp.gmail.com' && pass.length !== 16) throw new Error('A Google App Password must be exactly 16 characters after spaces are removed. Generate a new one and update SMTP_PASS.');
    try {
      const transport = nodemailer.createTransport({ host, port, secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465, auth: { user, pass }, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000 });
      await transport.sendMail({ from: process.env.EMAIL_FROM || user, to: email, subject, html });
      transport.close();
      return;
    } catch (error) {
      console.error('SMTP email failed:', error instanceof Error ? error.message : 'Unknown SMTP error');
      if (error?.code === 'EAUTH' && error?.responseCode === 535) throw new Error('Gmail rejected the SMTP login. Paste the 16-character Google App Password into SMTP_PASS, and make SMTP_USER and EMAIL_FROM the same Gmail address that created that App Password.');
      if (error?.code === 'EAUTH') throw new Error('Gmail rejected the SMTP login. Use a Google App Password for SMTP_PASS, not your normal account password.');
      throw new Error('The SMTP server could not send the verification email. Check SMTP settings and the mailbox provider logs.');
    }
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    if (config.production) throw new Error('Email delivery is not configured. Please contact support.');
    console.info(developmentMessage);
    return;
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from, to: [email], subject,
      html,
    }),
  });
  if (!response.ok) {
    const providerResult = await response.json().catch(() => ({}));
    const providerMessage = String(providerResult.message || '').slice(0, 240);
    console.error('Resend rejected email:', response.status, providerMessage || response.statusText);
    if (response.status === 401) throw new Error('Email delivery is not configured correctly. Check the Resend API key on the API server.');
    if (response.status === 403) throw new Error(`Resend rejected the sender or recipient. Check that EMAIL_FROM uses a verified Resend domain and that the recipient is permitted. ${providerMessage}`.trim());
    if (response.status === 422) throw new Error(`Resend could not accept the sender or recipient address. Check EMAIL_FROM and the email address. ${providerMessage}`.trim());
    if (response.status === 429) throw new Error('Resend is temporarily rate limiting email delivery. Please wait a few minutes and try again.');
    throw new Error(`Resend could not deliver email (${response.status}). ${providerMessage || 'Please check the API server logs.'}`.trim());
  }
}
async function sendVerificationEmail(email, name, code) {
  const safeName = escapeHtml(name);
  const html = emailLayout({ preheader: `Your Study Latch verification code is ${code}.`, eyebrow: 'Email verification', title: 'Welcome to Study Latch', greeting: `Hello ${safeName},`, content: `<p style="margin:0 0 20px;font-size:16px;line-height:26px;color:#344563">Use this one-time code to verify your email and finish creating your account.</p><div style="margin:0 0 20px;padding:20px 16px;text-align:center;background:#f2f6fd;border:1px solid #dce6f5;border-radius:14px"><div style="font-family:Arial,Helvetica,sans-serif;font-size:34px;line-height:42px;font-weight:700;letter-spacing:10px;color:#102b5c">${code}</div></div><p style="margin:0 0 12px;font-size:14px;line-height:22px;color:#52627a">Enter this code on the signup page. It expires in <strong>10 minutes</strong>.</p>`, note: 'If you did not request an account, you can safely ignore this message.' });
  return sendEmail(email, 'Your Study Latch verification code', html, `Development email verification code: ${email} ${code}`);
}
async function issueSession(res, userId) {
  const session = token();
  await db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').run(hashToken(session), userId, Date.now() + config.sessionDays * 86400000);
  res.setHeader('set-cookie', `student_session=${encodeURIComponent(session)}; HttpOnly; SameSite=${config.production ? 'None' : 'Lax'}; Path=/; Max-Age=604800${config.production ? '; Secure' : ''}`);
}
const api = createServer(async (req, res) => {
  const origin = req.headers.origin;
  const devOrigin = !config.production && /^http:\/\/(localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(origin || '');
  if (origin && !webOrigins.includes(origin) && !devOrigin) return json(res, 403, { error: 'Origin not allowed' });
  if (origin) { res.setHeader('access-control-allow-origin', origin); res.setHeader('access-control-allow-credentials', 'true'); res.setHeader('vary', 'Origin'); }
  res.setHeader('access-control-allow-methods', 'GET,POST,PATCH,DELETE,OPTIONS'); res.setHeader('access-control-allow-headers', 'content-type,x-file-name');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const parts = url.pathname.split('/').filter(Boolean);
  if (['/api/auth/login','/api/auth/register','/api/auth/verify-email','/api/auth/resend-verification','/api/auth/forgot-password'].includes(url.pathname) && req.method === 'POST') {
    const key = `${req.socket.remoteAddress}:${url.pathname}`; const now = Date.now(); const prior = authAttempts.get(key);
    if (prior && prior.until > now && prior.count >= config.authLimit) return json(res,429,{error:'Too many attempts. Try again in a few minutes.'},{'retry-after':String(Math.ceil((prior.until-now)/1000))});
    authAttempts.set(key, prior && prior.until > now ? {count:prior.count+1,until:prior.until} : {count:1,until:now+config.authWindowMs});
  }
  try {
    if (url.pathname === '/api/health' && req.method === 'GET') return json(res, 200, { ok: true, database: 'connected' });
    if (url.pathname === '/api/auth/register' && req.method === 'POST') {
      const input = await body(req); const name = String(input.name || '').trim(); const email = String(input.email || '').trim().toLowerCase(); const password = String(input.password || '');
      if (name.length < 2 || name.length > 100) return json(res, 400, { error: 'Enter a name between 2 and 100 characters.' });
      if (!validEmail(email)) return json(res, 400, { error: 'Enter a valid email address.' });
      if (!validPassword(password)) return json(res, 400, { error: 'Use at least 10 characters with a letter and a number.' });
      if (await db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) return json(res, 409, { error: 'An account with this email already exists.' });
      const role = String(input.role || 'student');
      if (!['student', 'professor'].includes(role)) return json(res, 400, { error: 'Choose Student or Professor.' });
      if (!await consumeVerificationEmailLimit(email)) return json(res, 429, { error: 'Too many verification emails were requested. Please try again in an hour.' });
      const code = createVerificationCode(); const challengeId = id(); const now = Date.now();
      await db.prepare(`INSERT INTO email_verifications(id,email,name,password_hash,role,code_hash,expires_at,attempts,created_at) VALUES(?,?,?,?,?,?,?,?,?)
        ON CONFLICT(email) DO UPDATE SET id=excluded.id,name=excluded.name,password_hash=excluded.password_hash,role=excluded.role,code_hash=excluded.code_hash,expires_at=excluded.expires_at,attempts=0,created_at=excluded.created_at`)
        .run(challengeId, email, name, hashPassword(password), role, verificationCodeHash(email, code), now + 10 * 60 * 1000, 0, now);
      try { await sendVerificationEmail(email, name, code); }
      catch (error) { await db.prepare('DELETE FROM email_verifications WHERE id=?').run(challengeId); return json(res, 503, { error: error instanceof Error ? error.message : 'Unable to send the verification email.' }); }
      return json(res, 200, { verificationRequired: true, message: `We sent a 6-digit code to ${email}. It expires in 10 minutes.` });
    }
    if (url.pathname === '/api/auth/resend-verification' && req.method === 'POST') {
      const input = await body(req); const email = String(input.email || '').trim().toLowerCase();
      if (!validEmail(email)) return json(res, 400, { error: 'Enter a valid email address.' });
      const challenge = await db.prepare('SELECT * FROM email_verifications WHERE email=?').get(email);
      if (!challenge) return json(res, 200, { message: 'If signup is still pending, a new verification code has been sent.' });
      if (!await consumeVerificationEmailLimit(email)) return json(res, 429, { error: 'Too many verification emails were requested. Please try again in an hour.' });
      const code = createVerificationCode();
      await db.prepare('UPDATE email_verifications SET code_hash=?,expires_at=?,attempts=0 WHERE id=?').run(verificationCodeHash(email, code), Date.now() + 10 * 60 * 1000, challenge.id);
      try { await sendVerificationEmail(email, challenge.name, code); }
      catch (error) {
        await db.prepare('UPDATE email_verifications SET code_hash=?,expires_at=?,attempts=? WHERE id=?').run(challenge.code_hash, challenge.expires_at, challenge.attempts, challenge.id);
        return json(res, 503, { error: error instanceof Error ? error.message : 'Unable to resend the verification email.' });
      }
      return json(res, 200, { message: `A new verification code was sent to ${email}.` });
    }
    if (url.pathname === '/api/auth/verify-email' && req.method === 'POST') {
      const input = await body(req); const email = String(input.email || '').trim().toLowerCase(); const code = String(input.code || '').trim();
      if (!validEmail(email) || !/^\d{6}$/.test(code)) return json(res, 400, { error: 'Enter the email address and 6-digit code.' });
      const challenge = await db.prepare('SELECT * FROM email_verifications WHERE email=?').get(email);
      if (!challenge) return json(res, 400, { error: 'This code is invalid or expired. Request a new code and try again.' });
      if (challenge.expires_at <= Date.now()) { await db.prepare('DELETE FROM email_verifications WHERE id=?').run(challenge.id); return json(res, 400, { error: 'This code has expired. Request a new one.' }); }
      if (challenge.attempts >= 5) return json(res, 429, { error: 'Too many incorrect codes. Request a new code to continue.' });
      const expected = Buffer.from(challenge.code_hash, 'hex'); const supplied = Buffer.from(verificationCodeHash(email, code), 'hex');
      if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
        await db.prepare('UPDATE email_verifications SET attempts=attempts+1 WHERE id=?').run(challenge.id);
        return json(res, 400, { error: 'That code does not match. Check the email and try again.' });
      }
      if (await db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) { await db.prepare('DELETE FROM email_verifications WHERE id=?').run(challenge.id); return json(res, 409, { error: 'An account with this email already exists. Please sign in.' }); }
      const userId = id(); const wantsProfessor = challenge.role === 'professor';
      const signupWrites = [
        { sql: 'INSERT INTO users(id,name,email,password_hash,role,status) VALUES(?,?,?,?,?,?)', args: [userId, challenge.name, email, challenge.password_hash, wantsProfessor ? 'professor' : 'student', wantsProfessor ? 'inactive' : 'active'] },
        wantsProfessor
          ? { sql: 'INSERT INTO professor_profiles(user_id) VALUES(?)', args: [userId] }
          : { sql: 'INSERT INTO student_profiles(user_id,student_number) VALUES(?,?)', args: [userId, `STU-${userId.slice(0,10).toUpperCase()}`] },
        { sql: 'DELETE FROM email_verifications WHERE id=?', args: [challenge.id] },
      ];
      await db.batch(signupWrites);
      if (!wantsProfessor) await issueSession(res, userId);
      if (wantsProfessor) return json(res, 201, { pending: true, message: 'Your email is verified. An administrator must approve your professor account before you can sign in.' });
      const user = safeUser(await db.prepare('SELECT * FROM users WHERE id=?').get(userId));
      return json(res, 201, { user });
    }
    if (url.pathname === '/api/auth/login' && req.method === 'POST') {
      const input = await body(req); const email = String(input.email || '').trim().toLowerCase(); const password = String(input.password || '');
      const row = await db.prepare('SELECT * FROM users WHERE email=?').get(email);
      if (!row) {
        const pending = await db.prepare('SELECT password_hash FROM email_verifications WHERE email=? AND expires_at>?').get(email, Date.now());
        if (pending && verifyPassword(password, pending.password_hash)) return json(res, 403, { error: 'Verify your email before signing in. Return to signup to enter or resend your code.' });
        return json(res, 401, { error: 'Email or password is incorrect.' });
      }
      if (!verifyPassword(password, row.password_hash)) return json(res, 401, { error: 'Email or password is incorrect.' });
      if (row.status !== 'active') return json(res, 403, { error: row.role === 'professor' ? 'Your professor account is waiting for administrator approval.' : 'This account is inactive. Contact an administrator.' });
      const session = token(); await db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').run(hashToken(session), row.id, Date.now() + config.sessionDays * 86400000);
      return json(res, 200, { user: safeUser(row) }, { 'set-cookie': `student_session=${encodeURIComponent(session)}; HttpOnly; SameSite=${config.production ? 'None' : 'Lax'}; Path=/; Max-Age=604800${config.production ? '; Secure' : ''}` });
    }
    if (url.pathname === '/api/auth/forgot-password' && req.method === 'POST') {
      const input=await body(req); const email=String(input.email||'').trim().toLowerCase();
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json(res,400,{error:'Enter a valid email address.'});
      const row=await db.prepare('SELECT id FROM users WHERE email=? AND status=\'active\'').get(email);
      if(row){const resetToken=token();const tokenHash=hashToken(resetToken);await db.prepare('INSERT INTO password_resets(token_hash,user_id,expires_at) VALUES(?,?,?)').run(tokenHash,row.id,Date.now()+config.resetMinutes*60*1000);
        const resetUrl=`${webOrigin}/reset-password?token=${encodeURIComponent(resetToken)}`;
        const resetContent = `<p style="margin:0 0 24px;font-size:16px;line-height:26px;color:#344563">We received a request to reset the password for your Study Latch account. Use the button below to choose a new password.</p><table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px"><tr><td align="center" bgcolor="#102b5c" style="border-radius:10px"><a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:15px 24px;border:1px solid #102b5c;border-radius:10px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none">Reset my password</a></td></tr></table><p style="margin:0 0 12px;font-size:14px;line-height:22px;color:#52627a">This secure link expires in <strong>${config.resetMinutes} minutes</strong> and can only be used once.</p><p style="margin:0;font-size:13px;line-height:21px;color:#64748b;word-break:break-all">If the button does not work, copy this link into your browser:<br><a href="${escapeHtml(resetUrl)}" style="color:#244b86">${escapeHtml(resetUrl)}</a></p>`;
        const resetHtml = emailLayout({ preheader: 'Use the secure link to reset your Study Latch password.', eyebrow: 'Account security', title: 'Reset your password', greeting: 'Hello,', content: resetContent, note: 'If you did not request a password reset, you can ignore this email. Your password will not change unless you use the link above.' });
        try { await sendEmail(email, 'Reset your Study Latch password', resetHtml, `Development password reset link: ${resetUrl}`); }
        catch (error) { await db.prepare('DELETE FROM password_resets WHERE token_hash=?').run(tokenHash); console.error('Password reset email could not be sent:', error instanceof Error ? error.message : 'Unknown email error'); }
      }
      return json(res,200,{message:'If an account exists for that email, password reset instructions have been sent.'});
    }
    if (url.pathname === '/api/auth/reset-password' && req.method === 'POST') {
      const input=await body(req);const token=String(input.token||'');const password=String(input.password||'');
      if(!validPassword(password))return json(res,400,{error:'Use at least 10 characters with a letter and a number.'});
      const tokenHash=hashToken(token);const reset=await db.prepare('SELECT user_id FROM password_resets WHERE token_hash=? AND expires_at>?').get(tokenHash,Date.now());if(!reset)return json(res,400,{error:'This reset link is invalid or has expired.'});
      await db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hashPassword(password),reset.user_id);await db.prepare('DELETE FROM sessions WHERE user_id=?').run(reset.user_id);await db.prepare('DELETE FROM password_resets WHERE user_id=?').run(reset.user_id);return json(res,200,{ok:true});
    }
    if (url.pathname === '/api/auth/logout' && req.method === 'POST') { const token = cookieToken(req); if (token) await db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hashToken(decodeURIComponent(token))); return json(res, 200, { ok: true }, { 'set-cookie': `student_session=; HttpOnly; SameSite=${config.production ? 'None' : 'Lax'}; Path=/; Max-Age=0${config.production ? '; Secure' : ''}` }); }
    const user = await getUser(req);
    if (url.pathname === '/api/auth/me' && req.method === 'GET') return user ? json(res, 200, { user }) : json(res, 401, { error: 'Sign in to continue.' });
    if (!user) return json(res, 401, { error: 'Sign in to continue.' });
    if (url.pathname === '/api/uploads' && req.method === 'POST') {
      const cloud = process.env.CLOUDINARY_CLOUD_NAME, key = process.env.CLOUDINARY_API_KEY, secret = process.env.CLOUDINARY_API_SECRET;
      if (!cloud || !key || !secret) return json(res, 503, { error: 'File uploads are not configured.' });
      const fileName = decodeURIComponent(String(req.headers['x-file-name'] || 'upload')).slice(0, 200);
      const ext = fileName.split('.').pop().toLowerCase();
      if (!['pdf','doc','docx','ppt','pptx','xls','xlsx','zip','txt','png','jpg','jpeg'].includes(ext)) return json(res, 400, { error: 'This file type is not allowed.' });
      if (Number(req.headers['content-length'] || 0) > 4 * 1024 * 1024) return json(res, 413, { error: 'File is larger than 4 MB.' });
      const chunks = []; let size = 0;
      for await (const c of req) { size += c.length; if (size > 4 * 1024 * 1024) return json(res, 413, { error: 'File is larger than 4 MB.' }); chunks.push(c); }
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = createHash('sha1').update(`folder=studylatch&timestamp=${timestamp}${secret}`).digest('hex');
      const form = new FormData();
      form.append('file', new Blob([Buffer.concat(chunks)]), fileName);
      form.append('api_key', key); form.append('timestamp', String(timestamp)); form.append('folder', 'studylatch'); form.append('signature', signature);
      const up = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/auto/upload`, { method: 'POST', body: form });
      const out = await up.json().catch(() => ({}));
      if (!up.ok) return json(res, 502, { error: (out.error && out.error.message) || 'Upload failed.' });
      return json(res, 201, { url: out.secure_url, name: fileName });
    }
    if (url.pathname === '/api/auth/change-password' && req.method === 'POST') {
      const input = await body(req);
      const current = String(input.currentPassword || ''); const next = String(input.newPassword || '');
      const row = await db.prepare('SELECT * FROM users WHERE id=?').get(user.id);
      if (!row || !verifyPassword(current, row.password_hash)) return json(res, 400, { error: 'Your current password is incorrect.' });
      if (!validPassword(next)) return json(res, 400, { error: 'Use at least 10 characters with a letter and a number.' });
      if (next === current) return json(res, 400, { error: 'Choose a different password from the current one.' });
      await db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hashPassword(next), user.id);
      const mine = cookieToken(req) ? hashToken(decodeURIComponent(cookieToken(req))) : '';
      await db.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash!=?').run(user.id, mine);
      return json(res, 200, { ok: true });
    }
    if (url.pathname === '/api/people' && req.method === 'GET') {
      const students = await db.prepare(`
        SELECT u.id,u.name,u.role,sp.program,sp.semester,
               '' AS department,'' AS designation,ud.avatar_url,ud.data
        FROM users u
        LEFT JOIN student_profiles sp ON sp.user_id=u.id
        LEFT JOIN user_details ud ON ud.user_id=u.id
        WHERE u.status='active' AND u.role='student'
      `).all();

      const professors = await db.prepare(`
        SELECT u.id,u.name,u.role,
               '' AS program,NULL AS semester,
               pp.department,pp.designation,ud.avatar_url,ud.data
        FROM users u
        LEFT JOIN professor_profiles pp ON pp.user_id=u.id
        LEFT JOIN user_details ud ON ud.user_id=u.id
        WHERE u.status='active' AND u.role='professor'
      `).all();

      const people = [...students, ...professors]
        .map((row) => ({
          id: row.id,
          name: row.name,
          role: row.role,
          avatarUrl: row.avatar_url || '',
          program: row.program || '',
          semester: row.semester || null,
          department: row.department || '',
          designation: row.designation || '',
          ...publicProfileDetails(row.data),
        }))
        .sort((a, b) => a.name.localeCompare(b.name));

      return json(res, 200, { people });
    }

    if (parts[1] === 'people' && parts.length === 3 && req.method === 'GET') {
      const account = await db.prepare(
        "SELECT id,name,role FROM users WHERE id=? AND status='active' AND role IN ('student','professor')"
      ).get(parts[2]);

      if (!account) return json(res, 404, { error: 'This profile could not be found.' });

      const profile = account.role === 'student'
        ? await db.prepare('SELECT program,semester FROM student_profiles WHERE user_id=?').get(account.id)
        : await db.prepare('SELECT department,designation FROM professor_profiles WHERE user_id=?').get(account.id);

      const details = await db.prepare('SELECT avatar_url,data FROM user_details WHERE user_id=?').get(account.id);

      return json(res, 200, {
        person: {
          id: account.id,
          name: account.name,
          role: account.role,
          avatarUrl: details?.avatar_url || '',
          program: profile?.program || '',
          semester: profile?.semester || null,
          department: profile?.department || '',
          designation: profile?.designation || '',
          ...publicProfileDetails(details?.data),
        },
      });
    }
    if (parts[1] === 'profile' && parts[2] === 'details') {
      const prev = await db.prepare('SELECT avatar_url,data FROM user_details WHERE user_id=?').get(user.id);
      if (req.method === 'GET') return json(res, 200, { avatarUrl: prev ? prev.avatar_url : '', details: prev ? JSON.parse(prev.data || '{}') : {} });
      if (req.method === 'PATCH') {
        const input = await body(req);
        const keys = ['coverUrl','phone','address','city','country','dateOfBirth','gender','bio','website','linkedin','github','skills','guardianName','guardianPhone','office','officeHours','qualification','research'];
        const data = prev ? JSON.parse(prev.data || '{}') : {};
        const src = input.details && typeof input.details === 'object' ? input.details : {};
        for (const k of keys) {
          if (src[k] === undefined) continue;
          const v = String(src[k]).trim();
          if (k === 'coverUrl' && v && !v.startsWith('https://')) return json(res, 400, { error: 'Cover link is not valid.' });
          if (v.length > (k === 'bio' ? 600 : (k === 'coverUrl' ? 500 : 200))) return json(res, 400, { error: `${k} is too long.` });
          data[k] = v;
        }
        let avatar = prev ? prev.avatar_url : '';
        if (input.avatarUrl !== undefined) {
          const a = String(input.avatarUrl).trim();
          if (a && (!a.startsWith('https://') || a.length > 500)) return json(res, 400, { error: 'Picture link is not valid.' });
          avatar = a;
        }
        await db.prepare('INSERT INTO user_details(user_id,avatar_url,data) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET avatar_url=excluded.avatar_url,data=excluded.data').run(user.id, avatar, JSON.stringify(data));
        return json(res, 200, { ok: true, avatarUrl: avatar, details: data });
      }
    }
    if(parts[1]==='profile'&&req.method==='GET'){
      const account=await db.prepare('SELECT * FROM users WHERE id=?').get(user.id);const details=user.role==='student'?await db.prepare('SELECT * FROM student_profiles WHERE user_id=?').get(user.id):user.role==='professor'?await db.prepare('SELECT * FROM professor_profiles WHERE user_id=?').get(user.id):null;
      return json(res,200,{user:safeUser(account),profile:details||{}});
    }
    if(parts[1]==='profile'&&req.method==='PATCH'){
      const input=await body(req);const name=String(input.name??user.name).trim();if(name.length<2||name.length>100)return json(res,400,{error:'Enter a name between 2 and 100 characters.'});await db.prepare('UPDATE users SET name=? WHERE id=?').run(name,user.id);
      if(user.role==='student'){
        const current=await db.prepare('SELECT * FROM student_profiles WHERE user_id=?').get(user.id);const semester=Number(input.semester===undefined?current?.semester||1:input.semester);const program=String(input.program===undefined?current?.program||'':input.program).trim();
        if(!Number.isInteger(semester)||semester<1||semester>20||program.length>120)return json(res,400,{error:'Enter a valid program and semester.'});await db.prepare('UPDATE student_profiles SET program=?,semester=? WHERE user_id=?').run(program,semester,user.id);
      }
      if(user.role==='professor'){
        const current=await db.prepare('SELECT * FROM professor_profiles WHERE user_id=?').get(user.id);const department=String(input.department===undefined?current?.department||'':input.department).trim();const designation=String(input.designation===undefined?current?.designation||'':input.designation).trim();
        if(department.length>120||designation.length>120)return json(res,400,{error:'Department and designation must be 120 characters or fewer.'});await db.prepare('UPDATE professor_profiles SET department=?,designation=? WHERE user_id=?').run(department,designation,user.id);
      }
      const account=await db.prepare('SELECT * FROM users WHERE id=?').get(user.id);const profile=user.role==='student'?await db.prepare('SELECT * FROM student_profiles WHERE user_id=?').get(user.id):user.role==='professor'?await db.prepare('SELECT * FROM professor_profiles WHERE user_id=?').get(user.id):{};return json(res,200,{user:safeUser(account),profile});
    }
    if (parts[1] === 'student' && parts[2] === 'dashboard' && req.method === 'GET') {
      if (user.role !== 'student') return json(res, 403, { error: 'Student access required.' });
      const profile = await db.prepare('SELECT program,semester FROM student_profiles WHERE user_id=?').get(user.id) || {};
      const courses = await db.prepare('SELECT c.id,c.code,c.name,c.department,c.semester FROM courses c JOIN enrollments e ON e.course_id=c.id WHERE e.student_id=? ORDER BY c.name').all(user.id);
      const assignments = await db.prepare("SELECT a.id,a.title,a.due_at AS dueAt,a.course_id AS courseId,c.code AS courseCode,c.name AS courseName FROM assignments a JOIN enrollments e ON e.course_id=a.course_id JOIN courses c ON c.id=a.course_id LEFT JOIN records r ON r.kind='submissions' AND r.owner_id=? AND json_extract(r.payload,'$.assignmentId')=a.id WHERE e.student_id=? AND r.id IS NULL AND datetime(a.due_at)>=datetime('now') ORDER BY datetime(a.due_at) LIMIT 4").all(user.id,user.id);
      const exams = await db.prepare("SELECT x.id,x.title,x.starts_at,x.room,c.code,c.name AS courseName FROM exams x JOIN enrollments e ON e.course_id=x.course_id JOIN courses c ON c.id=x.course_id WHERE e.student_id=? AND datetime(x.starts_at)>=datetime('now') ORDER BY datetime(x.starts_at) LIMIT 4").all(user.id);
      const notices = await db.prepare('SELECT id,title,content,published_at FROM notices ORDER BY datetime(published_at) DESC LIMIT 4').all();
      const attendanceRecords = (await db.prepare("SELECT payload FROM records WHERE kind='attendance' AND (owner_id=? OR owner_id IS NULL)").all(user.id)).map((row) => JSON.parse(row.payload));
      const attendanceValues = attendanceRecords.map((record) => Number(record.percentage ?? record.attendanceRate ?? (Number(record.total) > 0 ? Number(record.present || 0) / Number(record.total) * 100 : NaN))).filter((value) => Number.isFinite(value) && value >= 0 && value <= 100);
      const attendance = attendanceValues.length ? Math.round(attendanceValues.reduce((sum,value)=>sum+value,0)/attendanceValues.length) : null;
      const pendingAssignments = Number((await db.prepare("SELECT COUNT(*) AS count FROM assignments a JOIN enrollments e ON e.course_id=a.course_id LEFT JOIN records r ON r.kind='submissions' AND r.owner_id=? AND json_extract(r.payload,'$.assignmentId')=a.id WHERE e.student_id=? AND r.id IS NULL AND datetime(a.due_at)>=datetime('now')").get(user.id,user.id)).count);
      const upcomingExams = Number((await db.prepare("SELECT COUNT(*) AS count FROM exams x JOIN enrollments e ON e.course_id=x.course_id WHERE e.student_id=? AND datetime(x.starts_at)>=datetime('now')").get(user.id)).count);
      return json(res,200,{profile,courses,assignments,exams,notices,counts:{pendingAssignments,upcomingExams,notices:notices.length,attendance}});
    }    if(parts[1]==='dashboard'&&parts[2]==='summary'&&req.method==='GET'){
      const count=async(sql,...params)=>Number((await db.prepare(sql).get(...params)).count);
      if(user.role==='admin')return json(res,200,{role:user.role,counts:{students:await count("SELECT COUNT(*) count FROM users WHERE role='student'"),professors:await count("SELECT COUNT(*) count FROM users WHERE role='professor'"),courses:await count('SELECT COUNT(*) count FROM courses'),assignments:await count('SELECT COUNT(*) count FROM assignments'),exams:await count('SELECT COUNT(*) count FROM exams'),notices:await count('SELECT COUNT(*) count FROM notices'),submissions:await count("SELECT COUNT(*) count FROM records WHERE kind='submissions'")}});
      if(user.role==='professor')return json(res,200,{role:user.role,counts:{courses:await count('SELECT COUNT(*) count FROM courses WHERE professor_id=?',user.id),assignments:await count('SELECT COUNT(*) count FROM assignments a JOIN courses c ON c.id=a.course_id WHERE c.professor_id=?',user.id),exams:await count('SELECT COUNT(*) count FROM exams e JOIN courses c ON c.id=e.course_id WHERE c.professor_id=?',user.id),notices:await count('SELECT COUNT(*) count FROM notices WHERE created_by=?',user.id),submissions:await count("SELECT COUNT(*) count FROM records r JOIN courses c ON c.id=r.course_id WHERE r.kind='submissions' AND c.professor_id=?",user.id)}});
      return json(res,200,{role:user.role,counts:{courses:await count('SELECT COUNT(*) count FROM enrollments WHERE student_id=?',user.id),assignments:await count('SELECT COUNT(*) count FROM assignments a JOIN enrollments e ON e.course_id=a.course_id WHERE e.student_id=? AND datetime(a.due_at)>=datetime(\'now\')',user.id),exams:await count('SELECT COUNT(*) count FROM exams x JOIN enrollments e ON e.course_id=x.course_id WHERE e.student_id=? AND datetime(x.starts_at)>=datetime(\'now\')',user.id),notices:await count('SELECT COUNT(*) count FROM notices'),submissions:await count("SELECT COUNT(*) count FROM records WHERE kind='submissions' AND owner_id=?",user.id)}});
    }
    if (parts[1] === 'users' && parts.length === 2 && req.method === 'GET') {
      if (!roles('admin')(user)) return json(res, 403, { error: 'Administrator access required.' });
      return json(res, 200, { users: (await db.prepare('SELECT id,name,email,role,status,created_at FROM users ORDER BY created_at DESC').all()).map(safeUser) });
    }
    if (parts[1] === 'users' && parts.length === 2 && req.method === 'POST') {
      if (!roles('admin')(user)) return json(res, 403, { error: 'Administrator access required.' });
      const input = await body(req); const name = String(input.name || '').trim(); const email = String(input.email || '').trim().toLowerCase(); const password = String(input.password || ''); const role = String(input.role || '');
      const status=String(input.status||'active');
      if (name.length < 2 || name.length > 100 || !validEmail(email) || !['student','professor','admin'].includes(role)||!['active','inactive'].includes(status)) return json(res,400,{error:'Enter a valid name, email, account role, and status.'});
      if (!validPassword(password)) return json(res,400,{error:'Use at least 10 characters with a letter and a number.'});
      const newId=id(); await db.prepare('INSERT INTO users(id,name,email,password_hash,role,status) VALUES(?,?,?,?,?,?)').run(newId,name,email,hashPassword(password),role,status);
      if(role==='student')await db.prepare('INSERT INTO student_profiles(user_id,student_number) VALUES(?,?)').run(newId,`STU-${newId.slice(0,10).toUpperCase()}`);
      if(role==='professor')await db.prepare('INSERT INTO professor_profiles(user_id) VALUES(?)').run(newId);
      return json(res,201,{user:safeUser(await db.prepare('SELECT * FROM users WHERE id=?').get(newId))});
    }
    if (parts[1] === 'users' && parts[2] && req.method === 'PATCH') {
      if (!roles('admin')(user)) return json(res,403,{error:'Administrator access required.'});
      if (parts[2] === user.id) return json(res,400,{error:'You cannot change your own account role or status here.'});
      const input=await body(req); const target=await db.prepare('SELECT * FROM users WHERE id=?').get(parts[2]); if(!target)return json(res,404,{error:'Account not found.'});
      const role=input.role===undefined?target.role:String(input.role); const status=input.status===undefined?target.status:String(input.status);
      const name=String(input.name??target.name).trim();const email=String(input.email??target.email).trim().toLowerCase();
      if(!['student','professor','admin'].includes(role)||!['active','inactive'].includes(status)||name.length<2||name.length>100||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json(res,400,{error:'Enter a valid name, email, role, and account status.'});
      await db.prepare('UPDATE users SET name=?,email=?,role=?,status=? WHERE id=?').run(name,email,role,status,target.id);
      if(role==='student'){await db.prepare('INSERT OR IGNORE INTO student_profiles(user_id,student_number) VALUES(?,?)').run(target.id,`STU-${target.id.slice(0,10).toUpperCase()}`);await db.prepare('DELETE FROM professor_profiles WHERE user_id=?').run(target.id);}
      else if(role==='professor'){await db.prepare('INSERT OR IGNORE INTO professor_profiles(user_id) VALUES(?)').run(target.id);await db.prepare('DELETE FROM student_profiles WHERE user_id=?').run(target.id);}
      else{await db.prepare('DELETE FROM professor_profiles WHERE user_id=?').run(target.id);await db.prepare('DELETE FROM student_profiles WHERE user_id=?').run(target.id);}
      if(status==='inactive')await db.prepare('DELETE FROM sessions WHERE user_id=?').run(target.id); return json(res,200,{user:safeUser(await db.prepare('SELECT * FROM users WHERE id=?').get(target.id))});
    }
    if (parts[1] === 'users' && parts[2] && req.method === 'DELETE') {
      if (!roles('admin')(user)) return json(res,403,{error:'Administrator access required.'}); if(parts[2]===user.id)return json(res,400,{error:'You cannot delete your own account.'}); const deleted=await db.prepare('DELETE FROM users WHERE id=?').run(parts[2]); return json(res,deleted.changes?200:404,{ok:!!deleted.changes});
    }
    const type = parts[1]; const itemId = parts[2];
    if (!type) return json(res, 404, { error: 'Route not found.' });
    if(type==='professors'&&req.method==='GET'){
      if(!roles('admin')(user))return json(res,403,{error:'Administrator access required.'});
      return json(res,200,{professors:await db.prepare("SELECT u.id,u.name,u.email,u.status,pp.department,pp.designation FROM users u LEFT JOIN professor_profiles pp ON pp.user_id=u.id WHERE u.role='professor' ORDER BY u.name").all()});
    }
    if(type==='students'&&req.method==='GET'){
      if(!roles('admin')(user))return json(res,403,{error:'Administrator access required.'});
      const rows=await db.prepare("SELECT users.id,users.name,users.email,users.status,users.created_at,student_profiles.student_number AS studentId,student_profiles.program,student_profiles.semester,student_profiles.gpa FROM users JOIN student_profiles ON student_profiles.user_id=users.id ORDER BY users.name").all();return json(res,200,{students:rows.map(safeUser).map((student,index)=>({...student,...rows[index]}))});
    }
    const projectSummary = async (project, includeTeams = false) => {
      const participantCount = Number((await db.prepare('SELECT COUNT(*) AS count FROM academic_project_members WHERE project_id=?').get(project.id)).count);
      const summary = { ...project, participantCount };
      if (user.role === 'student') {
        const team = await db.prepare('SELECT t.id,t.name,t.invite_code AS inviteCode FROM academic_project_members m JOIN academic_project_teams t ON t.id=m.team_id WHERE m.project_id=? AND m.user_id=?').get(project.id,user.id);
        summary.joined = !!team; summary.team = team ? { id:team.id,name:team.name,inviteCode:team.inviteCode } : null;
        summary.submission = team ? await db.prepare('SELECT id,submission_url AS submissionUrl,notes,status,score,feedback,submitted_at AS submittedAt,reviewed_at AS reviewedAt FROM academic_project_submissions WHERE project_id=? AND team_id=?').get(project.id,team.id) || null : null;
      }
      if (includeTeams) summary.submissions = await db.prepare('SELECT s.id,s.submission_url AS submissionUrl,s.notes,s.status,s.score,s.feedback,s.submitted_at AS submittedAt,s.reviewed_at AS reviewedAt,t.name AS teamName,u.name AS submittedBy FROM academic_project_submissions s JOIN academic_project_teams t ON t.id=s.team_id JOIN users u ON u.id=t.created_by WHERE s.project_id=? ORDER BY s.submitted_at').all(project.id);
      return summary;
    };
    if (type === 'projects' && req.method === 'GET' && !itemId) {
      const rows = user.role === 'admin' ? await db.prepare('SELECT p.*,u.name AS professorName FROM academic_projects p JOIN users u ON u.id=p.created_by ORDER BY p.created_at DESC').all()
        : user.role === 'professor' ? await db.prepare('SELECT p.*,u.name AS professorName FROM academic_projects p JOIN users u ON u.id=p.created_by WHERE p.created_by=? ORDER BY p.created_at DESC').all(user.id)
        : await db.prepare("SELECT p.*,u.name AS professorName FROM academic_projects p JOIN users u ON u.id=p.created_by WHERE p.status!='draft' ORDER BY CASE WHEN p.status='open' THEN 0 ELSE 1 END,datetime(p.due_at)").all();
      return json(res,200,{items:await Promise.all(rows.map((project)=>projectSummary(project,user.role!=='student')))});
    }
    if (type === 'projects' && !itemId && req.method === 'POST') {
      if (!roles('admin','professor')(user)) return json(res,403,{error:'Professor access required.'});
      const input=await body(req);const title=String(input.title||'').trim();const description=String(input.description||'').trim();const requirements=String(input.requirements||'').trim();const dueAt=String(input.dueAt||'');const maxTeamSize=Number(input.maxTeamSize||1);const dueDate=new Date(dueAt);
      if(title.length<3||title.length>160||description.length<10||description.length>5000||requirements.length>5000||Number.isNaN(dueDate.getTime())||dueDate.getTime()<=Date.now()||!Number.isInteger(maxTeamSize)||maxTeamSize<1||maxTeamSize>10)return json(res,400,{error:'Enter a title, project brief, future deadline, and team size from 1 to 10.'});
      const projectId=id();await db.prepare('INSERT INTO academic_projects(id,title,description,requirements,due_at,max_team_size,created_by) VALUES(?,?,?,?,?,?,?)').run(projectId,title,description,requirements,dueAt,maxTeamSize,user.id);
      return json(res,201,{item:await projectSummary(await db.prepare('SELECT p.*,u.name AS professorName FROM academic_projects p JOIN users u ON u.id=p.created_by WHERE p.id=?').get(projectId),true)});
    }
    if (type === 'projects' && itemId && req.method === 'GET') {
      const project=await db.prepare('SELECT p.*,u.name AS professorName FROM academic_projects p JOIN users u ON u.id=p.created_by WHERE p.id=?').get(itemId);
      if(!project)return json(res,404,{error:'Project brief not found.'});
      if(user.role==='student'&&project.status==='draft')return json(res,404,{error:'Project brief not found.'});
      if(user.role==='professor'&&project.created_by!==user.id)return json(res,403,{error:'You can only manage your own project briefs.'});
      const result=await projectSummary(project,user.role!=='student');
      if(user.role==='student'&&result.team)result.team.members=await db.prepare('SELECT u.id,u.name FROM academic_project_members m JOIN users u ON u.id=m.user_id WHERE m.team_id=? ORDER BY m.joined_at').all(result.team.id);
      return json(res,200,{item:result});
    }
    if (type === 'projects' && ((itemId && parts[3] === 'join') || itemId === 'join') && req.method === 'POST') {
      if(user.role!=='student')return json(res,403,{error:'Student access required.'});
      const projectId = itemId === 'join' ? String(url.searchParams.get('projectId') || '') : itemId;
      if (!projectId) return json(res,400,{error:'Choose a project to join.'});
      const project=await db.prepare("SELECT * FROM academic_projects WHERE id=? AND status='open'").get(projectId);
      if(!project||new Date(project.due_at).getTime()<=Date.now())return json(res,400,{error:'This project is closed for new participants.'});
      if(await db.prepare('SELECT 1 FROM academic_project_members WHERE project_id=? AND user_id=?').get(projectId,user.id))return json(res,409,{error:'You already joined this project.'});
      const input=await body(req);let team;
      if(input.inviteCode){team=await db.prepare('SELECT * FROM academic_project_teams WHERE project_id=? AND invite_code=?').get(projectId,String(input.inviteCode).trim());if(!team)return json(res,404,{error:'That team invitation was not found.'});}
      else{const teamId=id();const teamName=String(input.teamName||`${user.name} study team`).trim().slice(0,80);const inviteCode=token().slice(0,10).toUpperCase();await db.prepare('INSERT INTO academic_project_teams(id,project_id,name,invite_code,created_by) VALUES(?,?,?,?,?)').run(teamId,projectId,teamName,inviteCode,user.id);team=await db.prepare('SELECT * FROM academic_project_teams WHERE id=?').get(teamId);}
      const size=Number((await db.prepare('SELECT COUNT(*) AS count FROM academic_project_members WHERE team_id=?').get(team.id)).count);
      if(size>=project.max_team_size)return json(res,409,{error:'This team has reached the maximum size.'});
      await db.prepare('INSERT INTO academic_project_members(project_id,team_id,user_id) VALUES(?,?,?)').run(projectId,team.id,user.id);
      return json(res,201,{team:{id:team.id,name:team.name,inviteCode:team.invite_code},message:'You joined the project.'});
    }
    if (type === 'projects' && itemId && parts[3] === 'submit' && req.method === 'POST') {
      if(user.role!=='student')return json(res,403,{error:'Student access required.'});
      const project=await db.prepare("SELECT * FROM academic_projects WHERE id=? AND status='open'").get(itemId);
      if(!project||new Date(project.due_at).getTime()<=Date.now())return json(res,400,{error:'The submission deadline has passed.'});
      const membership=await db.prepare('SELECT team_id FROM academic_project_members WHERE project_id=? AND user_id=?').get(itemId,user.id);if(!membership)return json(res,403,{error:'Join this project before submitting work.'});
      const input=await body(req);const submissionUrl=String(input.submissionUrl||'').trim();const notes=String(input.notes||'').trim();let parsedUrl;try{parsedUrl=new URL(submissionUrl);}catch{}
      if(!parsedUrl||!['http:','https:'].includes(parsedUrl.protocol)||submissionUrl.length>1000||notes.length>5000)return json(res,400,{error:'Add a valid project link and keep notes under 5,000 characters.'});
      const existing=await db.prepare('SELECT id FROM academic_project_submissions WHERE project_id=? AND team_id=?').get(itemId,membership.team_id);
      if(existing)await db.prepare("UPDATE academic_project_submissions SET submission_url=?,notes=?,status='submitted',submitted_at=datetime('now'),score=NULL,feedback='',reviewed_by=NULL,reviewed_at=NULL WHERE id=?").run(submissionUrl,notes,existing.id);
      else await db.prepare('INSERT INTO academic_project_submissions(id,project_id,team_id,submission_url,notes) VALUES(?,?,?,?,?)').run(id(),itemId,membership.team_id,submissionUrl,notes);
      const submission=await db.prepare('SELECT id,submission_url AS submissionUrl,notes,status,score,feedback,submitted_at AS submittedAt FROM academic_project_submissions WHERE project_id=? AND team_id=?').get(itemId,membership.team_id);
      return json(res,201,{item:submission,message:'Your work has been submitted.'});
    }
    if (type === 'projects' && itemId && parts[3] === 'reviews' && parts[4] && req.method === 'PATCH') {
      const project=await db.prepare('SELECT * FROM academic_projects WHERE id=?').get(itemId);if(!project)return json(res,404,{error:'Project brief not found.'});
      if(user.role!=='admin'&&(user.role!=='professor'||project.created_by!==user.id))return json(res,403,{error:'Only the professor who posted this brief can review it.'});
      const input=await body(req);const score=Number(input.score);const feedback=String(input.feedback||'').trim();if(!Number.isFinite(score)||score<0||score>100||feedback.length<3||feedback.length>5000)return json(res,400,{error:'Enter a score from 0 to 100 and written feedback.'});
      const update=await db.prepare("UPDATE academic_project_submissions SET score=?,feedback=?,status='reviewed',reviewed_by=?,reviewed_at=datetime('now') WHERE id=? AND project_id=?").run(score,feedback,user.id,parts[4],itemId);
      if(!update.changes)return json(res,404,{error:'Submission not found.'});return json(res,200,{ok:true});
    }
    if (type === 'projects' && itemId && req.method === 'PATCH') {
      const project = await db.prepare('SELECT * FROM academic_projects WHERE id=?').get(itemId);
      if (!project) return json(res,404,{error:'Project brief not found.'});
      if (user.role !== 'admin' && (user.role !== 'professor' || project.created_by !== user.id)) return json(res,403,{error:'You cannot manage this project brief.'});

      const input = await body(req);
      const status = String(input.status ?? project.status);
      if (!['open','closed','completed'].includes(status)) return json(res,400,{error:'Choose open, closed, or completed.'});

      const title = String(input.title ?? project.title).trim();
      const description = String(input.description ?? project.description).trim();
      const requirements = String(input.requirements ?? project.requirements ?? '').trim();
      const dueAt = String(input.dueAt ?? project.due_at);
      const maxTeamSize = Number(input.maxTeamSize ?? project.max_team_size);
      const dueDate = new Date(dueAt);

      if (title.length < 3 || title.length > 160 || description.length < 10 || description.length > 5000 || requirements.length > 5000 || Number.isNaN(dueDate.getTime()) || (input.dueAt !== undefined && dueDate.getTime() <= Date.now()) || !Number.isInteger(maxTeamSize) || maxTeamSize < 1 || maxTeamSize > 10) {
        return json(res,400,{error:'Enter a valid title, project brief, future deadline, and team size from 1 to 10.'});
      }

      await db.prepare('UPDATE academic_projects SET title=?,description=?,requirements=?,due_at=?,max_team_size=?,status=? WHERE id=?')
        .run(title,description,requirements,dueAt,maxTeamSize,status,itemId);

      return json(res,200,{item:await db.prepare('SELECT * FROM academic_projects WHERE id=?').get(itemId)});
    }    const canManage = roles('admin','professor')(user);
    const courseData = async (table) => await db.prepare(`SELECT * FROM ${table} ORDER BY created_at DESC`).all();
    if (type === 'courses' && itemId && parts[3] === 'students' && req.method === 'GET') {
      const course = await db.prepare('SELECT * FROM courses WHERE id=?').get(itemId);
      if (!course) return json(res, 404, { error: 'Course not found.' });
      if (user.role === 'student') return json(res, 403, { error: 'You cannot view this course roster.' });
      return json(res, 200, { students: await db.prepare('SELECT u.id,u.name,u.email,sp.student_number AS studentNumber FROM enrollments e JOIN users u ON u.id=e.student_id LEFT JOIN student_profiles sp ON sp.user_id=u.id WHERE e.course_id=? ORDER BY u.name').all(itemId) });
    }
    if (type === 'courses' && req.method === 'GET') {
      const rows = user.role === 'student' ? await db.prepare('SELECT c.* FROM courses c JOIN enrollments e ON e.course_id=c.id WHERE e.student_id=? ORDER BY c.name').all(user.id) : user.role==='professor' ? await db.prepare('SELECT * FROM courses WHERE professor_id=? ORDER BY name').all(user.id) : await courseData('courses');
      return json(res, 200, { items: rows });
    }
    if (type === 'courses' && req.method === 'POST') {
      if (!roles('admin')(user)) return json(res, 403, { error: 'Administrator access required.' });
      const input = await body(req); const courseId = id();
      const code=String(input.code||'').trim().toUpperCase();const name=String(input.name||'').trim();const description=String(input.description||'');const department=String(input.department||'').trim();const semester=Number(input.semester||1);const credits=Number(input.credits||3);const professorId=input.professorId||null;
      if(!code||code.length>32||!name||name.length>200||description.length>5000||department.length>120||!Number.isInteger(semester)||semester<1||semester>20||!Number.isInteger(credits)||credits<1||credits>8)return json(res,400,{error:'Enter valid course details.'});
      if(professorId&&!await db.prepare("SELECT 1 FROM users WHERE id=? AND role='professor'").get(professorId))return json(res,400,{error:'Professor account not found.'});
      await db.prepare('INSERT INTO courses(id,code,name,description,professor_id,department,semester,credits) VALUES(?,?,?,?,?,?,?,?)').run(courseId,code,name,description,professorId,department,semester,credits);
      return json(res, 201, { item: await db.prepare('SELECT * FROM courses WHERE id=?').get(courseId) });
    }
    if (type === 'courses' && itemId && req.method === 'PATCH') {
      if (!roles('admin')(user)) return json(res,403,{error:'Administrator access required.'}); const input=await body(req); const existing=await db.prepare('SELECT * FROM courses WHERE id=?').get(itemId); if(!existing)return json(res,404,{error:'Course not found.'});
      const merged={code:String(input.code??existing.code).trim().toUpperCase(),name:String(input.name??existing.name).trim(),description:String(input.description??existing.description),professorId:input.professorId===undefined?existing.professor_id:input.professorId,department:String(input.department??existing.department),semester:Number(input.semester??existing.semester),credits:Number(input.credits??existing.credits)};
      if(!merged.code||merged.code.length>32||!merged.name||merged.name.length>200||merged.description.length>5000||merged.department.length>120||!Number.isInteger(merged.semester)||merged.semester<1||merged.semester>20||!Number.isInteger(merged.credits)||merged.credits<1||merged.credits>8)return json(res,400,{error:'Enter valid course details.'});
      if(merged.professorId&&!await db.prepare("SELECT 1 FROM users WHERE id=? AND role='professor'").get(merged.professorId))return json(res,400,{error:'Professor account not found.'});
      await db.prepare('UPDATE courses SET code=?,name=?,description=?,professor_id=?,department=?,semester=?,credits=? WHERE id=?').run(merged.code,merged.name,merged.description,merged.professorId,merged.department,merged.semester,merged.credits,itemId); return json(res,200,{item:await db.prepare('SELECT * FROM courses WHERE id=?').get(itemId)});
    }
    if (type === 'courses' && itemId && req.method === 'DELETE') {
      if (!roles('admin')(user)) return json(res, 403, { error: 'Administrator access required.' });
      const result = await db.prepare('DELETE FROM courses WHERE id=?').run(itemId); return json(res, result.changes ? 200 : 404, { ok: !!result.changes });
    }
    if (type === 'enrollments' && req.method === 'GET') {
      if (!roles('admin')(user)) return json(res, 403, { error: 'Administrator access required.' });
      const courseId = url.searchParams.get('courseId') || '';
      return json(res, 200, { studentIds: (await db.prepare('SELECT student_id FROM enrollments WHERE course_id=?').all(courseId)).map((row) => row.student_id) });
    }
    if (type === 'enrollments' && req.method === 'DELETE') {
      if (!roles('admin')(user)) return json(res, 403, { error: 'Administrator access required.' });
      await db.prepare('DELETE FROM enrollments WHERE course_id=? AND student_id=?').run(url.searchParams.get('courseId') || '', url.searchParams.get('studentId') || '');
      return json(res, 200, { ok: true });
    }
    if (type === 'enrollments' && req.method === 'GET') {
      if (!roles('admin')(user)) return json(res, 403, { error: 'Administrator access required.' });
      const courseId = url.searchParams.get('courseId') || '';
      return json(res, 200, { studentIds: (await db.prepare('SELECT student_id FROM enrollments WHERE course_id=?').all(courseId)).map((row) => row.student_id) });
    }
    if (type === 'enrollments' && req.method === 'DELETE') {
      if (!roles('admin')(user)) return json(res, 403, { error: 'Administrator access required.' });
      await db.prepare('DELETE FROM enrollments WHERE course_id=? AND student_id=?').run(url.searchParams.get('courseId') || '', url.searchParams.get('studentId') || '');
      return json(res, 200, { ok: true });
    }
    if (type === 'enrollments' && req.method === 'POST') {
      if (!roles('admin')(user)) return json(res, 403, { error: 'Administrator access required.' });
      const input = await body(req); if (!await db.prepare('SELECT 1 FROM users WHERE id=? AND role=\'student\'').get(input.studentId)) return json(res, 400, { error: 'Student not found.' });
      if (!await db.prepare('SELECT 1 FROM courses WHERE id=?').get(input.courseId)) return json(res,400,{error:'Course not found.'});
      await db.prepare('INSERT OR IGNORE INTO enrollments(student_id,course_id) VALUES(?,?)').run(input.studentId,input.courseId); return json(res,201,{ok:true});
    }
    if (type === 'assignments' && req.method === 'GET') return json(res,200,{items:user.role==='student'?await db.prepare('SELECT a.* FROM assignments a JOIN enrollments e ON e.course_id=a.course_id WHERE e.student_id=? ORDER BY a.due_at').all(user.id):user.role==='professor'?await db.prepare('SELECT a.* FROM assignments a JOIN courses c ON c.id=a.course_id WHERE c.professor_id=? ORDER BY a.due_at').all(user.id):await courseData('assignments')});
    if (type === 'assignments' && req.method === 'POST') {
      if (!canManage) return json(res,403,{error:'Professor or administrator access required.'});
      const input=await body(req); if(!input.courseId||!String(input.title||'').trim()||!input.dueAt) return json(res,400,{error:'Course, title, and due date are required.'});
      if(user.role==='professor'&&!await db.prepare('SELECT 1 FROM courses WHERE id=? AND professor_id=?').get(input.courseId,user.id))return json(res,403,{error:'You can only manage assignments for your courses.'});
      const newId=id(); await db.prepare('INSERT INTO assignments(id,course_id,title,description,due_at,created_by) VALUES(?,?,?,?,?,?)').run(newId,input.courseId,String(input.title).trim(),String(input.description||''),input.dueAt,user.id); return json(res,201,{item:await db.prepare('SELECT * FROM assignments WHERE id=?').get(newId)});
    }
    if(type==='assignments'&&itemId&&['PATCH','DELETE'].includes(req.method||'')){
      const existing=await db.prepare('SELECT * FROM assignments WHERE id=?').get(itemId);if(!existing)return json(res,404,{error:'Assignment not found.'});if(user.role==='student'||(user.role==='professor'&&existing.created_by!==user.id))return json(res,403,{error:'You cannot manage this assignment.'});
      if(req.method==='DELETE'){await db.prepare('DELETE FROM assignments WHERE id=?').run(itemId);return json(res,200,{ok:true});}const input=await body(req);const merged={title:String(input.title??existing.title).trim(),description:String(input.description??existing.description),dueAt:String(input.dueAt??existing.due_at)};if(!merged.title||!merged.dueAt)return json(res,400,{error:'Title and due date are required.'});await db.prepare('UPDATE assignments SET title=?,description=?,due_at=? WHERE id=?').run(merged.title,merged.description,merged.dueAt,itemId);return json(res,200,{item:await db.prepare('SELECT * FROM assignments WHERE id=?').get(itemId)});
    }
    if (type === 'exams' && req.method === 'GET') return json(res,200,{items:user.role==='student'?await db.prepare('SELECT x.* FROM exams x JOIN enrollments e ON e.course_id=x.course_id WHERE e.student_id=? ORDER BY x.starts_at').all(user.id):user.role==='professor'?await db.prepare('SELECT x.* FROM exams x JOIN courses c ON c.id=x.course_id WHERE c.professor_id=? ORDER BY x.starts_at').all(user.id):await courseData('exams')});
    if (type === 'exams' && req.method === 'POST') {
      if(!canManage)return json(res,403,{error:'Professor or administrator access required.'}); const input=await body(req); if(!input.courseId||!input.title||!input.startsAt)return json(res,400,{error:'Course, title, and start time are required.'});if(user.role==='professor'&&!await db.prepare('SELECT 1 FROM courses WHERE id=? AND professor_id=?').get(input.courseId,user.id))return json(res,403,{error:'You can only schedule exams for your courses.'});const newId=id(); await db.prepare('INSERT INTO exams(id,course_id,title,starts_at,room) VALUES(?,?,?,?,?)').run(newId,input.courseId,String(input.title).trim(),input.startsAt,String(input.room||'')); return json(res,201,{item:await db.prepare('SELECT * FROM exams WHERE id=?').get(newId)});
    }
    if(type==='exams'&&itemId&&['PATCH','DELETE'].includes(req.method||'')){
      const existing=await db.prepare('SELECT * FROM exams WHERE id=?').get(itemId);if(!existing)return json(res,404,{error:'Exam not found.'});if(user.role==='student'||(user.role==='professor'&&!await db.prepare('SELECT 1 FROM courses WHERE id=? AND professor_id=?').get(existing.course_id,user.id)))return json(res,403,{error:'You cannot manage this exam.'});if(req.method==='DELETE'){await db.prepare('DELETE FROM exams WHERE id=?').run(itemId);return json(res,200,{ok:true});}const input=await body(req);const merged={title:String(input.title??existing.title).trim(),startsAt:String(input.startsAt??existing.starts_at),room:String(input.room??existing.room)};if(!merged.title||!merged.startsAt)return json(res,400,{error:'Title and start time are required.'});await db.prepare('UPDATE exams SET title=?,starts_at=?,room=? WHERE id=?').run(merged.title,merged.startsAt,merged.room,itemId);return json(res,200,{item:await db.prepare('SELECT * FROM exams WHERE id=?').get(itemId)});
    }
    if (type === 'notices' && req.method === 'GET') {
      const rows = user.role === 'professor'
        ? await db.prepare('SELECT * FROM notices WHERE created_by=? ORDER BY datetime(published_at) DESC').all(user.id)
        : await db.prepare('SELECT * FROM notices ORDER BY datetime(published_at) DESC').all();
      return json(res,200,{items:rows});
    }
    if (type === 'notices' && req.method === 'POST') {
      if(!canManage)return json(res,403,{error:'Professor or administrator access required.'}); const input=await body(req); if(!String(input.title||'').trim()||!String(input.content||'').trim())return json(res,400,{error:'Title and message are required.'}); const newId=id(); await db.prepare('INSERT INTO notices(id,title,content,created_by) VALUES(?,?,?,?)').run(newId,String(input.title).trim(),String(input.content).trim(),user.id); return json(res,201,{item:await db.prepare('SELECT * FROM notices WHERE id=?').get(newId)});
    }
    if(type==='notices'&&itemId&&['PATCH','DELETE'].includes(req.method||'')){
      const existing=await db.prepare('SELECT * FROM notices WHERE id=?').get(itemId);if(!existing)return json(res,404,{error:'Notice not found.'});if(user.role==='student'||(user.role==='professor'&&existing.created_by!==user.id))return json(res,403,{error:'You cannot manage this notice.'});if(req.method==='DELETE'){await db.prepare('DELETE FROM notices WHERE id=?').run(itemId);return json(res,200,{ok:true});}const input=await body(req);const title=String(input.title??existing.title).trim();const content=String(input.content??existing.content).trim();if(!title||!content)return json(res,400,{error:'Title and message are required.'});await db.prepare('UPDATE notices SET title=?,content=? WHERE id=?').run(title,content,itemId);return json(res,200,{item:await db.prepare('SELECT * FROM notices WHERE id=?').get(itemId)});
    }
    if (type === 'events' && !itemId && req.method === 'GET') {
      const regs = await db.prepare("SELECT owner_id, json_extract(payload,'$.eventId') AS eventId FROM records WHERE kind='event-registrations'").all();
      const rows = await db.prepare("SELECT * FROM records WHERE kind='events' ORDER BY created_at DESC").all();
      return json(res,200,{items:rows.map((row)=>({id:row.id,...JSON.parse(row.payload),ownerId:row.owner_id,createdAt:row.created_at,registeredCount:regs.filter((g)=>g.eventId===row.id).length,registered:regs.some((g)=>g.eventId===row.id&&g.owner_id===user.id)}))});
    }
    if (type === 'events' && itemId && parts[3] === 'participants' && req.method === 'GET') {
      if (user.role === 'student') return json(res, 403, { error: 'Not allowed.' });
      return json(res, 200, { participants: await db.prepare("SELECT u.id,u.name,u.email FROM records r JOIN users u ON u.id=r.owner_id WHERE r.kind='event-registrations' AND json_extract(r.payload,'$.eventId')=? ORDER BY u.name").all(itemId) });
    }
    if (type === 'events' && ((itemId && parts[3] === 'register') || itemId === 'register') && req.method === 'POST') {
      if (user.role !== 'student') return json(res,403,{error:'Student access required.'});
      const eventId = itemId === 'register' ? String(url.searchParams.get('eventId') || '') : itemId;
      if (!eventId) return json(res,400,{error:'Choose an event to register for.'});
      const ev = await db.prepare("SELECT * FROM records WHERE id=? AND kind='events'").get(eventId);
      if (!ev) return json(res,404,{error:'Event not found.'});
      const mine = await db.prepare("SELECT id FROM records WHERE kind='event-registrations' AND owner_id=? AND json_extract(payload,'$.eventId')=?").get(user.id,eventId);
      if (mine) { await db.prepare('DELETE FROM records WHERE id=?').run(mine.id); return json(res,200,{registered:false}); }
      const max = Number(JSON.parse(ev.payload).maxParticipants || 0);
      const countRow = await db.prepare("SELECT COUNT(*) AS c FROM records WHERE kind='event-registrations' AND json_extract(payload,'$.eventId')=?").get(eventId);
      const count = Number(countRow?.c || 0);
      if (max > 0 && count >= max) return json(res,409,{error:'This event is full.'});
      await db.prepare("INSERT INTO records(id,kind,owner_id,payload) VALUES(?,?,?,?)").run(id(),'event-registrations',user.id,JSON.stringify({eventId}));
      return json(res,200,{registered:true});
    }
    if (type === 'submissions' && itemId && req.method === 'PATCH' && user.role !== 'student') {
      if (!canManage) return json(res,403,{error:'Professor or administrator access required.'});
      const existing = await db.prepare("SELECT r.*,a.course_id AS assignment_course_id FROM records r LEFT JOIN assignments a ON a.id=json_extract(r.payload,'$.assignmentId') WHERE r.id=? AND r.kind='submissions'").get(itemId);
      if (!existing) return json(res,404,{error:'Submission not found.'});
      const courseId = existing.assignment_course_id || existing.course_id;
      if (user.role === 'professor' && (!courseId || !await db.prepare('SELECT 1 FROM courses WHERE id=? AND professor_id=?').get(courseId,user.id))) return json(res,403,{error:'You can only grade submissions for your courses.'});
      const input = await body(req);
      const grade = Number(input.grade);
      if (input.grade === '' || !Number.isFinite(grade) || grade < 0 || grade > 100) return json(res,400,{error:'Enter a grade from 0 to 100.'});
      const merged = {...JSON.parse(existing.payload),grade,feedback:String(input.feedback ?? ''),status:'graded',gradedAt:new Date().toISOString()};
      await db.prepare('UPDATE records SET course_id=?,payload=? WHERE id=?').run(courseId,JSON.stringify(merged),itemId);
      return json(res,200,{item:{id:itemId,...merged,ownerId:existing.owner_id,courseId}});
    }
    if (resources.has(type) && ['GET','POST','PATCH','DELETE'].includes(req.method || '')) {
      if (req.method === 'GET') {
        const rows = user.role === 'admin' ? await db.prepare('SELECT * FROM records WHERE kind=? ORDER BY created_at DESC').all(type) : user.role==='professor' ? await db.prepare('SELECT * FROM records WHERE kind=? AND (owner_id=? OR course_id IN (SELECT id FROM courses WHERE professor_id=?)) ORDER BY created_at DESC').all(type,user.id,user.id) : type==='study-materials' ? await db.prepare('SELECT * FROM records WHERE kind=? AND course_id IN (SELECT course_id FROM enrollments WHERE student_id=?) ORDER BY created_at DESC').all(type,user.id) : await db.prepare('SELECT * FROM records WHERE kind=? AND (owner_id=? OR owner_id IS NULL) ORDER BY created_at DESC').all(type,user.id);
        const items = await Promise.all(rows.map(async (row) => { const owner = await db.prepare('SELECT name FROM users WHERE id=?').get(row.owner_id); return { id:row.id,...JSON.parse(row.payload),ownerId:row.owner_id,courseId:row.course_id,createdAt:row.created_at,studentName:owner?.name||'' }; }));
        return json(res,200,{items});
      }
      const existing=itemId?await db.prepare('SELECT * FROM records WHERE id=? AND kind=?').get(itemId,type):null;
      if (req.method === 'PATCH') {
        if (!existing) return json(res,404,{error:'Record not found.'});
        if (!canManage || (user.role === 'professor' && existing.owner_id !== user.id && !await db.prepare('SELECT 1 FROM courses WHERE id=? AND professor_id=?').get(existing.course_id,user.id))) return json(res,403,{error:'You cannot manage this record.'});
        const input=await body(req); const merged={...JSON.parse(existing.payload),...input};
        if(type==='events' && input.maxParticipants !== undefined && (!Number.isInteger(Number(input.maxParticipants)) || Number(input.maxParticipants)<0)) return json(res,400,{error:'Maximum participants must be zero or a positive whole number.'});
        if(type==='study-materials' && input.courseId && user.role==='professor' && !await db.prepare('SELECT 1 FROM courses WHERE id=? AND professor_id=?').get(input.courseId,user.id)) return json(res,403,{error:'You can only manage materials for your courses.'});
        await db.prepare('UPDATE records SET course_id=?,payload=? WHERE id=?').run(merged.courseId||existing.course_id,JSON.stringify(merged),itemId);
        return json(res,200,{item:{id:itemId,...merged,ownerId:existing.owner_id,courseId:merged.courseId||existing.course_id}});
      }
      if(req.method==='POST') {
        if(type==='submissions' ? user.role!=='student' : !canManage) return json(res,403,{error:'You do not have permission to create this record.'});
        const input=await body(req);
        if(type==='submissions'){
          const assignment=await db.prepare('SELECT course_id FROM assignments WHERE id=?').get(input.assignmentId);if(!assignment)return json(res,404,{error:'Assignment not found.'});
          if(!await db.prepare('SELECT 1 FROM enrollments WHERE student_id=? AND course_id=?').get(user.id,assignment.course_id))return json(res,403,{error:'You are not enrolled in this assignment course.'});
          if(await db.prepare("SELECT 1 FROM records WHERE kind='submissions' AND owner_id=? AND json_extract(payload,'$.assignmentId')=?").get(user.id,input.assignmentId))return json(res,409,{error:'You already submitted this assignment.'});
          const submission={assignmentId:input.assignmentId,fileName:String(input.fileName||''),fileUrl:String(input.fileUrl||''),notes:String(input.notes||''),status:'submitted',submittedAt:new Date().toISOString()};const newId=id();await db.prepare('INSERT INTO records(id,kind,owner_id,course_id,payload) VALUES(?,?,?,?,?)').run(newId,type,user.id,assignment.course_id,JSON.stringify(submission));return json(res,201,{item:{id:newId,...submission,ownerId:user.id,courseId:assignment.course_id}});
        }
        if(user.role==='professor'&&input.courseId&&!await db.prepare('SELECT 1 FROM courses WHERE id=? AND professor_id=?').get(input.courseId,user.id))return json(res,403,{error:'You can only manage records for your courses.'});
        const ownerId=input.ownerId||(user.role==='professor'?user.id:null);const newId=id(); await db.prepare('INSERT INTO records(id,kind,owner_id,course_id,payload) VALUES(?,?,?,?,?)').run(newId,type,ownerId,input.courseId||null,JSON.stringify(input)); return json(res,201,{item:{id:newId,...input,ownerId}});
      }
      if(!existing)return json(res,404,{error:'Record not found.'}); if(user.role==='student'&&existing.owner_id!==user.id)return json(res,403,{error:'You can only access your own records.'}); if(type==='submissions'&&user.role==='student'&&req.method!=='PATCH')return json(res,403,{error:'You cannot delete submissions.'}); if(user.role==='student'&&type!=='submissions')return json(res,403,{error:'Professor or administrator access required.'});if(user.role==='professor'&&existing.owner_id!==user.id&&!await db.prepare('SELECT 1 FROM courses WHERE id=? AND professor_id=?').get(existing.course_id,user.id))return json(res,403,{error:'You cannot manage this record.'});
      if(req.method==='DELETE'){await db.prepare('DELETE FROM records WHERE id=?').run(itemId);return json(res,200,{ok:true});}
      const input=await body(req);let merged;
      if(type==='submissions'&&user.role==='student'){
        merged={...JSON.parse(existing.payload),fileName:String(input.fileName??JSON.parse(existing.payload).fileName??''),fileUrl:String(input.fileUrl??JSON.parse(existing.payload).fileUrl??''),notes:String(input.notes??JSON.parse(existing.payload).notes??''),status:'submitted',submittedAt:new Date().toISOString()};
      }else merged={...JSON.parse(existing.payload),...input};
      await db.prepare('UPDATE records SET payload=? WHERE id=?').run(JSON.stringify(merged),itemId); return json(res,200,{item:{id:itemId,...merged}});
    }
    return json(res,404,{error:'Route not found.'});
  } catch (error) {
    if (error.status) return json(res,error.status,{error:error.message});
    if (error.code === '23505' || String(error.message).includes('UNIQUE constraint failed')) return json(res,409,{error:'A record with that value already exists.'});
    console.error('API request failed:', error.message);
    return json(res,500,{error:'The request could not be completed.'});
  }
});

export { api, db };
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const host=config.production?'0.0.0.0':'127.0.0.1';
  const server=api.listen(port,host,()=>console.log(`Study Latch API listening on http://${host}:${port}`));
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(()=>{db.close();process.exit(0);}));
}







