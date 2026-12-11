import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';

// Layouts
import LandingLayout from '@/layouts/LandingLayout';
import AuthLayout from '@/layouts/AuthLayout';
import GlobalLayout from '@/layouts/GlobalLayout';
import WorkspaceLayout from '@/layouts/WorkspaceLayout';

// Route guards
import ProtectedRoute from '@/routes/ProtectedRoute';
import PublicOnlyRoute from '@/routes/PublicOnlyRoute';
import WorkspaceRoute from '@/routes/WorkspaceRoute';
import RoleGuard from '@/routes/RoleGuard';

// Landing
import LandingPage from '@/features/landing/pages/LandingPage';
const PrivacyPolicyPage = lazy(() => import('@/features/landing/pages/PrivacyPolicyPage'));
const TermsOfServicePage = lazy(() => import('@/features/landing/pages/TermsOfServicePage'));

// Error page
import NotFoundPage from '@/pages/NotFoundPage';

const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage'));
const SignupPage = lazy(() => import('@/features/auth/pages/SignupPage'));
const ForgotPasswordPage = lazy(() => import('@/features/auth/pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/features/auth/pages/ResetPasswordPage'));

const WorkspacesPage = lazy(() => import('@/features/global/workspaces/pages/WorkspacesPage'));
const ProfilePage = lazy(() => import('@/features/global/account/pages/ProfilePage'));
const AccountPage = lazy(() => import('@/features/global/account/pages/AccountPage'));
const NotificationsPage = lazy(() => import('@/features/global/notifications/pages/NotificationsPage'));
const DMPage = lazy(() => import('@/features/global/dm/pages/DMPage').then(({ DMPage }) => ({ default: DMPage })));
const MyInvitationsPage = lazy(() => import('@/features/global/invitations/pages/MyInvitationsPage'));

const WorkspaceDashboardPage = lazy(() => import('@/features/workspace/dashboard/pages/WorkspaceDashboardPage'));
const AlertsPage = lazy(() => import('@/features/workspace/alerts/pages/AlertsPage'));
const LogsPage = lazy(() => import('@/features/workspace/logs-view/pages/LogsPage'));
const MembersPage = lazy(() => import('@/features/workspace/members/pages/MembersPage'));
const SOCChatPage = lazy(() => import('@/features/workspace/soc-chat/pages/SOCChatPage'));
const DocsPage = lazy(() => import('@/features/workspace/docs/pages/DocsPage'));
const InvitationsPage = lazy(() => import('@/features/workspace/invitations/pages/InvitationsPage'));

function DeferredOutlet() {
	return (
		<Suspense fallback={
			<p role="status" className="grid min-h-32 w-full flex-1 place-items-center text-sm text-text-muted">
				Loading page…
			</p>
		}>
			<Outlet />
		</Suspense>
	);
}

function AppRoutes() {
	return (
		<Routes>
			{/* Public landing page */}
			<Route element={<LandingLayout />}>
				<Route path="/" element={<LandingPage />} />
				<Route element={<DeferredOutlet />}>
					<Route path="/privacy" element={<PrivacyPolicyPage />} />
					<Route path="/terms" element={<TermsOfServicePage />} />
				</Route>
			</Route>

			{/* Authentication pages */}
			<Route element={<AuthLayout />}>
				<Route element={<DeferredOutlet />}>
					<Route element={<PublicOnlyRoute />}>
						<Route path="/login" element={<LoginPage />} />
						<Route path="/signup" element={<SignupPage />} />
					</Route>
					<Route path="/forgot-password" element={<ForgotPasswordPage />} />
					<Route path="/reset-password" element={<ResetPasswordPage />} />
				</Route>
			</Route>

			{/* All private routes */}
			<Route element={<ProtectedRoute />}>

				{/* Global application */}
				<Route element={<GlobalLayout />}>
					<Route element={<DeferredOutlet />}>
						<Route path="/workspaces" element={<WorkspacesPage />} />
						<Route path="/profile" element={<ProfilePage />} />
						<Route path="/account" element={<AccountPage />} />
						<Route path="/invitations" element={<MyInvitationsPage />} />
						<Route path="/notifications" element={<NotificationsPage />} />
						<Route path="/friends-dms" element={<DMPage />} />
					</Route>
				</Route>

				{/* Individual workspace */}
				<Route
					path="/workspaces/:workspaceSlug"
					element={<WorkspaceRoute />}
				>
					<Route element={<WorkspaceLayout />}>
						<Route index element={<Navigate to="dashboard" replace />} />

						<Route element={<DeferredOutlet />}>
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
			</Route>

			{/* Unknown frontend paths */}
			<Route path="*" element={<NotFoundPage />} />
		</Routes>
	);
}
export default AppRoutes;
