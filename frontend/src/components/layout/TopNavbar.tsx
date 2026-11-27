import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Bell, Search } from 'lucide-react';
import ProfileDropdown from './ProfileDropdown';
import { useAuth } from '../../hooks/useAuth';

interface TopNavbarProps {
  onMenuClick: () => void;
  title?: string;
}

export default function TopNavbar({ onMenuClick }: TopNavbarProps) {
  const { role } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [hasNotices, setHasNotices] = useState(false);

  useEffect(() => {
    fetch('/api/notices', { credentials: 'include' })
      .then((r) => r.json())
      .then((v) => setHasNotices((v.items || []).length > 0))
      .catch(() => setHasNotices(false));
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/${role}/courses${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b px-4 py-3" style={{ borderColor: '#e4e9f2' }}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <button onClick={onMenuClick} className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <form onSubmit={submit} className="tn-search" role="search">
            <Search size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search courses..." aria-label="Search courses" />
          </form>
        </div>
        <div className="flex items-center gap-3">
          <button className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100" aria-label="Notices" onClick={() => navigate(role === 'admin' ? '/admin/dashboard' : `/${role}/notices`)}>
            <Bell className="h-5 w-5" />
            {hasNotices && <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 bg-rose-500 rounded-full" />}
          </button>
          <ProfileDropdown />
        </div>
      </div>
    </header>
  );
}