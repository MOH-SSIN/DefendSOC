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

// Global pages
import WorkspacesPage from '@/features/global/workspaces/pages/WorkspacesPage';
import SettingsPage from '@/features/global/settings/pages/SettingsPage';
import NotificationsPage from '@/features/global/notifications/pages/NotificationsPage';
import DMPage from '@/features/global/dm/pages/DMPage';
import ProfilePage from '@/features/global/profile/pages/ProfilePage';
import InvitationsPage from '@/features/global/invitations/pages/InvitationsPage';

// Workspace pages
import WorkspaceDashboardPage from '@/features/workspace/dashboard/pages/WorkspaceDashboardPage';
import AlertsPage from '@/features/workspace/alerts/pages/AlertsPage';
import LogsPage from '@/features/workspace/logs/pages/LogsPage';
import MembersPage from '@/features/workspace/user-management/pages/MembersPage';
import RulesPage from '@/features/workspace/rules/pages/RulesPage';
import SOCChatPage from '@/features/workspace/soc-chat/pages/SOCChatPage';
import WorkspaceSettingsPage from '@/features/workspace/settings/pages/WorkspaceSettingsPage';
import WorkspaceInvitationsPage from '@/features/workspace/invitations/pages/WorkspaceInvitationsPage';

function AppRoutes() {
  return (
    <Routes>
      {/* Public pages */}
      <Route element={<LandingLayout />}>
        <Route path="/" element={<LandingPage />} />
      </Route>

      {/* Authentication pages */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Route>

      {/* Protected global pages */}
      <Route element={<ProtectedRoute />}>
        <Route element={<GlobalLayout />}>
          <Route path="/home" element={<WorkspacesPage />} />
          <Route path="/workspaces" element={<WorkspacesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/dm" element={<DMPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/invitations" element={<InvitationsPage />} />

          {/* Workspace routes */}
          <Route
            path="/workspaces/:workspaceSlug"
            element={<WorkspaceRoute />}
          >
            <Route element={<WorkspaceLayout />}>
              <Route
                index
                element={<WorkspaceDashboardPage />}
              />

              <Route path="alerts" element={<AlertsPage />} />
              <Route path="logs" element={<LogsPage />} />
              <Route path="members" element={<MembersPage />} />
              <Route path="rules" element={<RulesPage />} />
              <Route path="chat" element={<SOCChatPage />} />
              <Route path="settings" element={<WorkspaceSettingsPage />} />
              <Route
                path="invitations"
                element={<WorkspaceInvitationsPage />}
              />
            </Route>
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}

export default AppRoutes;
