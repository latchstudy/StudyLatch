import { useEffect, useState } from 'react';
import { Award, CheckCircle2, TrendingUp } from 'lucide-react';
import { CBanner } from '../../components/courseUi';
import { formatDate } from '../../utils/helpers';

type Sub = { id: string; assignmentId: string; courseId: string; status: string; grade?: number; feedback?: string; submittedAt?: string; title?: string; course?: string };

async function get(p: string) { const r = await fetch(p, { credentials: 'include' }); const v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(v.error || 'Request failed.'); return v; }

export default function Results() {
  const [rows, setRows] = useState<Sub[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([get('/api/submissions'), get('/api/assignments'), get('/api/courses')])
      .then(([s, a, c]) => setRows((s.items || []).filter((x: Sub) => x.status === 'graded').map((x: Sub) => ({
        ...x,
        title: (a.items || []).find((k: { id: string }) => k.id === x.assignmentId)?.title || '',
        course: (c.items || []).find((k: { id: string }) => k.id === x.courseId)?.name || '',
      }))))
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load results.'));
  }, []);

  const g = rows.filter((r) => r.grade != null).map((r) => Number(r.grade));
  const avg = g.length ? g.reduce((a, b) => a + b, 0) / g.length : null;
  const best = g.length ? Math.max(...g) : null;

  return (
    <div className="cs">
      <CBanner title="My Results" text="Grades and feedback from your graded work" kicker="Performance" />
      <div className="cs-stats">
        <div><CheckCircle2 size={18} /><b>{rows.length}</b><span>Graded assignments</span></div>
        <div><TrendingUp size={18} /><b>{avg == null ? '-' : avg.toFixed(1)}</b><span>Average grade</span></div>
        <div><Award size={18} /><b>{best ?? '-'}</b><span>Best grade</span></div>
      </div>
      {error && <p className="cs-note">{error}</p>}
      <section className="cs-panel">
        <h2>Graded work</h2>
        {rows.length ? rows.map((r) => (
          <div key={r.id} className="cs-row"><Award size={18} /><div><strong>{r.title}</strong><small>{r.course}{r.submittedAt ? ` - ${formatDate(r.submittedAt)}` : ''}</small>{r.feedback && <small className="rs-fb">Feedback: {r.feedback}</small>}</div><span className="cs-pill ok">{r.grade}</span></div>
        )) : <p className="cs-muted">No graded work yet. Grades appear after your professor reviews your submissions.</p>}
      </section>
    </div>
  );
}