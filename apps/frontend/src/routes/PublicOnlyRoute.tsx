import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import Loading from '@/components/ui/Loading';

function PublicOnlyRoute()
{
	const { isAuthenticated, isLoading } = useAuth();

	if (isLoading)
		return <Loading />;

	if (isAuthenticated)
		return <Navigate to="/workspaces" replace />;

	return <Outlet />;
}

export default PublicOnlyRoute;