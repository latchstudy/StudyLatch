import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import { CBanner, tone } from '../../components/courseUi';

type Course = { id: string; code: string; name: string; description: string; department: string; semester: number; credits: number };
type Asg = { id: string; course_id: string };
type Sub = { assignmentId: string };

async function get(p: string) { const r = await fetch(p, { credentials: 'include' }); const v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(v.error || 'Request failed.'); return v; }

export default function Courses() {
  const [items, setItems] = useState<Course[]>([]);
  const [asg, setAsg] = useState<Asg[]>([]);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [q, setQ] = useState(new URLSearchParams(window.location.search).get('q') || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([get('/api/courses'), get('/api/assignments'), get('/api/submissions')])
      .then(([c, a, s]) => { setItems(c.items || []); setAsg(a.items || []); setSubs(s.items || []); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load courses.'))
      .finally(() => setLoading(false));
  }, []);

  const shown = useMemo(() => items.filter((c) => (c.name + ' ' + c.code + ' ' + c.department).toLowerCase().includes(q.toLowerCase())), [items, q]);
  const stat = (id: string) => { const ids = asg.filter((a) => a.course_id === id).map((a) => a.id); const done = subs.filter((s) => ids.includes(s.assignmentId)).length; return { total: ids.length, done, pct: ids.length ? Math.round(done / ids.length * 100) : 0 }; };

  return (
    <div className="cs">
      <CBanner title="My Courses" text={`${items.length} enrolled course${items.length === 1 ? '' : 's'} this semester`} />
      <label className="cs-search"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search courses..." /></label>
      {error && <p className="cs-note">{error}</p>}
      {shown.length ? (
        <div className="cs-grid">
          {shown.map((c, i) => { const s = stat(c.id); return (
            <Link key={c.id} to={`/student/courses/${c.id}`} className="cs-card">
              <div className={`cs-top ${tone(i)}`}><span>{c.code}</span><BookOpen size={22} /></div>
              <div className="cs-body">
                <h3>{c.name}</h3>
                <p>{c.department || 'No department'} - Semester {c.semester} - {c.credits} credits</p>
                <div className="cs-bar"><i><b style={{ width: `${s.pct}%` }} /></i>{s.pct}%</div>
                <small>{s.done} of {s.total} assignments submitted</small>
              </div>
              <div className="cs-foot">Open course <ArrowRight size={15} /></div>
            </Link>
          ); })}
        </div>
      ) : !loading && !error ? <div className="cs-empty"><BookOpen size={30} /><h2>No courses found</h2><p>When the administrator enrolls you, your courses appear here.</p></div> : null}
    </div>
  );
}