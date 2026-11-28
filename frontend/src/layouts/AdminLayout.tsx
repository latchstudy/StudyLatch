import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import TopNavbar from '../components/layout/TopNavbar';

const adminNavItems = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: 'LayoutDashboard' },
  { label: 'Academic Projects', path: '/admin/projects', icon: 'FolderKanban' },
  { label: 'Users', path: '/admin/users', icon: 'Users' },
  { label: 'Students', path: '/admin/students', icon: 'GraduationCap' },
  { label: 'Professors', path: '/admin/professors', icon: 'UserCog' },
  { label: 'Courses', path: '/admin/courses', icon: 'BookOpen' },
  { label: 'Profile', path: '/people', icon: 'Users' },
  { label: 'Settings', path: '/admin/settings', icon: 'Settings' },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-shell min-h-screen bg-[#FFFEF7] flex">
      <Sidebar
        items={adminNavItems}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        roleLabel="Admin"
      />
      <div className="flex-1 flex flex-col min-w-0">
        <TopNavbar onMenuClick={() => setSidebarOpen(true)} />
        <main className="app-content flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}




