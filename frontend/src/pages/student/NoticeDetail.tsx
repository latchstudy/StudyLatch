import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar } from 'lucide-react';
import { formatDateTime } from '../../utils/helpers';

type Notice = { id: string; title: string; content: string; published_at: string };

export default function NoticeDetail() {
  const { id } = useParams<{ id: string }>();
  const [n, setN] = useState<Notice | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/notices', { credentials: 'include' })
      .then(async (r) => { const v = await r.json(); if (r.ok) setN((v.items || []).find((x: Notice) => x.id === id) || null); })
      .catch(() => setN(null)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="cs"><p className="cs-muted">Loading...</p></div>;
  if (!n) return <div className="cs"><p className="cs-note">Notice not found.</p><Link to="/student/notices" className="cs-back"><ArrowLeft size={15} /> Back to notices</Link></div>;

  return (
    <div className="cs">
      <Link to="/student/notices" className="cs-back"><ArrowLeft size={15} /> Back to notices</Link>
      <article className="cs-panel nt-read">
        <small><Calendar size={14} /> {formatDateTime(n.published_at)}</small>
        <h1>{n.title}</h1>
        <div>{n.content}</div>
      </article>
    </div>
  );
}