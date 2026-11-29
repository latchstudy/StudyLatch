import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, CheckCircle2, Users } from 'lucide-react';
import { CopyCode, daysLeft } from '../../components/projectUi';

type Project = { id: string; title: string; description: string; requirements: string; due_at: string; max_team_size: number; status: string; professorName: string; participantCount: number; joined: boolean; team?: { name: string; inviteCode: string; members?: { id: string; name: string }[] } | null; submission?: { submissionUrl: string; notes: string; status: string; score: number | null; feedback: string } | null };

async function responseJson(response: Response) {
  if (!(response.headers.get('content-type') || '').includes('application/json')) {
    throw new Error(response.status === 404 ? 'Project actions are unavailable in this deployment. Please refresh after the site update.' : 'The server returned an unexpected response. Please try again.');
  }
  return response.json();
}

export default function StudentProjectDetail() {
  const { id } = useParams();
  const [data, setData] = useState<Project | null>(null);
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    const r = await fetch(`/api/projects/${id}`, { credentials: 'include' });
    const x = await responseJson(r);
    if (!r.ok) throw new Error(x.error || 'Unable to load project.');
    setData(x.item); setUrl(x.item.submission?.submissionUrl || ''); setNotes(x.item.submission?.notes || '');
  }
  useEffect(() => { load().catch((e) => setError(e instanceof Error ? e.message : 'Unable to load project.')); /* eslint-disable-next-line */ }, [id]);

  async function join() {
    setError('');
    try {
      const r = await fetch(`/api/projects/join?projectId=${encodeURIComponent(id || '')}`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({}) });
      const x = await responseJson(r);
      if (!r.ok) throw new Error(x.error || 'Unable to join.');
      setMessage(`You joined ${x.team.name}. Share the team code with classmates.`);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to join.'); }
  }
  async function submit(ev: React.FormEvent) {
    ev.preventDefault(); setError(''); setMessage('');
    try {
      const r = await fetch(`/api/projects/${id}/submit`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ submissionUrl: url, notes }) });
      const x = await responseJson(r);
      if (!r.ok) throw new Error(x.error || 'Unable to submit.');
      setMessage('Your work has been submitted. You can update it before the deadline.');
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to submit.'); }
  }

  if (!data) return <div className="pj"><p className={error ? 'pj-note bad' : 'pj-muted'}>{error || 'Loading project...'}</p></div>;

  return (
    <div className="pj">
      <Link to="/student/projects" className="pj-back"><ArrowLeft size={15} /> Back to projects</Link>
      <section className="pj-banner"><div><span>Posted by {data.professorName}</span><h1>{data.title}</h1><p>{data.status === 'open' ? daysLeft(data.due_at) : `Project ${data.status}`} - due {new Date(data.due_at).toLocaleString()}</p></div></section>
      {error && <p className="pj-note bad">{error}</p>}
      {message && <p className="pj-note ok">{message}</p>}
      <div className="pj-detail">
        <article className="pj-panel">
          <div className="pj-meta"><span><CalendarDays size={16} /> {new Date(data.due_at).toLocaleDateString()}</span><span><Users size={16} /> {data.participantCount} participants, team size up to {data.max_team_size}</span></div>
          <h2>Project overview</h2>
          <p className="pj-text">{data.description}</p>
          {data.requirements && (<><h3>What to include</h3><p className="pj-req">{data.requirements}</p></>)}
        </article>
        <aside className="pj-panel">
          <span className={`pj-status st-${data.status}`}>{data.status}</span>
          {data.joined && data.team ? (
            <>
              <h2>Your team</h2>
              <p className="pj-text">{data.team.name}</p>
              <div className="pj-team"><Users size={15} /><span>{data.team.members?.map((m) => m.name).join(', ') || 'Team member'}</span><CopyCode code={data.team.inviteCode} /></div>
              {data.submission?.status === 'reviewed' && (
                <div className="pj-review"><CheckCircle2 size={18} /><strong>Professor feedback</strong><span>Score: {data.submission.score}/100</span><p>{data.submission.feedback}</p></div>
              )}
              {data.status === 'open' ? (
                <form className="pj-form" onSubmit={submit}>
                  <h3>Submit your work</h3>
                  <label>Project link<input required type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." /></label>
                  <label>Notes for your professor<textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Share context about your work" /></label>
                  <button className="pj-btn" type="submit">{data.submission ? 'Update submission' : 'Submit project'}</button>
                </form>
              ) : <p className="pj-muted">Submissions are closed for this project.</p>}
            </>
          ) : (
            <>
              <h2>Ready to take part?</h2>
              <p className="pj-text">Join by yourself. You can share your team code so classmates can join you.</p>
              <button className="pj-btn" onClick={() => void join()} disabled={data.status !== 'open'}>Join this project</button>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
