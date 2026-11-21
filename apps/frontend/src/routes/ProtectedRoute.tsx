
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import Loading from "@/components/ui/Loading";

function ProtectedRoute()
{
	const { isAuthenticated, isLoading } = useAuth();

	if (isLoading)
		return <Loading />;

	if (!isAuthenticated)
		return <Navigate to="/login" replace />;

	return <Outlet />;
}

export default ProtectedRoute;
