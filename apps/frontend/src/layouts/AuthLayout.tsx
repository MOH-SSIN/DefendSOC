import { Outlet } from 'react-router-dom';

function AuthLayout() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <main>
        <Outlet />
      </main>
    </div>
  );
}

export default AuthLayout;
