import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import { CBanner, tone } from '../../components/courseUi';

type Course = { id: string; code: string; name: string; description: string; department: string; semester: number; credits: number };
type Asg = { id: string; course_id: string };

async function get(p: string) { const r = await fetch(p, { credentials: 'include' }); const v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(v.error || 'Request failed.'); return v; }

export default function Courses() {
  const [items, setItems] = useState<Course[]>([]);
  const [asg, setAsg] = useState<Asg[]>([]);
  const [q, setQ] = useState(new URLSearchParams(window.location.search).get('q') || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([get('/api/courses'), get('/api/assignments')])
      .then(([c, a]) => { setItems(c.items || []); setAsg(a.items || []); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load courses.'))
      .finally(() => setLoading(false));
  }, []);

  const shown = useMemo(() => items.filter((c) => (c.name + ' ' + c.code + ' ' + c.department).toLowerCase().includes(q.toLowerCase())), [items, q]);

  return (
    <div className="cs">
      <CBanner title="My Courses" text={`${items.length} course${items.length === 1 ? '' : 's'} assigned to you`} kicker="Teaching" />
      <label className="cs-search"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search courses..." /></label>
      {error && <p className="cs-note">{error}</p>}
      {shown.length ? (
        <div className="cs-grid">
          {shown.map((c, i) => (
            <Link key={c.id} to={`/professor/courses/${c.id}`} className="cs-card">
              <div className={`cs-top ${tone(i)}`}><span>{c.code}</span><BookOpen size={22} /></div>
              <div className="cs-body"><h3>{c.name}</h3><p>{c.department || 'No department'} - Semester {c.semester} - {c.credits} credits</p><small>{asg.filter((a) => a.course_id === c.id).length} assignments</small></div>
              <div className="cs-foot">Manage course <ArrowRight size={15} /></div>
            </Link>
          ))}
        </div>
      ) : !loading && !error ? <div className="cs-empty"><BookOpen size={30} /><h2>No courses assigned yet</h2><p>Ask the administrator to assign courses to your account.</p></div> : null}
    </div>
  );
}