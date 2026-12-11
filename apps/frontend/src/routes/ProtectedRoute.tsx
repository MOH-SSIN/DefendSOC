import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { SocketProvider } from '@/contexts/SocketProvider';
import Loading from '@/components/ui/Loading';

function ProtectedRoute() {
	const { user, isLoading } = useAuth();

	if (isLoading)
	{
		return (
		<Loading />
		);
	}

	if (!user)
		return <Navigate to="/login" replace />;

	return (
		<SocketProvider key={user.id} userId={user.id}>
		<Outlet />
		</SocketProvider>
	);
}

export default ProtectedRoute;
