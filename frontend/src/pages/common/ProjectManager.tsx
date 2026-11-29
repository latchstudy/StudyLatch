import { useEffect, useState } from 'react';
import { Banner, fmtDate } from '../../components/projectUi';
import { FolderKanban } from 'lucide-react';

type Submission = { id: string; teamName: string; submittedBy: string; submissionUrl: string; notes: string; status: string; score: number | null; feedback: string; submittedAt: string };
type Project = { id: string; title: string; description: string; requirements: string; due_at: string; max_team_size: number; status: string; participantCount: number; submissions: Submission[] };
const blank = { title: '', description: '', requirements: '', dueAt: '', maxTeamSize: 1 };

async function readResponse(response: Response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(response.status === 404
      ? 'The project API route is missing from this deployment. Redeploy the latest site and API changes.'
      : 'The server returned an unexpected response. Please try again or contact support.');
  }
  return response.json();
}

export default function ProjectManager({ role }: { role: 'professor' | 'admin' }) {
  const [items, setItems] = useState<Project[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [review, setReview] = useState<Record<string, { score: string; feedback: string }>>({});

  async function load() {
    const r = await fetch('/api/projects', { credentials: 'include' });
    const x = await readResponse(r);
    if (!r.ok) throw new Error(x.error || 'Unable to load project briefs.');
    setItems(x.items);
  }

  useEffect(() => {
    load().catch((e) => setError(e instanceof Error ? e.message : 'Unable to load project briefs.'));
  }, []);

  function openEdit(p: Project) {
    setEditingId(p.id);
    setForm({
      title: p.title,
      description: p.description,
      requirements: p.requirements || '',
      dueAt: String(p.due_at || '').slice(0, 16),
      maxTeamSize: p.max_team_size,
    });
    setError('');
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(blank);
    setError('');
  }

  async function saveProject(ev: React.FormEvent) {
    ev.preventDefault();
    setError('');
    setMessage('');

    try {
      const isEditing = editingId !== null;
      const r = await fetch(isEditing ? `/api/projects/${editingId}` : '/api/projects', {
        method: isEditing ? 'PATCH' : 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form),
      });
      const x = await readResponse(r);
      if (!r.ok) throw new Error(x.error || (isEditing ? 'Unable to update project.' : 'Unable to publish project.'));

      setForm(blank);
      setEditingId(null);
      setMessage(isEditing ? 'Project brief updated successfully.' : 'Project brief published for students.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save project.');
    }
  }

  async function setStatus(p: Project, status: string) {
    try {
      const r = await fetch(`/api/projects/${p.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const x = await readResponse(r);
      if (!r.ok) throw new Error(x.error || 'Unable to update project.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to update project.');
    }
  }

  async function saveReview(pid: string, sid: string) {
    const it = review[sid];
    try {
      const r = await fetch(`/api/projects/${pid}/reviews/${sid}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ score: Number(it?.score), feedback: it?.feedback || '' }),
      });
      const x = await readResponse(r);
      if (!r.ok) throw new Error(x.error || 'Unable to save feedback.');
      setMessage('Review saved and shared with the student.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save feedback.');
    }
  }

  return (
    <div className="pj">
      <Banner title={role === 'admin' ? 'Project oversight' : 'Publish and review projects'} text="Post project briefs, follow participation and review submitted work.">
        <span className="pj-banner-ico"><FolderKanban size={34} /></span>
      </Banner>

      {error && <p className="pj-note bad">{error}</p>}
      {message && <p className="pj-note ok">{message}</p>}

      <section className="pj-manage">
        <form className="pj-panel pj-create" onSubmit={saveProject}>
          <h2>{editingId ? 'Edit project brief' : 'Publish a project'}</h2>
          <p className="pj-muted">
            {editingId ? 'Update the project details below and save your changes.' : 'Give students a clear goal, requirements and enough time.'}
          </p>

          <label>
            Project title
            <input required minLength={3} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Campus sustainability study" />
          </label>

          <label>
            Overview
            <textarea required minLength={10} rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What should students explore or create?" />
          </label>

          <label>
            Requirements
            <textarea rows={3} value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} placeholder="Deliverables, format, review criteria" />
          </label>

          <div className="pj-row">
            <label>
              Deadline
              <input type="datetime-local" required value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} />
            </label>
            <label>
              Team size
              <input type="number" min={1} max={10} value={form.maxTeamSize} onChange={(e) => setForm({ ...form, maxTeamSize: Number(e.target.value) })} />
            </label>
          </div>

          <div className="pj-row">
            <button className="pj-btn" type="submit">{editingId ? 'Save changes' : 'Publish project brief'}</button>
            {editingId && <button className="pj-btn" type="button" onClick={cancelEdit}>Cancel</button>}
          </div>
        </form>

        <div className="pj-list">
          <div className="pj-list-head">
            <h2>Briefs and submissions</h2>
            <span>{items.length} projects</span>
          </div>

          {items.length === 0 ? (
            <div className="pj-empty">
              <FolderKanban size={30} />
              <h2>No project briefs yet</h2>
              <p>Published briefs and student work appear here.</p>
            </div>
          ) : items.map((p) => (
            <article className="pj-panel" key={p.id}>
              <div className="pj-item-top">
                <div>
                  <h3>{p.title}</h3>
                  <small>{p.participantCount} joined, due {fmtDate(p.due_at)}</small>
                </div>
                <div className="pj-row">
                  <select aria-label={`Status for ${p.title}`} value={p.status} onChange={(e) => void setStatus(p, e.target.value)}>
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                    <option value="completed">Completed</option>
                  </select>
                  <button className="pj-btn" type="button" onClick={() => openEdit(p)}>Edit</button>
                </div>
              </div>

              <p className="pj-text">{p.description}</p>

              {p.submissions?.length ? p.submissions.map((s) => (
                <div className="pj-subbox" key={s.id}>
                  <div className="pj-item-top">
                    <div>
                      <strong>{s.teamName}</strong>
                      <small>By {s.submittedBy}, {fmtDate(s.submittedAt)}</small>
                    </div>
                    <a href={s.submissionUrl} target="_blank" rel="noreferrer" className="pj-link">Open work</a>
                  </div>

                  {s.notes && <p className="pj-text">{s.notes}</p>}

                  {s.status === 'reviewed' ? (
                    <div className="pj-saved">
                      <strong>{s.score}/100</strong>
                      <span>{s.feedback}</span>
                    </div>
                  ) : (
                    <div className="pj-revform">
                      <label>
                        Score /100
                        <input type="number" min={0} max={100} value={review[s.id]?.score ?? ''} onChange={(e) => setReview({ ...review, [s.id]: { score: e.target.value, feedback: review[s.id]?.feedback || '' } })} />
                      </label>
                      <label>
                        Feedback
                        <textarea rows={2} value={review[s.id]?.feedback ?? ''} onChange={(e) => setReview({ ...review, [s.id]: { score: review[s.id]?.score || '', feedback: e.target.value } })} placeholder="Clear, helpful feedback" />
                      </label>
                      <button className="pj-btn" type="button" onClick={() => void saveReview(p.id, s.id)}>Save review</button>
                    </div>
                  )}
                </div>
              )) : <p className="pj-muted">No submissions yet.</p>}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
