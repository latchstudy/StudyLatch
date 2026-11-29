import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import { useAuth } from '../hooks/useAuth';

/* Layouts */
const PublicLayout = lazy(() => import('../layouts/PublicLayout'));
const StudentLayout = lazy(() => import('../layouts/StudentLayout'));
const ProfessorLayout = lazy(() => import('../layouts/ProfessorLayout'));
const AdminLayout = lazy(() => import('../layouts/AdminLayout'));

/* Public pages */
const LandingPage = lazy(() => import('../pages/public/LandingPage'));
const LoginPage = lazy(() => import('../pages/public/LoginPage'));
const RegisterPage = lazy(() => import('../pages/public/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('../pages/public/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../pages/public/ResetPasswordPage'));
const AboutPage = lazy(() => import('../pages/public/AboutPage'));
const FaqPage = lazy(() => import('../pages/public/FaqPage'));
const ContactPage = lazy(() => import('../pages/public/ContactPage'));
const PrivacyPage = lazy(() => import('../pages/public/PrivacyPage'));
const TermsPage = lazy(() => import('../pages/public/TermsPage'));

/* Student pages */
const StudentDashboard = lazy(() => import('../pages/student/Dashboard'));
const StudentProjects = lazy(() => import('../pages/student/Projects'));
const StudentProjectDetail = lazy(() => import('../pages/student/ProjectDetail'));
const ProfessorProjects = lazy(() => import('../pages/professor/Projects'));
const AdminProjects = lazy(() => import('../pages/admin/Projects'));
const StudentCourses = lazy(() => import('../pages/student/Courses'));
const StudentCourseDetail = lazy(() => import('../pages/student/CourseDetail'));
const StudentAssignments = lazy(() => import('../pages/student/Assignments'));
const StudentAssignmentDetail = lazy(() => import('../pages/student/AssignmentDetail'));
const StudentNotices = lazy(() => import('../pages/student/Notices'));
const StudentNoticeDetail = lazy(() => import('../pages/student/NoticeDetail'));
const StudentExams = lazy(() => import('../pages/student/Exams'));
const StudentStudyMaterials = lazy(() => import('../pages/student/StudyMaterials'));
const StudentResults = lazy(() => import('../pages/student/Results'));
const StudentEvents = lazy(() => import('../pages/student/Events'));
const StudentProfile = lazy(() => import('../pages/student/Profile'));

/* Professor pages */
const ProfessorDashboard = lazy(() => import('../pages/professor/Dashboard'));
const ProfessorCourses = lazy(() => import('../pages/professor/Courses'));
const ProfessorCourseDetail = lazy(() => import('../pages/professor/CourseDetail'));
const ProfessorAssignments = lazy(() => import('../pages/professor/Assignments'));
const ProfessorSubmissions = lazy(() => import('../pages/professor/Submissions'));
const ProfessorSubmissionReview = lazy(() => import('../pages/professor/SubmissionReview'));
const ProfessorNotices = lazy(() => import('../pages/professor/Notices'));
const ProfessorExams = lazy(() => import('../pages/professor/Exams'));
const ProfessorStudyMaterials = lazy(() => import('../pages/professor/StudyMaterials'));
const ProfessorEvents = lazy(() => import('../pages/professor/Events'));
const ProfessorResults = lazy(() => import('../pages/professor/Results'));
const ProfessorProfile = lazy(() => import('../pages/professor/Profile'));

/* Admin pages */
const AdminDashboard = lazy(() => import('../pages/admin/Dashboard'));
const AdminUsers = lazy(() => import('../pages/admin/Users'));
const AdminStudents = lazy(() => import('../pages/admin/Students'));
const AdminProfessors = lazy(() => import('../pages/admin/Professors'));
const AdminCourses = lazy(() => import('../pages/admin/Courses'));
const AdminSettings = lazy(() => import('../pages/admin/Settings'));

/* Common pages */
const PeopleDirectory = lazy(() => import('../pages/people/Directory'));
const PeopleProfile = lazy(() => import('../pages/people/Profile'));
const NotFound = lazy(() => import('../pages/common/NotFound'));

/* ============================================================
   Protected Route â€” redirects to login if unauthorized
   ============================================================ */

function ProtectedRoute({
  children,
  allowedRole,
}: {
  children: React.ReactNode;
  allowedRole: string;
}) {
  const { isAuthenticated, role, isLoading } = useAuth();

  if (isLoading) return <div className="min-h-screen grid place-items-center text-[#047857]">Loading your workspaceâ€¦</div>;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (role !== allowedRole) {
    return <Navigate to={`/${role}/dashboard`} replace />;
  }

  return <>{children}</>;
}

function PeopleRouteLayout() {
  const { isAuthenticated, role, isLoading } = useAuth();

  if (isLoading) {
    return <div className="min-h-screen grid place-items-center text-[#047857]">Loading your workspace…</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (role === 'student') return <StudentLayout />;
  if (role === 'professor') return <ProfessorLayout />;
  if (role === 'admin') return <AdminLayout />;

  return <Navigate to="/login" replace />;
}
/* ============================================================
   App Routes
   ============================================================ */

export default function AppRoutes() {
  const { isAuthenticated, role } = useAuth();

  return (
    <Suspense fallback={<div className="min-h-screen grid place-items-center text-[#047857]">Loading your pageâ€¦</div>}>
    <Routes>
      {/* Shared People routes */}
      <Route element={<PeopleRouteLayout />}>
        <Route path="/people" element={<PeopleDirectory />} />
        <Route path="/people/:id" element={<PeopleProfile />} />
      </Route>

      {/* ======================================================
          Public routes
          ====================================================== */}

      <Route element={<PublicLayout />}>

        <Route
          path="/"
          element={
            isAuthenticated ? (
              <Navigate to={`/${role}/dashboard`} replace />
            ) : (
              <LandingPage />
            )
          }
        />

        <Route
          path="/login"
          element={<LoginPage />}
        />

        <Route
          path="/register"
          element={<RegisterPage />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPasswordPage />}
        />

        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />

      </Route>


      {/* ======================================================
          Student routes
          ====================================================== */}

      <Route
        element={
          <ProtectedRoute allowedRole="student">
            <StudentLayout />
          </ProtectedRoute>
        }
      >

        <Route
          path="/student/dashboard"
          element={<StudentDashboard />}
        />

        <Route
          path="/student/projects"
          element={<StudentProjects />}
        />
        <Route
          path="/student/projects/:id"
          element={<StudentProjectDetail />}
        />
        <Route
          path="/student/courses"
          element={<StudentCourses />}
        />

        <Route
          path="/student/courses/:id"
          element={<StudentCourseDetail />}
        />

        <Route
          path="/student/assignments"
          element={<StudentAssignments />}
        />

        <Route
          path="/student/assignments/:id"
          element={<StudentAssignmentDetail />}
        />

        <Route
          path="/student/notices"
          element={<StudentNotices />}
        />

        <Route
          path="/student/notices/:id"
          element={<StudentNoticeDetail />}
        />

        <Route
          path="/student/exams"
          element={<StudentExams />}
        />

        <Route
          path="/student/study-materials"
          element={<StudentStudyMaterials />}
        />

        <Route
          path="/student/results"
          element={<StudentResults />}
        />

        <Route
          path="/student/events"
          element={<StudentEvents />}
        />

        <Route
          path="/student/profile"
          element={<StudentProfile />}
        />

      </Route>


      {/* ======================================================
          Professor routes
          ====================================================== */}

      <Route
        element={
          <ProtectedRoute allowedRole="professor">
            <ProfessorLayout />
          </ProtectedRoute>
        }
      >

        <Route
          path="/professor/dashboard"
          element={<ProfessorDashboard />}
        />

        <Route
          path="/professor/projects"
          element={<ProfessorProjects />}
        />
        <Route
          path="/professor/courses"
          element={<ProfessorCourses />}
        />

        <Route
          path="/professor/courses/:id"
          element={<ProfessorCourseDetail />}
        />

        <Route
          path="/professor/assignments"
          element={<ProfessorAssignments />}
        />

        <Route
          path="/professor/submissions"
          element={<ProfessorSubmissions />}
        />

        <Route
          path="/professor/submissions/:id"
          element={<ProfessorSubmissionReview />}
        />

        <Route
          path="/professor/notices"
          element={<ProfessorNotices />}
        />

        <Route
          path="/professor/exams"
          element={<ProfessorExams />}
        />

        <Route
          path="/professor/study-materials"
          element={<ProfessorStudyMaterials />}
        />

        <Route
          path="/professor/events"
          element={<ProfessorEvents />}
        />

        <Route
          path="/professor/results"
          element={<ProfessorResults />}
        />

        <Route
          path="/professor/profile"
          element={<ProfessorProfile />}
        />

      </Route>


      {/* ======================================================
          Admin routes
          ====================================================== */}

      <Route
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >

        <Route
          path="/admin/dashboard"
          element={<AdminDashboard />}
        />

        <Route
          path="/admin/projects"
          element={<AdminProjects />}
        />
        <Route
          path="/admin/users"
          element={<AdminUsers />}
        />

        <Route
          path="/admin/students"
          element={<AdminStudents />}
        />

        <Route
          path="/admin/professors"
          element={<AdminProfessors />}
        />

        <Route
          path="/admin/courses"
          element={<AdminCourses />}
        />

        <Route path="/admin/assignments" element={<Navigate to="/admin/dashboard" replace />} />

        <Route path="/admin/notices" element={<Navigate to="/admin/dashboard" replace />} />

        <Route path="/admin/exams" element={<Navigate to="/admin/dashboard" replace />} />

        <Route path="/admin/study-materials" element={<Navigate to="/admin/dashboard" replace />} />

        <Route path="/admin/events" element={<Navigate to="/admin/dashboard" replace />} />

        <Route path="/admin/results" element={<Navigate to="/admin/dashboard" replace />} />

        <Route
          path="/admin/settings"
          element={<AdminSettings />}
        />

      </Route>


      {/* ======================================================
          404
          ====================================================== */}

      <Route
        path="*"
        element={<NotFound />}
      />

    </Routes>
    </Suspense>
  );
}





