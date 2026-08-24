import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

// Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ResidentOverview from './pages/resident/ResidentOverview';
import MyComplaints from './pages/resident/MyComplaints';
import NewComplaint from './pages/resident/NewComplaint';
import ComplaintDetail from './pages/resident/ComplaintDetail';
import NoticeBoardPage from './pages/resident/NoticeBoardPage';
import ProfilePage from './pages/resident/ProfilePage';
import AdminOperations from './pages/admin/AdminOperations';
import AdminComplaintsPage from './pages/admin/AdminComplaintsPage';
import AdminComplaintDetail from './pages/admin/AdminComplaintDetail';
import AdminNoticesPage from './pages/admin/AdminNoticesPage';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminSettings from './pages/admin/AdminSettings';
import AppShell from './components/layout/AppShell';
import NotFoundPage from './pages/NotFoundPage';

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="page-loading">
      <div className="spinner spinner--lg" />
      <span>Loading...</span>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'ADMIN') return <Navigate to="/overview" replace />;
  return children;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to={user.role === 'ADMIN' ? '/admin/operations' : '/overview'} replace />;
  return children;
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

      {/* Resident */}
      <Route path="/" element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
        <Route index element={<Navigate to={user?.role === 'ADMIN' ? '/admin/operations' : '/overview'} replace />} />
        <Route path="overview" element={<ResidentOverview />} />
        <Route path="complaints" element={<MyComplaints />} />
        <Route path="complaints/new" element={<NewComplaint />} />
        <Route path="complaints/:id" element={<ComplaintDetail />} />
        <Route path="notices" element={<NoticeBoardPage />} />
        <Route path="profile" element={<ProfilePage />} />

        {/* Admin */}
        <Route path="admin/operations" element={<ProtectedRoute adminOnly><AdminOperations /></ProtectedRoute>} />
        <Route path="admin/complaints" element={<ProtectedRoute adminOnly><AdminComplaintsPage /></ProtectedRoute>} />
        <Route path="admin/complaints/:id" element={<ProtectedRoute adminOnly><AdminComplaintDetail /></ProtectedRoute>} />
        <Route path="admin/notices" element={<ProtectedRoute adminOnly><AdminNoticesPage /></ProtectedRoute>} />
        <Route path="admin/analytics" element={<ProtectedRoute adminOnly><AdminAnalytics /></ProtectedRoute>} />
        <Route path="admin/settings" element={<ProtectedRoute adminOnly><AdminSettings /></ProtectedRoute>} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

import { ThemeProvider } from './context/ThemeContext';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <AppRoutes />
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
