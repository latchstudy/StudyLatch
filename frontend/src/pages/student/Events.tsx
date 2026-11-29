import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, MapPin, Search, Users } from 'lucide-react';
import ToastContainer from '../../components/common/Toast';
import { CBanner } from '../../components/courseUi';
import { useToast } from '../../hooks/useToast';
import { formatDate } from '../../utils/helpers';

type Ev = { id: string; title: string; description: string; eventType: string; date: string; time: string; venue: string; maxParticipants?: number; registeredCount: number; registered: boolean };

async function readResponse(response: Response) {
  if (!(response.headers.get('content-type') || '').includes('application/json')) {
    throw new Error(response.status === 404
      ? 'The event registration API is missing from this deployment. Please try again after the site is updated.'
      : 'The server returned an unexpected response. Please try again.');
  }
  return response.json();
}

export default function Events() {
  const { toasts, showToast, removeToast } = useToast();
  const [items, setItems] = useState<Ev[]>([]);
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    try { const r = await fetch('/api/events', { credentials: 'include' }); const v = await readResponse(r); if (!r.ok) throw new Error(v.error || 'Unable to load events.'); setItems(v.items || []); }
    catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to load events.'); }
  }, [showToast]);
  useEffect(() => { load(); }, [load]);

  const toggle = async (id: string) => {
    setBusy(id);
    try { const r = await fetch(`/api/events/register?eventId=${encodeURIComponent(id)}`, { method: 'POST', credentials: 'include' }); const v = await readResponse(r); if (!r.ok) throw new Error(v.error || 'Unable to update.'); showToast('success', v.registered ? 'Registered' : 'Registration cancelled'); await load(); }
    catch (e) { showToast('error', e instanceof Error ? e.message : 'Unable to update.'); }
    finally { setBusy(''); }
  };

  const today = new Date().toLocaleDateString('en-CA');
  const shown = useMemo(() => items.filter((e) => e.title.toLowerCase().includes(q.toLowerCase()) && (type === 'all' || e.eventType === type)), [items, q, type]);
  const types = ['all', 'sports', 'cultural', 'academic', 'workshop', 'seminar'];

  return (
    <div className="cs">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <CBanner title="Sports & Events" text={`${items.filter((e) => !e.date || e.date >= today).length} upcoming events`} kicker="Campus life" />
      <label className="cs-search"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events..." /></label>
      <div className="pj-tabs">{types.map((k) => <button key={k} className={type === k ? 'on' : ''} onClick={() => setType(k)} style={{ textTransform: 'capitalize' }}>{k}</button>)}</div>
      {shown.length ? (
        <div className="cs-grid">
          {shown.map((e, i) => { const past = !!e.date && e.date < today; return (
            <div key={e.id} className="cs-card">
              <div className={`cs-top cs-t${i % 4}`}><span style={{ textTransform: 'capitalize' }}>{e.eventType}</span><small>{past ? 'Completed' : ''}</small></div>
              <div className="cs-body">
                <h3>{e.title}</h3>{e.description && <p>{e.description}</p>}
                <div className="ev-meta"><span><CalendarDays size={14} /> {e.date ? formatDate(e.date) : 'Date TBA'} {e.time}</span>{e.venue && <span><MapPin size={14} /> {e.venue}</span>}<span><Users size={14} /> {e.registeredCount}{e.maxParticipants ? ` / ${e.maxParticipants}` : ''} registered</span></div>
              </div>
              {!past && <div className="cs-foot"><button className={e.registered ? 'pj-btn ghost' : 'pj-btn'} disabled={busy === e.id} onClick={() => toggle(e.id)}>{e.registered ? 'Cancel registration' : 'Register'}</button></div>}
            </div>
          ); })}
        </div>
      ) : <div className="cs-empty"><CalendarDays size={30} /><h2>No events yet</h2><p>Events posted by professors appear here.</p></div>}
    </div>
  );
}
