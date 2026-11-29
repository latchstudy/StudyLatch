import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Clock3, FolderKanban, Users } from 'lucide-react';
import { Banner, CopyCode, daysLeft, fmtDate } from '../../components/projectUi';

type Project = { id: string; title: string; description: string; requirements: string; due_at: string; max_team_size: number; status: string; professorName: string; participantCount: number; joined: boolean; team?: { name: string; inviteCode: string } | null; submission?: { status: string; score: number | null; feedback: string } | null };

async function responseJson(response: Response) {
  if (!(response.headers.get('content-type') || '').includes('application/json')) {
    throw new Error(response.status === 404
      ? 'Project actions are unavailable in this deployment. Please refresh after the site update.'
      : 'The server returned an unexpected response. Please try again.');
  }
  return response.json();
}

export default function StudentProjects() {
  const [items, setItems] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const load = () => fetch('/api/projects', { credentials: 'include' }).then(async (r) => { const x = await responseJson(r); if (!r.ok) throw new Error(x.error || 'Unable to load projects.'); setItems(x.items); }).catch((e) => setError(e instanceof Error ? e.message : 'Unable to load projects.')).finally(() => setLoading(false));
  useEffect(() => { void load(); }, []);

  async function join(id: string, code?: string) {
    setError(''); setMessage('');
    try {
      const r = await fetch(`/api/projects/join?projectId=${encodeURIComponent(id)}`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(code ? { inviteCode: code } : {}) });
      const x = await responseJson(r);
      if (!r.ok) throw new Error(x.error || 'Unable to join this project.');
      setMessage(`You joined ${x.team.name}. Team invite code: ${x.team.inviteCode}`);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to join this project.'); }
  }

  const shown = useMemo(() => items.filter((p) => filter === 'all' ? true : filter === 'joined' ? p.joined : p.status === filter), [items, filter]);
  const tabs: [string, string][] = [['all', 'All'], ['open', 'Open'], ['joined', 'Joined'], ['closed', 'Closed'], ['completed', 'Completed']];

  return (
    <div className="pj">
      <Banner title="Turn ideas into real work" text="Pick a project brief, join solo or with a team, and get feedback from your professor."><span className="pj-banner-ico"><FolderKanban size={34} /></span></Banner>
      {message && <p className="pj-note ok">{message}</p>}
      {error && <p className="pj-note bad">{error}</p>}
      <div className="pj-tabs">{tabs.map(([k, l]) => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>)}</div>

      {loading ? <p className="pj-muted">Loading projects...</p> : shown.length === 0 ? (
        <div className="pj-empty"><FolderKanban size={30} /><h2>No projects here yet</h2><p>When a professor shares a project brief, it appears here.</p></div>
      ) : (
        <div className="pj-grid">
          {shown.map((p, i) => (
            <article className="pj-card" key={p.id}>
              <div className={`pj-strip s${i % 4}`}><span className={`pj-status st-${p.status}`}>{p.status}</span><span className="pj-left">{p.status === 'open' ? daysLeft(p.due_at) : ''}</span></div>
              <div className="pj-body">
                <small className="pj-by">By {p.professorName}</small>
                <h2>{p.title}</h2>
                <p className="pj-desc">{p.description}</p>
                <div className="pj-meta"><span><Clock3 size={15} /> Due {fmtDate(p.due_at)}</span><span><Users size={15} /> {p.participantCount} joined, teams up to {p.max_team_size}</span></div>
                {p.joined && p.team && <div className="pj-team"><Check size={15} /><span>{p.team.name}</span><CopyCode code={p.team.inviteCode} /></div>}
                {p.submission && <p className="pj-sub">Submission {p.submission.status}{p.submission.score !== null ? ` - ${p.submission.score}/100` : ''}</p>}
              </div>
              <div className="pj-foot">
                <Link to={`/student/projects/${p.id}`} className="pj-link">View brief <ArrowRight size={16} /></Link>
                {p.status === 'open' && !p.joined && (
                  <div className="pj-join">
                    <button className="pj-btn" onClick={() => void join(p.id)}>Join solo</button>
                    {p.max_team_size > 1 && (
                      <form onSubmit={(ev) => { ev.preventDefault(); const f = ev.currentTarget.elements.namedItem('inviteCode') as HTMLInputElement; void join(p.id, f.value.trim()); }}>
                        <input name="inviteCode" aria-label={`Team code for ${p.title}`} placeholder="Team code" required />
                        <button className="pj-btn ghost" type="submit">Join team</button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
