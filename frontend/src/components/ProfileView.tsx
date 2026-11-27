import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Briefcase, Camera, Code2, Globe, GraduationCap, Link2, Mail, MapPin, Phone, ShieldCheck, User as UserIcon } from 'lucide-react';
import ToastContainer from './common/Toast';
import ChangePasswordForm from './forms/ChangePasswordForm';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

type Role = 'student' | 'professor' | 'admin';
type Course = { id: string; code: string; name: string; credits: number };
type D = Record<string, string>;

const common = ['phone', 'address', 'city', 'country', 'dateOfBirth', 'gender', 'bio', 'website', 'linkedin', 'github', 'skills'];
const studentOnly = ['guardianName', 'guardianPhone'];
const profOnly = ['office', 'officeHours', 'qualification', 'research'];

async function j(path: string, init: RequestInit = {}) {
  const r = await fetch(path, { credentials: 'include', headers: { 'content-type': 'application/json' }, ...init });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(v.error || 'Request failed.');
  return v;
}

export default function ProfileView({ role }: { role: Role }) {
  const { user, acceptUser } = useAuth();
  const { toasts, showToast, removeToast } = useToast();
  const [tab, setTab] = useState<'overview' | 'edit' | 'security' | 'system'>('overview');
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [dbOk, setDbOk] = useState<boolean | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [subs, setSubs] = useState(0);
  const [studentNumber, setStudentNumber] = useState('');
  const [avatar, setAvatar] = useState('');
  const [d, setD] = useState<D>({});
  const [f, setF] = useState({ name: '', program: '', semester: '1', department: '', designation: '' });
  const [busy, setBusy] = useState(false);
  const [upBusy, setUpBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const coverFile = useRef<HTMLInputElement>(null);
  const [coverBusy, setCoverBusy] = useState(false);

  const load = async () => {
    try {
      const [p, det, c, s] = await Promise.all([
        j('/api/profile'), j('/api/profile/details'),
        role === 'admin' ? Promise.resolve({ items: [] }) : j('/api/courses'),
        role === 'student' ? j('/api/submissions') : Promise.resolve({ items: [] }),
      ]);
      setStudentNumber(p.profile?.student_number || '');
      setF({ name: p.user?.name || '', program: p.profile?.program || '', semester: String(p.profile?.semester || 1), department: p.profile?.department || '', designation: p.profile?.designation || '' });
      setAvatar(det.avatarUrl || ''); setD(det.details || {});
      setCourses(c.items || []); setSubs((s.items || []).length);
    } catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to load your profile.'); }
  };
  useEffect(() => { load(); if (role === 'admin') { fetch('/api/dashboard/summary', { credentials: 'include' }).then((r) => r.json()).then((v) => setCounts(v.counts || null)).catch(() => setCounts(null)); fetch('/api/health').then((r) => r.json()).then((v) => setDbOk(!!v.ok)).catch(() => setDbOk(false)); } /* eslint-disable-next-line */ }, []);

  const set = (k: string, v: string) => setD((x) => ({ ...x, [k]: v }));

  const save = async () => {
    setBusy(true);
    try {
      const main = role === 'student' ? { name: f.name, program: f.program, semester: Number(f.semester) } : role === 'professor' ? { name: f.name, department: f.department, designation: f.designation } : { name: f.name };
      const a = await j('/api/profile', { method: 'PATCH', body: JSON.stringify(main) });
      const keys = [...common, ...(role === 'student' ? studentOnly : []), ...(role === 'professor' ? profOnly : [])];
      const details: D = {}; keys.forEach((k) => { details[k] = d[k] || ''; });
      await j('/api/profile/details', { method: 'PATCH', body: JSON.stringify({ details }) });
      acceptUser(a.user); showToast('success', 'Profile saved'); setTab('overview'); await load();
    } catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to save.'); }
    finally { setBusy(false); }
  };

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fl = e.target.files?.[0]; if (!fl) return;
    if (fl.size > 4 * 1024 * 1024) { showToast('error', 'Picture must be 4 MB or smaller.'); e.target.value = ''; return; }
    if (!/\.(png|jpe?g)$/i.test(fl.name)) { showToast('error', 'Choose a JPG or PNG picture.'); return; }
    setUpBusy(true);
    try {
      const r = await fetch('/api/uploads', { method: 'POST', credentials: 'include', headers: { 'x-file-name': encodeURIComponent(fl.name), 'content-type': 'application/octet-stream' }, body: fl });
      const v = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(v.error || 'Upload failed.');
      await j('/api/profile/details', { method: 'PATCH', body: JSON.stringify({ avatarUrl: v.url }) });
      setAvatar(v.url); window.dispatchEvent(new Event('avatar-changed')); showToast('success', 'Picture updated');
    } catch (err) { showToast('error', err instanceof Error ? err.message : 'Upload failed.'); }
    finally { setUpBusy(false); e.target.value = ''; }
  };
  const pickCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fl = e.target.files?.[0]; if (!fl) return;
    if (fl.size > 4 * 1024 * 1024) { showToast('error', 'Cover picture must be 4 MB or smaller.'); e.target.value = ''; return; }
    if (!/\.(png|jpe?g)$/i.test(fl.name)) { showToast('error', 'Choose a JPG or PNG picture.'); return; }
    setCoverBusy(true);
    try {
      const r = await fetch('/api/uploads', { method: 'POST', credentials: 'include', headers: { 'x-file-name': encodeURIComponent(fl.name), 'content-type': 'application/octet-stream' }, body: fl });
      const v = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(v.error || 'Upload failed.');
      await j('/api/profile/details', { method: 'PATCH', body: JSON.stringify({ details: { coverUrl: v.url } }) });
      setD((x) => ({ ...x, coverUrl: v.url })); showToast('success', 'Cover updated');
    } catch (err) { showToast('error', err instanceof Error ? err.message : 'Upload failed.'); }
    finally { setCoverBusy(false); e.target.value = ''; }
  };
  const removeCover = async () => { try { await j('/api/profile/details', { method: 'PATCH', body: JSON.stringify({ details: { coverUrl: '' } }) }); setD((x) => ({ ...x, coverUrl: '' })); showToast('success', 'Cover removed'); } catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to remove.'); } };
  const removePic = async () => { try { await j('/api/profile/details', { method: 'PATCH', body: JSON.stringify({ avatarUrl: '' }) }); setAvatar(''); window.dispatchEvent(new Event('avatar-changed')); showToast('success', 'Picture removed'); } catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to remove.'); } };

  const initials = (user?.name || '?').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const credits = courses.reduce((t, c) => t + Number(c.credits || 0), 0);
  const roleLabel = role === 'student' ? 'Student' : role === 'professor' ? 'Professor' : 'Administrator';
  const headline = role === 'student' ? [f.program, `Semester ${f.semester}`].filter(Boolean).join(' - ') : role === 'professor' ? [f.designation, f.department].filter(Boolean).join(', ') : 'Platform administrator';
  const skills = (d.skills || '').split(',').map((s) => s.trim()).filter(Boolean);

  const checks = useMemo(() => {
    const base: [string, boolean][] = [['Profile picture', !!avatar], ['Bio', !!d.bio], ['Phone', !!d.phone], ['City', !!d.city], ['Skills', !!d.skills]];
    if (role === 'student') base.push(['Program', !!f.program], ['Guardian contact', !!d.guardianName]);
    if (role === 'professor') base.push(['Department', !!f.department], ['Qualification', !!d.qualification], ['Office hours', !!d.officeHours]);
    return base;
  }, [avatar, d, f, role]);
  const pct = Math.round(checks.filter((c) => c[1]).length / checks.length * 100);
  const missing = checks.filter((c) => !c[1]).map((c) => c[0]);

  const Field = ({ k, label, ph, area }: { k: string; label: string; ph?: string; area?: boolean }) => (
    <label className={area ? 'pf-wide' : ''}>{label}{area ? <textarea rows={4} maxLength={600} value={d[k] || ''} onChange={(e) => set(k, e.target.value)} placeholder={ph} /> : <input value={d[k] || ''} onChange={(e) => set(k, e.target.value)} placeholder={ph} />}{area && <small>{(d[k] || '').length}/600</small>}</label>
  );
  const Row = ({ icon, label, v }: { icon: React.ReactNode; label: string; v?: string }) => (
    <div className="pf-info"><span>{icon}</span><div><small>{label}</small><b>{v || 'Not added'}</b></div></div>
  );
  const link = (v?: string) => v ? (/^https?:\/\//.test(v) ? v : 'https://' + v) : '';

  return (
    <div className="pf">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <section className="pf-hero">
        <div className="pf-cover" style={d.coverUrl ? { backgroundImage: `url(${d.coverUrl})` } : undefined}>
          <div className="pf-cover-btns">
            <button type="button" onClick={() => coverFile.current?.click()} disabled={coverBusy}><Camera size={15} /> {coverBusy ? 'Uploading...' : d.coverUrl ? 'Change cover' : 'Add cover'}</button>
            {d.coverUrl && <button type="button" onClick={removeCover}>Remove</button>}
          </div>
          <input ref={coverFile} type="file" accept=".png,.jpg,.jpeg" hidden onChange={pickCover} />
        </div>
        <div className="pf-hero-body">
          <div className="pf-pic">
            {avatar ? <img src={avatar} alt="Profile" /> : <span>{initials}</span>}
            <button type="button" className="pf-cam" onClick={() => file.current?.click()} disabled={upBusy} aria-label="Change picture"><Camera size={16} /></button>
            <input ref={file} type="file" accept=".png,.jpg,.jpeg" hidden onChange={pick} />
          </div>
          <div className="pf-who">
            <h1>{user?.name}</h1>
            <p>{headline || roleLabel}</p>
            <div className="pf-chips"><span className="pf-role">{roleLabel}</span><span><Mail size={13} /> {user?.email}</span>{d.city && <span><MapPin size={13} /> {d.city}{d.country ? `, ${d.country}` : ''}</span>}</div>
          </div>
          <div className="pf-actions">
            <button className="pj-btn" onClick={() => setTab('edit')}>Edit profile</button>
            {avatar && <button className="pj-btn ghost" onClick={removePic}>Remove photo</button>}
          </div>
        </div>
        {upBusy && <small className="pf-up">Uploading picture...</small>}
      </section>

      <div className="pf-tabs">{([['overview', 'Overview'], ['edit', 'Edit profile'], ['security', 'Security'], ...(role === 'admin' ? [['system', 'System']] : [])] as [typeof tab, string][]).map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>

      {tab === 'overview' && (
        <div className="pf-grid">
          <div className="pf-col">
            <section className="cs-panel"><h2>About</h2><p className="pj-text">{d.bio || 'No bio yet. Tell people a little about yourself in Edit profile.'}</p>{skills.length > 0 && <div className="pf-skills">{skills.map((s) => <span key={s}>{s}</span>)}</div>}</section>
            <section className="cs-panel"><h2>Contact and details</h2>
              <div className="pf-infos">
                <Row icon={<Mail size={16} />} label="Email" v={user?.email} />
                <Row icon={<Phone size={16} />} label="Phone" v={d.phone} />
                <Row icon={<MapPin size={16} />} label="Address" v={[d.address, d.city, d.country].filter(Boolean).join(', ')} />
                <Row icon={<UserIcon size={16} />} label="Date of birth and gender" v={[d.dateOfBirth, d.gender].filter(Boolean).join(' - ')} />
                {role === 'student' && <><Row icon={<GraduationCap size={16} />} label="Student ID" v={studentNumber} /><Row icon={<Phone size={16} />} label="Guardian" v={[d.guardianName, d.guardianPhone].filter(Boolean).join(' - ')} /></>}
                {role === 'professor' && <><Row icon={<GraduationCap size={16} />} label="Qualification" v={d.qualification} /><Row icon={<MapPin size={16} />} label="Office" v={[d.office, d.officeHours].filter(Boolean).join(' - ')} /><Row icon={<BookOpen size={16} />} label="Research interests" v={d.research} /></>}
              </div>
              {(d.website || d.linkedin || d.github) && <div className="pf-links">{d.website && <a href={link(d.website)} target="_blank" rel="noreferrer"><Globe size={15} /> Website</a>}{d.linkedin && <a href={link(d.linkedin)} target="_blank" rel="noreferrer"><Link2 size={15} /> LinkedIn</a>}{d.github && <a href={link(d.github)} target="_blank" rel="noreferrer"><Code2 size={15} /> GitHub</a>}</div>}
            </section>
            {role !== 'admin' && <section className="cs-panel"><h2>My courses</h2>{courses.length ? courses.map((c) => <div key={c.id} className="cs-row"><BookOpen size={18} /><div><strong>{c.name}</strong><small>{c.code} - {c.credits} credits</small></div></div>) : <p className="cs-muted">No courses yet.</p>}</section>}
          </div>
          <div className="pf-col">
            <section className="cs-panel"><h2>Profile strength</h2>
              <div className="pf-meter"><i><b style={{ width: `${pct}%` }} /></i><strong>{pct}%</strong></div>
              {missing.length ? <p className="cs-muted">Add: {missing.join(', ')}.</p> : <p className="cs-muted">Your profile is complete. Nice work!</p>}
            </section>
            {role !== 'admin' && <section className="cs-panel"><h2>At a glance</h2><div className="pf-mini"><div><BookOpen size={16} /><b>{courses.length}</b><small>Courses</small></div><div><GraduationCap size={16} /><b>{credits}</b><small>Credits</small></div>{role === 'student' && <div><Briefcase size={16} /><b>{subs}</b><small>Submissions</small></div>}</div></section>}
          </div>
        </div>
      )}

      {tab === 'edit' && (
        <section className="cs-panel">
          <h2>Edit profile</h2>
          <div className="pf-form">
            <h3>Basic</h3>
            <label>Full name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            {role === 'student' && <><label>Program<input value={f.program} onChange={(e) => setF({ ...f, program: e.target.value })} placeholder="BSc Computer Science" /></label><label>Semester<input type="number" min={1} max={20} value={f.semester} onChange={(e) => setF({ ...f, semester: e.target.value })} /></label></>}
            {role === 'professor' && <><label>Department<input value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></label><label>Designation<input value={f.designation} onChange={(e) => setF({ ...f, designation: e.target.value })} placeholder="Lecturer" /></label></>}
            <Field k="bio" label="Bio" ph="A short introduction about you" area />
            <Field k="skills" label="Skills (comma separated)" ph="Python, Public speaking, Design" />
            <h3>Contact</h3>
            <Field k="phone" label="Phone" ph="+977 98XXXXXXXX" />
            <Field k="address" label="Address" />
            <Field k="city" label="City" />
            <Field k="country" label="Country" />
            <label>Date of birth<input type="date" value={d.dateOfBirth || ''} onChange={(e) => set('dateOfBirth', e.target.value)} /></label>
            <label>Gender<select value={d.gender || ''} onChange={(e) => set('gender', e.target.value)}><option value="">Prefer not to say</option><option>Female</option><option>Male</option><option>Other</option></select></label>
            {role === 'student' && <><h3>Guardian</h3><Field k="guardianName" label="Guardian name" /><Field k="guardianPhone" label="Guardian phone" /></>}
            {role === 'professor' && <><h3>Academic</h3><Field k="qualification" label="Qualification" ph="PhD, Computer Science" /><Field k="office" label="Office" ph="Room 204, Block B" /><Field k="officeHours" label="Office hours" ph="Mon and Wed, 2 to 4 pm" /><Field k="research" label="Research interests" ph="Machine learning, education" /></>}
            <h3>Links</h3>
            <Field k="website" label="Website" ph="https://" />
            <Field k="linkedin" label="LinkedIn" ph="https://linkedin.com/in/..." />
            <Field k="github" label="GitHub" ph="https://github.com/..." />
            <div className="pf-wide pf-save"><button className="pj-btn" onClick={save} disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button><button className="pj-btn ghost" onClick={() => { setTab('overview'); load(); }}>Cancel</button></div>
          </div>
        </section>
      )}

      {tab === 'system' && role === 'admin' && (
        <section className="cs-panel"><h2>System overview</h2><p className="pj-text">Database: <b style={{ color: dbOk ? '#166534' : '#b91c1c' }}>{dbOk === null ? 'checking...' : dbOk ? 'connected' : 'not reachable'}</b></p><div className="pf-mini">{Object.entries(counts || {}).map(([k, v]) => <div key={k}><b>{v}</b><small style={{ textTransform: 'capitalize' }}>{k}</small></div>)}</div></section>
      )}

      {tab === 'security' && (
        <>
          <section className="cs-panel"><h2><ShieldCheck size={18} /> Account security</h2><p className="pj-text">Your password is stored securely and never shown. Change it regularly, and use one that you do not use anywhere else.</p></section>
          <ChangePasswordForm onDone={(m) => showToast('success', m)} onError={(m) => showToast('error', m)} />
        </>
      )}
    </div>
  );
}
