import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, FileText, Film, Link2, Presentation, Search, StickyNote } from 'lucide-react';
import { CBanner } from '../../components/courseUi';

type Course = { id: string; code: string; name: string };
type Mat = { id: string; courseId: string; title: string; description: string; fileType: string; fileUrl: string };

async function get(p: string) { const r = await fetch(p, { credentials: 'include' }); const v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(v.error || 'Request failed.'); return v; }
const icon = (t: string) => t === 'video' ? Film : t === 'ppt' ? Presentation : t === 'link' ? Link2 : t === 'notes' ? StickyNote : FileText;

export default function StudyMaterials() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [items, setItems] = useState<Mat[]>([]);
  const [q, setQ] = useState('');
  const [course, setCourse] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([get('/api/courses'), get('/api/study-materials')])
      .then(([c, m]) => { setCourses(c.items || []); setItems(m.items || []); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load materials.'));
  }, []);

  const shown = useMemo(() => items.filter((m) => (m.title + ' ' + (m.description || '')).toLowerCase().includes(q.toLowerCase()) && (!course || m.courseId === course)), [items, q, course]);

  return (
    <div className="cs">
      <CBanner title="Study Materials" text={`${items.length} resource${items.length === 1 ? '' : 's'} shared by your professors`} kicker="Resources" />
      <div className="sm-bar">
        <label className="cs-search"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search materials..." /></label>
        <select className="sm-select" value={course} onChange={(e) => setCourse(e.target.value)}><option value="">All courses</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      </div>
      {error && <p className="cs-note">{error}</p>}
      {shown.length ? (
        <div className="cs-grid">
          {shown.map((m) => { const I = icon(m.fileType); return (
            <a key={m.id} href={m.fileUrl} target="_blank" rel="noreferrer" className="cs-card">
              <div className="sm-top"><span><I size={22} /></span><em>{m.fileType}</em><ExternalLink size={16} /></div>
              <div className="cs-body"><h3>{m.title}</h3><p>{courses.find((c) => c.id === m.courseId)?.name || ''}</p>{m.description && <small>{m.description}</small>}</div>
              <div className="cs-foot">Open resource <ExternalLink size={14} /></div>
            </a>
          ); })}
        </div>
      ) : !error ? <div className="cs-empty"><FileText size={30} /><h2>No materials yet</h2><p>Materials from your professors appear here.</p></div> : null}
    </div>
  );
}