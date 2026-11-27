import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock, MapPin, Search } from 'lucide-react';
import { CBanner } from '../../components/courseUi';

type Course = { id: string; code: string; name: string };
type Exam = { id: string; course_id: string; title: string; starts_at: string; room: string };

async function get(p: string) { const r = await fetch(p, { credentials: 'include' }); const v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(v.error || 'Request failed.'); return v; }
const left = (v: string) => { const d = Math.ceil((new Date(v).getTime() - Date.now()) / 86400000); return d <= 0 ? 'Today' : d === 1 ? 'Tomorrow' : `In ${d} days`; };

export default function Exams() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [items, setItems] = useState<Exam[]>([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([get('/api/courses'), get('/api/exams')])
      .then(([c, e]) => { setCourses(c.items || []); setItems(e.items || []); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load exams.'));
  }, []);

  const shown = useMemo(() => items.filter((e) => {
    const c = courses.find((k) => k.id === e.course_id);
    return (e.title + ' ' + (c?.name || '') + ' ' + (c?.code || '')).toLowerCase().includes(q.toLowerCase());
  }), [items, courses, q]);

  const now = Date.now();
  const upcoming = shown.filter((e) => new Date(e.starts_at).getTime() >= now).sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at));
  const past = shown.filter((e) => new Date(e.starts_at).getTime() < now).sort((a, b) => +new Date(b.starts_at) - +new Date(a.starts_at));

  const card = (e: Exam, isPast: boolean) => {
    const c = courses.find((k) => k.id === e.course_id); const d = new Date(e.starts_at);
    return (
      <div key={e.id} className={`ex-card ${isPast ? 'past' : ''}`}>
        <div className="ex-date"><small>{new Intl.DateTimeFormat(undefined, { month: 'short' }).format(d)}</small><b>{d.getDate()}</b></div>
        <div className="ex-info">
          <h3>{e.title}</h3>
          <p>{c ? `${c.code} - ${c.name}` : ''}</p>
          <div><span><Clock size={14} /> {d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>{e.room && <span><MapPin size={14} /> {e.room}</span>}</div>
        </div>
        {!isPast && <span className="ex-left">{left(e.starts_at)}</span>}
      </div>
    );
  };

  return (
    <div className="cs">
      <CBanner title="Exam Schedule" text={`${upcoming.length} upcoming exam${upcoming.length === 1 ? '' : 's'}`} kicker="Exams" />
      <label className="cs-search"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search exams..." /></label>
      {error && <p className="cs-note">{error}</p>}
      <section className="cs-panel"><h2>Upcoming</h2>{upcoming.length ? <div className="ex-list">{upcoming.map((e) => card(e, false))}</div> : <p className="cs-muted">Nothing is scheduled for your courses.</p>}</section>
      <section className="cs-panel"><h2>Past</h2>{past.length ? <div className="ex-list">{past.map((e) => card(e, true))}</div> : <p className="cs-muted">Past exams appear here.</p>}</section>
      {!items.length && !error && <div className="cs-empty"><CalendarDays size={30} /><h2>No exams yet</h2><p>Exams posted for your courses appear here.</p></div>}
    </div>
  );
}