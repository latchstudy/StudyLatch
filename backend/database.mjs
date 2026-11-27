import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Pool } from '@neondatabase/serverless';
import { config } from './config.mjs';
import { hashPassword, id, validEmail, validPassword } from './security.mjs';

const pool = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL, max: 1, idleTimeoutMillis: 5000, connectionTimeoutMillis: 10000 }) : null;
if (!pool) mkdirSync(dirname(config.databasePath), { recursive: true });
const localDb = pool ? null : new DatabaseSync(config.databasePath);
function postgresStatement(source) {
  let sql = source.replace(/\bcollate\s+nocase\b/gi, '').replace(/datetime\(\s*'now'\s*\)/gi, 'CURRENT_TIMESTAMP');
  sql = sql.replace(/datetime\(\s*([\w.]+)\s*\)/gi, '($1)::timestamp');
  sql = sql.replace(/json_extract\(\s*(?:[A-Za-z_][A-Za-z0-9_]*\.)?payload\s*,\s*'\$\.([A-Za-z0-9_]+)'\s*\)/gi, "payload::jsonb ->> '$1'");
  const ignore = /insert\s+or\s+ignore\s+into/i.test(sql);
  sql = sql.replace(/insert\s+or\s+ignore\s+into/i, 'INSERT INTO');
  let index = 0;
  sql = sql.replace(/\?/g, () => `$${++index}`);
  if (ignore && !/on\s+conflict/i.test(sql)) sql = `${sql} ON CONFLICT DO NOTHING`;
  return sql;
}
export const db = pool ? {
  async exec(source) {
    for (const statement of source.split(';').map((value) => value.trim()).filter(Boolean)) await pool.query(postgresStatement(statement));
  },
  prepare(sql) {
    return {
      async get(...args) { const result = await pool.query(postgresStatement(sql), args); return result.rows[0]; },
      async all(...args) { const result = await pool.query(postgresStatement(sql), args); return result.rows; },
      async run(...args) { const result = await pool.query(postgresStatement(sql), args); return { changes: result.rowCount, lastInsertRowid: result.rows[0]?.id }; },
    };
  },
  async batch(statements) {
    const client = await pool.connect();
    try { await client.query('BEGIN'); for (const { sql, args = [] } of statements) await client.query(postgresStatement(sql), args); await client.query('COMMIT'); }
    catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  },
  close() { return pool.end(); },
} : {
  exec: (sql) => localDb.exec(sql),
  prepare: (sql) => localDb.prepare(sql),
  batch(statements) {
    localDb.exec('BEGIN IMMEDIATE');
    try { for (const { sql, args = [] } of statements) localDb.prepare(sql).run(...args); localDb.exec('COMMIT'); }
    catch (error) { localDb.exec('ROLLBACK'); throw error; }
  },
  close: () => localDb.close(),
};
await db.exec(`
  ${pool ? '' : 'PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;'}
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('student','professor','admin')),
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at BIGINT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS password_resets (
    token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at BIGINT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS email_verifications (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL,
    password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('student','professor')),
    code_hash TEXT NOT NULL, expires_at BIGINT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS email_verification_limits (
    email TEXT PRIMARY KEY COLLATE NOCASE, window_started_at BIGINT NOT NULL,
    send_count INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS courses (
    id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
    professor_id TEXT REFERENCES users(id) ON DELETE SET NULL, department TEXT NOT NULL DEFAULT '',
    semester INTEGER NOT NULL DEFAULT 1, credits INTEGER NOT NULL DEFAULT 3, created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS student_profiles (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    student_number TEXT NOT NULL UNIQUE, program TEXT NOT NULL DEFAULT '', semester INTEGER NOT NULL DEFAULT 1,
    gpa REAL CHECK(gpa IS NULL OR (gpa >= 0 AND gpa <= 4))
  );
  CREATE TABLE IF NOT EXISTS professor_profiles (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    department TEXT NOT NULL DEFAULT '', designation TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS enrollments (
    student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY(student_id, course_id)
  );
  CREATE TABLE IF NOT EXISTS assignments (
    id TEXT PRIMARY KEY, course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', due_at TEXT NOT NULL,
    created_by TEXT REFERENCES users(id) ON DELETE SET NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS exams (
    id TEXT PRIMARY KEY, course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL, starts_at TEXT NOT NULL, room TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS notices (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, content TEXT NOT NULL,
    created_by TEXT REFERENCES users(id) ON DELETE SET NULL, published_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS records (
    id TEXT PRIMARY KEY, kind TEXT NOT NULL, owner_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    course_id TEXT REFERENCES courses(id) ON DELETE CASCADE, payload TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS academic_projects (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL, requirements TEXT NOT NULL DEFAULT '',
    due_at TEXT NOT NULL, max_team_size INTEGER NOT NULL DEFAULT 1 CHECK(max_team_size BETWEEN 1 AND 10),
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed','completed')),
    created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS academic_project_teams (
    id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES academic_projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL, invite_code TEXT NOT NULL UNIQUE, created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS academic_project_members (
    project_id TEXT NOT NULL REFERENCES academic_projects(id) ON DELETE CASCADE,
    team_id TEXT NOT NULL REFERENCES academic_project_teams(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY(project_id,user_id)
  );
  CREATE TABLE IF NOT EXISTS academic_project_submissions (
    id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES academic_projects(id) ON DELETE CASCADE,
    team_id TEXT NOT NULL REFERENCES academic_project_teams(id) ON DELETE CASCADE,
    submission_url TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'submitted',
    score REAL, feedback TEXT NOT NULL DEFAULT '', submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
    reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL, reviewed_at TEXT
  );
  CREATE INDEX IF NOT EXISTS academic_project_status ON academic_projects(status,due_at);
  CREATE INDEX IF NOT EXISTS academic_project_members_team ON academic_project_members(team_id);
  CREATE INDEX IF NOT EXISTS academic_project_submissions_owner ON academic_project_submissions(project_id,team_id);  CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS records_kind ON records(kind);
`);

await db.exec(`CREATE TABLE IF NOT EXISTS user_details (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  avatar_url TEXT NOT NULL DEFAULT '',
  data TEXT NOT NULL DEFAULT '{}'
);`);

if (pool) {
  await db.exec(`
    ALTER TABLE sessions ALTER COLUMN expires_at TYPE BIGINT;
    ALTER TABLE password_resets ALTER COLUMN expires_at TYPE BIGINT;
    ALTER TABLE email_verifications ALTER COLUMN expires_at TYPE BIGINT;
    ALTER TABLE email_verifications ALTER COLUMN created_at TYPE BIGINT;
    ALTER TABLE email_verification_limits ALTER COLUMN window_started_at TYPE BIGINT;
  `);
}
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  if (!validEmail(email)) throw new Error('ADMIN_EMAIL must be a valid email address.');
  if (process.env.ADMIN_PASSWORD.length < 16 || !validPassword(process.env.ADMIN_PASSWORD)) throw new Error('ADMIN_PASSWORD must contain at least 16 characters with a letter and a number.');
  if (!await db.prepare('SELECT id FROM users WHERE email=?').get(email)) {
    await db.prepare("INSERT INTO users(id,name,email,password_hash,role) VALUES(?,?,?,?, 'admin')")
      .run(id(), process.env.ADMIN_NAME || 'Platform administrator', email, hashPassword(process.env.ADMIN_PASSWORD));
  }
}

