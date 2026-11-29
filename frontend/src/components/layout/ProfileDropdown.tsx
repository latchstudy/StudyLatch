import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, Settings, ChevronDown } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getInitials } from '../../utils/helpers';

export default function ProfileDropdown() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [avatar, setAvatar] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = () => fetch('/api/profile/details', { credentials: 'include' })
      .then((r) => r.json()).then((v) => setAvatar(v.avatarUrl || '')).catch(() => setAvatar(''));
    if (user) load();
    window.addEventListener('avatar-changed', load);
    return () => window.removeEventListener('avatar-changed', load);
  }, [user?.id]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setIsOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  if (!user) return null;
  const profilePath = role === 'admin' ? '/admin/settings' : `/${role}/profile`;
  const renderAvatar = (size: number) => avatar
    ? <img src={avatar} alt="" style={{ width: size, height: size }} className="pd-img" />
    : <span className="pd-initials" style={{ width: size, height: size, fontSize: size * 0.38 }}>{getInitials(user.name)}</span>;

  return (
    <div className="relative" ref={dropdownRef}>
      <button onClick={() => setIsOpen(!isOpen)} className="pd-btn" aria-label="Account menu">
        {renderAvatar(38)}
        <span className="pd-name">{user.name}</span>
        <ChevronDown size={16} className="pd-chev" />
      </button>

      {isOpen && (
        <div className="pd-menu">
          <div className="pd-head">
            {renderAvatar(48)}
            <div><strong>{user.name}</strong><small>{user.email}</small><em>{role}</em></div>
          </div>
          <button onClick={() => { navigate(profilePath); setIsOpen(false); }} className="pd-item"><User size={16} /> My profile</button>
          {role === 'admin' && <button onClick={() => { navigate('/admin/settings'); setIsOpen(false); }} className="pd-item"><Settings size={16} /> Settings</button>}
          <button onClick={async () => { await logout(); navigate('/login'); setIsOpen(false); }} className="pd-item pd-out"><LogOut size={16} /> Log out</button>
        </div>
      )}
    </div>
  );
}
