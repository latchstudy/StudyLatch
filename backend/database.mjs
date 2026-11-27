import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { config } from './config.mjs';
import { hashPassword, id, validEmail, validPassword } from './security.mjs';

mkdirSync(dirname(config.databasePath), { recursive: true });
export const db = new DatabaseSync(config.databasePath);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('student','professor','admin')),
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS password_resets (
    token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS email_verifications (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL,
    password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('student','professor')),
    code_hash TEXT NOT NULL, expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS email_verification_limits (
    email TEXT PRIMARY KEY COLLATE NOCASE, window_started_at INTEGER NOT NULL,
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

db.exec(`CREATE TABLE IF NOT EXISTS user_details (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  avatar_url TEXT NOT NULL DEFAULT '',
  data TEXT NOT NULL DEFAULT '{}'
);`);

if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  if (!validEmail(email)) throw new Error('ADMIN_EMAIL must be a valid email address.');
  if (process.env.ADMIN_PASSWORD.length < 16 || !validPassword(process.env.ADMIN_PASSWORD)) throw new Error('ADMIN_PASSWORD must contain at least 16 characters with a letter and a number.');
  if (!db.prepare('SELECT id FROM users WHERE email=?').get(email)) {
    db.prepare("INSERT INTO users(id,name,email,password_hash,role) VALUES(?,?,?,?, 'admin')")
      .run(id(), process.env.ADMIN_NAME || 'Platform administrator', email, hashPassword(process.env.ADMIN_PASSWORD));
  }
}

