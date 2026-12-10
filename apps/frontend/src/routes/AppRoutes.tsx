import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import LandingLayout from '@/layouts/LandingLayout';
import AuthLayout from '@/layouts/AuthLayout';
import GlobalLayout from '@/layouts/GlobalLayout';
import WorkspaceLayout from '@/layouts/WorkspaceLayout';
import PublicOnlyRoute from '@/routes/PublicOnlyRoute';

// Route guards
import ProtectedRoute from '@/routes/ProtectedRoute';
import WorkspaceRoute from '@/routes/WorkspaceRoute';
import RoleGuard from "@/routes/RoleGuard";

// Landing
import LandingPage from '@/features/landing/pages/LandingPage';
import PrivacyPolicyPage from '@/features/landing/pages/PrivacyPolicyPage';
import TermsOfServicePage from '@/features/landing/pages/TermsOfServicePage';

// Authentication
import LoginPage from '@/features/auth/pages/LoginPage';
import SignupPage from '@/features/auth/pages/SignupPage';
import ForgotPasswordPage from "@/features/auth/pages/ForgotPasswordPage";
import ResetPasswordPage from "@/features/auth/pages/ResetPasswordPage";

// Global pages
import WorkspacesPage from '@/features/global/workspaces/pages/WorkspacesPage';
import ProfilePage from '@/features/global/account/pages/ProfilePage';
import AccountPage from '@/features/global/account/pages/AccountPage';
import NotificationsPage from '@/features/global/notifications/pages/NotificationsPage';
import {DMPage} from '@/features/global/dm/pages/DMPage';
import MyInvitationsPage from '@/features/global/invitations/pages/MyInvitationsPage';

// Workspace pages
import WorkspaceDashboardPage from '@/features/workspace/dashboard/pages/WorkspaceDashboardPage';
import AlertsPage from '@/features/workspace/alerts/pages/AlertsPage';
import LogsPage from '@/features/workspace/logs-view/pages/LogsPage';
import MembersPage from '@/features/workspace/members/pages/MembersPage';
import SOCChatPage from '@/features/workspace/soc-chat/pages/SOCChatPage';
import DocsPage from '@/features/workspace/docs/pages/DocsPage';
import InvitationsPage from '@/features/workspace/invitations/pages/InvitationsPage';

// Error page
import NotFoundPage from '@/pages/NotFoundPage';

function AppRoutes() {
	return (
		<Routes>
			{/* Public landing page */}
			<Route element={<LandingLayout />}>
				<Route path="/" element={<LandingPage />} />
				<Route path="/privacy" element={<PrivacyPolicyPage />} />
				<Route path="/terms" element={<TermsOfServicePage />} />
			</Route>

			{/* Authentication pages */}
			<Route element={<AuthLayout />}>
				<Route element={<PublicOnlyRoute />}>
					<Route path="/login" element={<LoginPage />} />
					<Route path="/signup" element={<SignupPage />} />
				</Route>
				<Route path="/forgot-password" element={<ForgotPasswordPage />} />
				<Route path="/reset-password" element={<ResetPasswordPage />} />
			</Route>

			{/* All private routes */}
			<Route element={<ProtectedRoute />}>

				{/* Global application */}
				<Route element={<GlobalLayout />}>
					<Route path="/workspaces" element={<WorkspacesPage />} />
					<Route path="/profile" element={<ProfilePage />} />
					<Route path="/account" element={<AccountPage />} />
					<Route path="/invitations" element={<MyInvitationsPage />} />
					<Route path="/notifications" element={<NotificationsPage />} />
					<Route path="/friends-dms" element={<DMPage />} />
				</Route>

				{/* Individual workspace */}
				<Route
					path="/workspaces/:workspaceSlug"
					element={<WorkspaceRoute />}
				>
				<Route element={<WorkspaceLayout />}>
					<Route index element={<Navigate to="dashboard" replace />} />

						<Route
							path="dashboard"
							element={
							<RoleGuard path="dashboard">
								<WorkspaceDashboardPage />
							</RoleGuard>
							}
						/>
						<Route
							path="alerts"
							element={
								<RoleGuard path="alerts">
									<AlertsPage />
								</RoleGuard>
							}
						/>
						<Route
							path="logs"
							element={
								<RoleGuard path="logs">
									<LogsPage />
								</RoleGuard>
							}
						/>
						<Route
						path="members"
						element={
							<RoleGuard path="members">
								<MembersPage />
							</RoleGuard>
						}
						/>
						<Route
						path="soc-chat"
						element={
							<RoleGuard path="soc-chat">
								<SOCChatPage />
							</RoleGuard>
						}
						/>
						
						<Route
						path="docs"
						element={
							<RoleGuard path="docs">
								<DocsPage />
							</RoleGuard>
						}
						/>
						<Route
						path="invitations"
						element={
							<RoleGuard path="invitations">
								<InvitationsPage />
							</RoleGuard>
						}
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
