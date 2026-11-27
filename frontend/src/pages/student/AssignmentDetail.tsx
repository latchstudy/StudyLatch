import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Calendar, CheckCircle2 } from 'lucide-react';
import ToastContainer from '../../components/common/Toast';
import UploadButton from '../../components/forms/UploadButton';
import { formatDate, formatDateTime } from '../../utils/helpers';
import { useToast } from '../../hooks/useToast';

type Asg = { id: string; course_id: string; title: string; description: string; due_at: string };
type Course = { id: string; code: string; name: string };
type Sub = { id: string; assignmentId: string; fileUrl?: string; notes?: string; status: string; submittedAt?: string; grade?: number; maxMarks?: number; feedback?: string };

async function api(path: string, options: RequestInit = {}) {
  const r = await fetch(path, { credentials: 'include', headers: { 'content-type': 'application/json' }, ...options });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(v.error || 'Request failed.');
  return v;
}

export default function AssignmentDetail() {
  const { id } = useParams<{ id: string }>();
  const { toasts, showToast, removeToast } = useToast();
  const [a, setA] = useState<Asg | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [sub, setSub] = useState<Sub | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [link, setLink] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [x, c, s] = await Promise.all([api('/api/assignments'), api('/api/courses'), api('/api/submissions')]);
      const found: Asg | undefined = (x.items || []).find((i: Asg) => i.id === id);
      setA(found || null);
      setCourse((c.items || []).find((i: Course) => i.id === found?.course_id) || null);
      setSub((s.items || []).find((i: Sub) => i.assignmentId === id) || null);
    } catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to load assignment.'); }
    finally { setLoading(false); }
  }, [id, showToast]);
  useEffect(() => { load(); }, [load]);

  const submit = async () => {
    try { const u = new URL(link.trim()); if (!['http:', 'https:'].includes(u.protocol)) throw new Error(); }
    catch { showToast('error', 'Add a file or a valid link starting with https://'); return; }
    setBusy(true);
    try {
      const body = JSON.stringify({ assignmentId: id, fileUrl: link.trim(), fileName: link.trim(), notes });
      if (sub) await api(`/api/submissions/${sub.id}`, { method: 'PATCH', body }); else await api('/api/submissions', { method: 'POST', body });
      showToast('success', 'Assignment submitted'); setEditing(false); setLink(''); setNotes(''); await load();
    } catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to submit.'); }
    finally { setBusy(false); }
  };

  if (loading) return <div className="cs"><p className="cs-muted">Loading...</p></div>;
  if (!a) return <div className="cs"><p className="cs-note">Assignment not found.</p><Link to="/student/assignments" className="cs-back"><ArrowLeft size={15} /> Back</Link></div>;

  const overdue = new Date(a.due_at).getTime() < Date.now();
  const showForm = !sub || editing;

  return (
    <div className="cs">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <Link to="/student/assignments" className="cs-back"><ArrowLeft size={15} /> Back to assignments</Link>
      <section className="cs-banner"><div><span>{course ? `${course.code} - ${course.name}` : 'Assignment'}</span><h1>{a.title}</h1><p>Due {formatDate(a.due_at)}{overdue ? ' (past due)' : ''}</p></div></section>
      <div className="pj-detail">
        <article className="pj-panel">
          <div className="pj-meta"><span><BookOpen size={16} /> {course?.name || ''}</span><span><Calendar size={16} /> {formatDateTime(a.due_at)}</span></div>
          <h2>Instructions</h2>
          <p className="pj-text">{a.description || 'No instructions were added.'}</p>
        </article>
        <aside className="pj-panel">
          <h2>Your submission</h2>
          {sub && (
            <div className="as-box">
              <p><CheckCircle2 size={16} /> <b className="cap">{sub.status}</b></p>
              {sub.submittedAt && <p>Submitted {formatDateTime(sub.submittedAt)}</p>}
              {sub.fileUrl && <p><a className="pj-link" href={sub.fileUrl} target="_blank" rel="noreferrer">Open submitted work</a></p>}
              {sub.notes && <p>Notes: {sub.notes}</p>}
              {sub.grade != null && <p className="as-big">Grade: {sub.grade}{sub.maxMarks ? `/${sub.maxMarks}` : ''}</p>}
              {sub.feedback && <p>Feedback: {sub.feedback}</p>}
            </div>
          )}
          {showForm ? (
            <div className="pj-form">
              <label>Work link<input type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://drive.google.com/..." /></label>
              <UploadButton onUploaded={(url) => { setLink(url); showToast('success', 'File uploaded'); }} onError={(m) => showToast('error', m)} />
              <label>Notes (optional)<textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes for the professor" /></label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="pj-btn" onClick={submit} disabled={busy || !link.trim()}>{busy ? 'Submitting...' : sub ? 'Resubmit' : 'Submit assignment'}</button>
                {editing && <button className="pj-btn ghost" onClick={() => setEditing(false)}>Cancel</button>}
              </div>
            </div>
          ) : sub && sub.status !== 'graded' ? <button className="pj-btn ghost" onClick={() => { setLink(sub.fileUrl || ''); setNotes(sub.notes || ''); setEditing(true); }}>Edit submission</button> : null}
        </aside>
      </div>
    </div>
  );
}