import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, ExternalLink, FileText, Users } from 'lucide-react';
import { formatDate } from '../../utils/helpers';

type Course = { id: string; code: string; name: string; description: string; department: string; semester: number; credits: number };
type Asg = { id: string; course_id: string; title: string; due_at: string };
type Stu = { id: string; name: string; email: string; studentNumber?: string };
type Mat = { id: string; courseId: string; title: string; fileType: string; fileUrl: string };

async function get(p: string) { const r = await fetch(p, { credentials: 'include' }); const v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(v.error || 'Request failed.'); return v; }

export default function CourseDetail() {
  const { id } = useParams<{ id: string }>();
  const [course, setCourse] = useState<Course | null>(null);
  const [asg, setAsg] = useState<Asg[]>([]);
  const [stu, setStu] = useState<Stu[]>([]);
  const [mats, setMats] = useState<Mat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([get('/api/courses'), get('/api/assignments'), get(`/api/courses/${id}/students`), get('/api/study-materials')])
      .then(([c, a, s, m]) => {
        setCourse((c.items || []).find((x: Course) => x.id === id) || null);
        setAsg((a.items || []).filter((x: Asg) => x.course_id === id));
        setStu(s.students || []);
        setMats((m.items || []).filter((x: Mat) => x.courseId === id));
      }).catch((reason) => setError(reason instanceof Error ? reason.message : 'Unable to load course details.')).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="cs"><p className="cs-muted">Loading...</p></div>;
  if (!course) return <div className="cs"><p className="cs-note">{error || 'Course not found, or not assigned to you.'}</p><Link to="/professor/courses" className="cs-back"><ArrowLeft size={15} /> Back to courses</Link></div>;

  return (
    <div className="cs">
      <Link to="/professor/courses" className="cs-back"><ArrowLeft size={15} /> Back to courses</Link>
      <section className="cs-banner"><div><span>{course.code}</span><h1>{course.name}</h1><p>{course.description || 'No description yet.'}</p></div></section>
      <div className="cs-stats">
        <div><Clock size={18} /><b>{course.credits}</b><span>Credits</span></div>
        <div><Calendar size={18} /><b>{course.semester}</b><span>Semester</span></div>
        <div><Users size={18} /><b>{stu.length}</b><span>Students</span></div>
        <div><FileText size={18} /><b>{asg.length}</b><span>Assignments</span></div>
      </div>
      <section className="cs-panel">
        <h2>Enrolled students ({stu.length})</h2>
        {stu.length ? <div className="cs-people">{stu.map((s) => <div key={s.id}><span>{s.name.charAt(0).toUpperCase()}</span><div><strong>{s.name}</strong><small>{s.studentNumber || s.email}</small></div></div>)}</div> : <p className="cs-muted">No students enrolled yet. The admin enrolls students.</p>}
      </section>
      <section className="cs-panel">
        <h2>Assignments ({asg.length})</h2>
        {asg.length ? asg.map((a) => <Link key={a.id} to="/professor/assignments" className="cs-row"><FileText size={18} /><div><strong>{a.title}</strong><small>Due {formatDate(a.due_at)}</small></div></Link>) : <p className="cs-muted">No assignments yet.</p>}
      </section>
      <section className="cs-panel">
        <h2>Study materials ({mats.length})</h2>
        {mats.length ? mats.map((m) => <a key={m.id} href={m.fileUrl} target="_blank" rel="noreferrer" className="cs-row"><ExternalLink size={18} /><div><strong>{m.title}</strong><small className="up">{m.fileType}</small></div></a>) : <p className="cs-muted">No materials yet. Add them under Study Materials.</p>}
      </section>
    </div>
  );
}
