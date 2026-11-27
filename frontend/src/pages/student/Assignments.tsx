import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, FileText, Search } from 'lucide-react';
import { CBanner } from '../../components/courseUi';
import { formatDate } from '../../utils/helpers';

type Course = { id: string; code: string; name: string };
type Asg = { id: string; course_id: string; title: string; description: string; due_at: string };
type Sub = { id: string; assignmentId: string; status: string; grade?: number };

async function get(p: string) { const r = await fetch(p, { credentials: 'include' }); const v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(v.error || 'Request failed.'); return v; }
const left = (v: string) => { const d = Math.ceil((new Date(v).getTime() - Date.now()) / 86400000); return d < 0 ? 'Past due' : d === 0 ? 'Due today' : d === 1 ? '1 day left' : `${d} days left`; };

export default function Assignments() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [items, setItems] = useState<Asg[]>([]);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('all');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([get('/api/courses'), get('/api/assignments'), get('/api/submissions')])
      .then(([c, a, s]) => { setCourses(c.items || []); setItems(a.items || []); setSubs(s.items || []); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load assignments.'));
  }, []);

  const statusOf = (a: Asg) => {
    const s = subs.find((x) => x.assignmentId === a.id);
    if (s) return s.status === 'graded' ? 'graded' : 'submitted';
    return new Date(a.due_at).getTime() < Date.now() ? 'overdue' : 'pending';
  };
  const shown = useMemo(() => items.filter((a) => {
    const c = courses.find((k) => k.id === a.course_id);
    return (a.title + ' ' + (c?.name || '')).toLowerCase().includes(q.toLowerCase()) && (tab === 'all' || statusOf(a) === tab);
  }).sort((x, y) => new Date(x.due_at).getTime() - new Date(y.due_at).getTime()), [items, courses, subs, q, tab]);
  const tabs: [string, string][] = [['all', 'All'], ['pending', 'Pending'], ['overdue', 'Overdue'], ['submitted', 'Submitted'], ['graded', 'Graded']];

  return (
    <div className="cs">
      <CBanner title="Assignments" text={`${items.length} total, ${items.filter((a) => statusOf(a) === 'pending').length} pending`} kicker="Coursework" />
      <label className="cs-search"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search assignments..." /></label>
      <div className="pj-tabs">{tabs.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {error && <p className="cs-note">{error}</p>}
      {shown.length ? (
        <div className="cs-grid">
          {shown.map((a) => { const st = statusOf(a); const c = courses.find((k) => k.id === a.course_id); const sub = subs.find((s) => s.assignmentId === a.id); return (
            <Link key={a.id} to={`/student/assignments/${a.id}`} className="cs-card">
              <div className="as-top"><span className={`as-badge as-${st}`}>{st}</span><small>{st === 'pending' ? left(a.due_at) : ''}</small></div>
              <div className="cs-body">
                <h3>{a.title}</h3>
                <p>{c ? `${c.code} - ${c.name}` : ''}</p>
                <small className="as-due"><Calendar size={14} /> Due {formatDate(a.due_at)}</small>
                {sub?.grade != null && <small className="as-grade">Grade: {sub.grade}</small>}
              </div>
              <div className="cs-foot"><FileText size={15} /> {st === 'pending' || st === 'overdue' ? 'Open and submit' : 'View submission'}</div>
            </Link>
          ); })}
        </div>
      ) : !error ? <div className="cs-empty"><FileText size={30} /><h2>No assignments here</h2><p>New assignments from your professors appear here.</p></div> : null}
    </div>
  );
}