import { db } from './database.mjs';
import { hashPassword, id, validEmail, validPassword } from './security.mjs';

const [role, name, rawEmail, password] = process.argv.slice(2);
const email = (rawEmail || '').trim().toLowerCase();
if (!['professor', 'admin', 'student'].includes(role) || !name || !validEmail(email) || !validPassword(password || '')) {
  console.error('Usage: node backend/create-user.mjs <professor|admin|student> "<Name>" <email> <password>');
  console.error('Password: 10+ characters with a letter and a number.');
  process.exit(1);
}
if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) { console.error('That email already exists.'); process.exit(1); }
const uid = id();
db.prepare('INSERT INTO users(id,name,email,password_hash,role) VALUES(?,?,?,?,?)').run(uid, name, email, hashPassword(password), role);
if (role === 'professor') db.prepare('INSERT INTO professor_profiles(user_id) VALUES(?)').run(uid);
if (role === 'student') db.prepare('INSERT INTO student_profiles(user_id,student_number) VALUES(?,?)').run(uid, 'STU-' + uid.slice(0, 10).toUpperCase());
console.log('Created ' + role + ': ' + email);