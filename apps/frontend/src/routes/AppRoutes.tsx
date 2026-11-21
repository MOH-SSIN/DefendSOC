import { Routes, Route } from 'react-router-dom';

// Layouts
import LandingLayout from '@/layouts/LandingLayout';
import AuthLayout from '@/layouts/AuthLayout';
import GlobalLayout from '@/layouts/GlobalLayout';
import WorkspaceLayout from '@/layouts/WorkspaceLayout';

// Route guards
import ProtectedRoute from '@/routes/ProtectedRoute';
import WorkspaceRoute from '@/routes/WorkspaceRoute';

// Landing
import LandingPage from '@/features/landing/pages/LandingPage';

// Authentication
import LoginPage from '@/features/auth/pages/LoginPage';
import SignupPage from '@/features/auth/pages/SignupPage';
import ForgotPasswordPage from "@/features/auth/pages/ForgotPasswordPage";
import ResetPasswordPage from "@/features/auth/pages/ResetPasswordPage";
// import VerifyEmailPage from '@/features/auth/pages/VerifyEmailPage';

// Global pages
import WorkspacesPage from '@/features/global/workspaces/pages/WorkspacesPage';
import AccountPage from '@/features/global/account/pages/AccountPage';
import NotificationsPage from '@/features/global/notifications/pages/NotificationsPage';
import DMPage from '@/features/global/dm/pages/DMPage';
import ProfilePage from '@/features/global/profile/pages/ProfilePage';
import InvitationsPage from '@/features/global/invitations/pages/InvitationsPage';

// Workspace pages
import WorkspaceDashboardPage from '@/features/workspace/dashboard/pages/WorkspaceDashboardPage';
import AlertsPage from '@/features/workspace/alerts/pages/AlertsPage';
import LogsPage from '@/features/workspace/logs-view/pages/LogsPage';
import MembersPage from '@/features/workspace/members/pages/MembersPage';
import SOCChatPage from '@/features/workspace/soc-chat/pages/SOCChatPage';
import WorkspaceInvitationsPage from '@/features/workspace/invitations/pages/WorkspaceInvitationsPage';

// Error page
import NotFoundPage from '@/pages/NotFoundPage';

function AppRoutes() {
  return (
    <Routes>
      {/* Public landing page */}
      <Route element={<LandingLayout />}>
        <Route path="/" element={<LandingPage />} />
      </Route>

      {/* Authentication pages */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />}
/>
      </Route>

      {/* All private routes */}
      <Route element={<ProtectedRoute />}>

        {/* Global application */}
        <Route element={<GlobalLayout />}>
          <Route path="/workspaces" element={<WorkspacesPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/dm" element={<DMPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/invitations" element={<InvitationsPage />} />
        </Route>

        {/* Individual workspace */}
        <Route
          path="/my-workspace/:workspaceSlug"
          element={<WorkspaceRoute />}
        >
          <Route element={<WorkspaceLayout />}>
            <Route index element={<WorkspaceDashboardPage />} />
            <Route path="alerts" element={<AlertsPage />} />
            <Route path="logs" element={<LogsPage />} />
            <Route path="members" element={<MembersPage />} />
            <Route path="soc-chat" element={<SOCChatPage />} />
            <Route path="invitations" element={<WorkspaceInvitationsPage />}
            />
          </Route>
        </Route>
      </Route>

      {/* Unknown frontend paths */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default AppRoutes;
