import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, BookOpen, CalendarDays, ClipboardList, Trophy } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

type Course = { id: string; code: string; name: string };
type Assignment = { id: string; title: string; due_at: string; course_id: string };
type Sub = { assignmentId: string; courseId: string; status: string; grade?: number; submittedAt?: string };
type Exam = { id: string; title: string; starts_at: string; room?: string; courseName?: string };
type Notice = { id: string; title: string; content: string; published_at: string };
type Dash = { courses: Course[]; exams: Exam[]; notices: Notice[]; counts: { pendingAssignments: number; upcomingExams: number } };

async function get(path: string) {
  const r = await fetch(path, { credentials: 'include' });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(v.error || 'Unable to load your dashboard.');
  return v;
}
const mon = (v: string) => new Intl.DateTimeFormat(undefined, { month: 'short' }).format(new Date(v));
const shortDate = (v: string) => new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(v));

export default function StudentDashboard() {
  const { user } = useAuth();
  const [dash, setDash] = useState<Dash | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([get('/api/student/dashboard'), get('/api/assignments'), get('/api/submissions')])
      .then(([d, a, s]) => { setDash(d); setAssignments(a.items || []); setSubs(s.items || []); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load your dashboard.'));
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const courseName = (id: string) => dash?.courses.find((c) => c.id === id)?.name || '';

  const graded = useMemo(() => subs.filter((s) => s.status === 'graded' && s.grade != null).sort((a, b) => new Date(a.submittedAt || 0).getTime() - new Date(b.submittedAt || 0).getTime()), [subs]);
  const avg = graded.length ? graded.reduce((t, g) => t + Number(g.grade), 0) / graded.length : null;

  const courseStats = useMemo(() => (dash?.courses || []).map((c) => {
    const ids = assignments.filter((a) => a.course_id === c.id).map((a) => a.id);
    const done = subs.filter((s) => ids.includes(s.assignmentId)).length;
    return { ...c, total: ids.length, done, pct: ids.length ? Math.round((done / ids.length) * 100) : 0 };
  }), [dash, assignments, subs]);

  const acts = useMemo(() => {
    const submitted = new Set(subs.map((s) => s.assignmentId));
    const now = Date.now();
    const list = [
      ...assignments.filter((a) => !submitted.has(a.id) && new Date(a.due_at).getTime() >= now).map((a) => ({ key: 'a' + a.id, date: a.due_at, title: a.title, sub: courseName(a.course_id), tag: 'Due', to: '/student/assignments/' + a.id })),
      ...(dash?.exams || []).map((e) => ({ key: 'e' + e.id, date: e.starts_at, title: e.title, sub: e.courseName || e.room || 'Exam', tag: 'Exam', to: '/student/exams' })),
    ];
    return list.sort((x, y) => new Date(x.date).getTime() - new Date(y.date).getTime()).slice(0, 5);
  }, [assignments, subs, dash]);

  const chart = useMemo(() => {
    if (graded.length < 2) return null;
    const W = 520, H = 150, pad = 14;
    const max = Math.max(...graded.map((g) => Number(g.grade)), 1);
    const pts = graded.map((g, i) => ({ x: pad + i * ((W - 2 * pad) / (graded.length - 1)), y: H - pad - (Number(g.grade) / max) * (H - 2 * pad) }));
    const line = pts.map((p) => `${p.x},${p.y}`).join(' ');
    const area = `M${pts[0].x},${H - pad} ` + pts.map((p) => `L${p.x},${p.y}`).join(' ') + ` L${pts[pts.length - 1].x},${H - pad} Z`;
    return { W, H, pts, line, area };
  }, [graded]);

  const first = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="sd">
      {error && <div className="dashboard-error" role="alert">{error}</div>}

      <section className="sd-banner">
        <img src="/campus-building.jpg" alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        <div className="sd-banner-copy">
          <h1><small>{greeting},</small>{first}!</h1>
          <p>Let&apos;s make this semester productive and successful.</p>
          <Link to="/student/courses" className="sd-btn">Explore Courses <ArrowRight size={17} /></Link>
        </div>
      </section>

      <section className="sd-stats">
        <div className="sd-stat"><span className="sd-stat-ico sd-ico-n"><BookOpen size={24} /></span><div><strong>{dash ? dash.courses.length : '-'}</strong><span>Enrolled courses</span></div></div>
        <div className="sd-stat"><span className="sd-stat-ico sd-ico-o"><ClipboardList size={24} /></span><div><strong>{dash ? dash.counts.pendingAssignments : '-'}</strong><span>Pending assignments</span></div></div>
        <div className="sd-stat"><span className="sd-stat-ico sd-ico-n"><CalendarDays size={24} /></span><div><strong>{dash ? dash.counts.upcomingExams : '-'}</strong><span>Upcoming exams</span></div></div>
        <div className="sd-stat"><span className="sd-stat-ico sd-ico-o"><Award size={24} /></span><div><strong>{avg == null ? '-' : avg.toFixed(1)}</strong><span>Average grade</span></div></div>
      </section>

      <section className="sd-row2">
        <article className="sd-panel">
          <div className="sd-head"><h2>My Courses</h2><Link to="/student/courses">View all courses <ArrowRight size={14} /></Link></div>
          {courseStats.length ? (
            <div className="sd-courses">
              {courseStats.slice(0, 3).map((c, i) => (
                <Link key={c.id} to={`/student/courses/${c.id}`} className="sd-course">
                  <div className={`sd-course-top t${i % 4}`}>{c.code}</div>
                  <div className="sd-course-body">
                    <strong>{c.name}</strong>
                    <div className="sd-bar"><i><b style={{ width: `${c.pct}%` }} /></i>{c.pct}%</div>
                    <div className="sd-bar-note">{c.done} of {c.total} assignments submitted</div>
                  </div>
                </Link>
              ))}
            </div>
          ) : <div className="sd-empty">You are not enrolled in any course yet. Your administrator will enrol you.</div>}
        </article>

        <article className="sd-panel">
          <div className="sd-head"><h2>Upcoming Activities</h2><Link to="/student/assignments">View all <ArrowRight size={14} /></Link></div>
          {acts.length ? acts.map((a) => (
            <Link key={a.key} to={a.to} className="sd-act">
              <div className="sd-date"><small>{mon(a.date)}</small><b>{new Date(a.date).getDate()}</b></div>
              <div><strong>{a.title}</strong><small>{a.sub}</small></div>
              <span className={`sd-tag ${a.tag === 'Exam' ? 'exam' : ''}`}>{a.tag}</span>
            </Link>
          )) : <div className="sd-empty">Nothing coming up. Enjoy the calm.</div>}
        </article>
      </section>

      <section className="sd-row3">
        <article className="sd-panel">
          <div className="sd-head"><h2>Academic Performance</h2></div>
          <div className="sd-gpa">
            <div><small>Average grade</small><strong>{avg == null ? '-' : avg.toFixed(1)}</strong></div>
            <div className="sd-chart">
              {chart ? (
                <svg viewBox={`0 0 ${chart.W} ${chart.H}`} role="img" aria-label="Grades over time">
                  <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fbbf24" stopOpacity=".45" /><stop offset="1" stopColor="#fbbf24" stopOpacity=".02" /></linearGradient></defs>
                  <path d={chart.area} fill="url(#g1)" />
                  <polyline points={chart.line} fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinejoin="round" />
                  {chart.pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="5" fill="#fff" stroke="#f59e0b" strokeWidth="3" />)}
                </svg>
              ) : <div className="sd-empty">Your grade chart appears after two graded assignments.</div>}
            </div>
          </div>
        </article>

        <article className="sd-panel">
          <div className="sd-head"><h2>Notices</h2><Link to="/student/notices">View all <ArrowRight size={14} /></Link></div>
          {dash?.notices.length ? dash.notices.slice(0, 3).map((n) => (
            <div key={n.id} className="sd-notice"><span className="sd-dot" /><div><strong>{n.title}</strong><small>{n.content.length > 60 ? n.content.slice(0, 60) + '...' : n.content}</small></div><time>{shortDate(n.published_at)}</time></div>
          )) : <div className="sd-empty">You are all caught up.</div>}
        </article>

        <aside className="sd-focus">
          <Trophy size={34} color="#fbbf24" />
          <h2>Stay Focused!</h2>
          <p>Check your upcoming work at the start of each week.</p>
          <Link to="/student/assignments" className="sd-btn">View assignments <ArrowRight size={16} /></Link>
        </aside>
      </section>
    </div>
  );
}