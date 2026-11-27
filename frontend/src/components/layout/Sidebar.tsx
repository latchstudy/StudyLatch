import { NavLink } from 'react-router-dom';
import { X, LayoutDashboard, Bell, BookOpen, Calendar, ClipboardCheck, FileText, FolderKanban, FolderOpen, Settings, Trophy, User, UserCog, Users, Circle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../utils/helpers';

interface SidebarItem {
  label: string;
  path: string;
  icon: string;
}

interface SidebarProps {
  items: SidebarItem[];
  isOpen: boolean;
  onClose: () => void;
  roleLabel: string;
}

const icons: Record<string, LucideIcon> = { LayoutDashboard, Bell, BookOpen, Calendar, ClipboardCheck, FileText, FolderKanban, FolderOpen, Settings, Trophy, User, UserCog, Users };
function getIcon(name: string) { return icons[name] || Circle; }

export default function Sidebar({ items, isOpen, onClose, roleLabel }: SidebarProps) {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-full w-64 bg-[#102A25] text-white transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:z-auto',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#033D30]">
          <div className="flex items-center gap-2">
            <img src="/logo.jpg" alt="Study Latch logo" className="brand-logo" />
            <div>
              <h1 className="font-display text-lg text-white">Study Latch</h1>
              <p className="font-body text-xs text-[#C5DDD3]">{roleLabel} Portal</p>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-1 rounded hover:bg-[#075843]" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav items */}
        <nav className="p-3 space-y-1 overflow-y-auto h-[calc(100%-80px)] font-body">
          {items.map((item) => {
            const Icon = getIcon(item.icon);
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[#D1FAE5] text-[#064E3B]'
                      : 'text-[#C5DDD3] hover:bg-[#075843] hover:text-white'
                  )
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}




