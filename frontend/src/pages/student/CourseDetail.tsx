import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, ExternalLink, FileText, MapPin } from 'lucide-react';
import { formatDate } from '../../utils/helpers';

type Course = { id: string; code: string; name: string; description: string; department: string; semester: number; credits: number };
type Asg = { id: string; course_id: string; title: string; due_at: string };
type Sub = { assignmentId: string; status: string };
type Mat = { id: string; courseId: string; title: string; fileType: string; fileUrl: string };

async function get(p: string) { const r = await fetch(p, { credentials: 'include' }); const v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(v.error || 'Request failed.'); return v; }

export default function CourseDetail() {
  const { id } = useParams<{ id: string }>();
  const [course, setCourse] = useState<Course | null>(null);
  const [asg, setAsg] = useState<Asg[]>([]);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [mats, setMats] = useState<Mat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([get('/api/courses'), get('/api/assignments'), get('/api/submissions'), get('/api/study-materials')])
      .then(([c, a, s, m]) => {
        setCourse((c.items || []).find((x: Course) => x.id === id) || null);
        setAsg((a.items || []).filter((x: Asg) => x.course_id === id));
        setSubs(s.items || []);
        setMats((m.items || []).filter((x: Mat) => x.courseId === id));
      }).catch(() => setCourse(null)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="cs"><p className="cs-muted">Loading...</p></div>;
  if (!course) return <div className="cs"><p className="cs-note">Course not found, or you are not enrolled.</p><Link to="/student/courses" className="cs-back"><ArrowLeft size={15} /> Back to courses</Link></div>;

  const done = asg.filter((a) => subs.some((s) => s.assignmentId === a.id)).length;
  const pct = asg.length ? Math.round(done / asg.length * 100) : 0;

  return (
    <div className="cs">
      <Link to="/student/courses" className="cs-back"><ArrowLeft size={15} /> Back to courses</Link>
      <section className="cs-banner"><div><span>{course.code}</span><h1>{course.name}</h1><p>{course.description || 'No description yet.'}</p></div></section>
      <div className="cs-stats">
        <div><Clock size={18} /><b>{course.credits}</b><span>Credits</span></div>
        <div><Calendar size={18} /><b>{course.semester}</b><span>Semester</span></div>
        <div><MapPin size={18} /><b>{course.department || '-'}</b><span>Department</span></div>
        <div><FileText size={18} /><b>{pct}%</b><span>{done}/{asg.length} submitted</span></div>
      </div>
      <section className="cs-panel">
        <h2>Assignments ({asg.length})</h2>
        {asg.length ? asg.map((a) => { const d = subs.some((s) => s.assignmentId === a.id); return (
          <Link key={a.id} to={`/student/assignments/${a.id}`} className="cs-row"><FileText size={18} /><div><strong>{a.title}</strong><small>Due {formatDate(a.due_at)}</small></div><span className={d ? 'cs-pill ok' : 'cs-pill'}>{d ? 'Submitted' : 'Pending'}</span></Link>
        ); }) : <p className="cs-muted">No assignments yet.</p>}
      </section>
      <section className="cs-panel">
        <h2>Study materials ({mats.length})</h2>
        {mats.length ? mats.map((m) => (
          <a key={m.id} href={m.fileUrl} target="_blank" rel="noreferrer" className="cs-row"><ExternalLink size={18} /><div><strong>{m.title}</strong><small className="up">{m.fileType}</small></div><span className="cs-pill">Open</span></a>
        )) : <p className="cs-muted">No materials shared yet.</p>}
      </section>
    </div>
  );
}