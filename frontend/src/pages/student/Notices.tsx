import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Calendar, Search } from 'lucide-react';
import { CBanner } from '../../components/courseUi';
import { formatDate } from '../../utils/helpers';

type Notice = { id: string; title: string; content: string; published_at: string };
const isNew = (v: string) => Date.now() - new Date(v).getTime() < 3 * 86400000;

export default function Notices() {
  const [items, setItems] = useState<Notice[]>([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/notices', { credentials: 'include' })
      .then(async (r) => { const v = await r.json(); if (!r.ok) throw new Error(v.error || 'Unable to load notices.'); setItems(v.items || []); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load notices.'))
      .finally(() => setLoading(false));
  }, []);

  const shown = useMemo(() => items.filter((n) => (n.title + ' ' + n.content).toLowerCase().includes(q.toLowerCase())), [items, q]);

  return (
    <div className="cs">
      <CBanner title="Notices" text={`${items.length} announcement${items.length === 1 ? '' : 's'} from your college`} kicker="Campus updates" />
      <label className="cs-search"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notices..." /></label>
      {error && <p className="cs-note">{error}</p>}
      {shown.length ? (
        <div className="nt-list">
          {shown.map((n) => (
            <Link key={n.id} to={`/student/notices/${n.id}`} className="nt-card">
              <span className="nt-ico"><Bell size={20} /></span>
              <div>
                <h3>{n.title}{isNew(n.published_at) && <em>New</em>}</h3>
                <p>{n.content.length > 160 ? n.content.slice(0, 160) + '...' : n.content}</p>
                <small><Calendar size={13} /> {formatDate(n.published_at)}</small>
              </div>
            </Link>
          ))}
        </div>
      ) : !loading && !error ? <div className="cs-empty"><Bell size={30} /><h2>No notices yet</h2><p>Announcements from your college appear here.</p></div> : null}
    </div>
  );
}