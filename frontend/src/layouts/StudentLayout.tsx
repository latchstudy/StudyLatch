import { useState } from 'react';
import { Outlet } from 'react-router-dom';

import Sidebar from '../components/layout/Sidebar';
import TopNavbar from '../components/layout/TopNavbar';

const studentNavItems = [
  {
    label: 'Dashboard',
    path: '/student/dashboard',
    icon: 'LayoutDashboard',
  },
  {
    label: 'Academic Projects',
    path: '/student/projects',
    icon: 'FolderKanban',
  },
  {
    label: 'Courses',
    path: '/student/courses',
    icon: 'BookOpen',
  },
  {
    label: 'Assignments',
    path: '/student/assignments',
    icon: 'FileText',
  },
  {
    label: 'Notices',
    path: '/student/notices',
    icon: 'Bell',
  },
  {
    label: 'Exam Schedule',
    path: '/student/exams',
    icon: 'Calendar',
  },
  {
    label: 'Study Materials',
    path: '/student/study-materials',
    icon: 'FolderOpen',
  },
  {
    label: 'Results',
    path: '/student/results',
    icon: 'BarChart3',
  },
  {
    label: 'Sports & Events',
    path: '/student/events',
    icon: 'Trophy',
  },
  {
    label: 'People',
    path: '/people',
    icon: 'Users',
  },
  {
    label: 'Profile',
    path: '/student/profile',
    icon: 'User',
  },
];

export default function StudentLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-shell min-h-screen w-full flex bg-[#FFFEF7]">

      {/* Sidebar */}
      <>
        <Sidebar
          items={studentNavItems}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          roleLabel="Student"
        />
      </>

      {/* Main Area */}
      <div className="flex-1 min-w-0 min-h-screen flex flex-col">

        {/* Top Navbar */}
        <div className="sticky top-0 z-30">
          <TopNavbar
            onMenuClick={() => setSidebarOpen(true)}
          />
        </div>

        {/* Page */}
        <main className="app-content flex-1 p-4 lg:p-6 bg-[#FFFEF7]">
          <Outlet />
        </main>

      </div>

    </div>
  );
}





