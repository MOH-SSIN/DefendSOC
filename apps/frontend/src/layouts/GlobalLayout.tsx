import { Outlet } from 'react-router-dom';

function GlobalLayout() {
  return (
    <div className="min-h-screen">
      {/* Sidebar will be added here */}
      {/* Topbar will be added here */}

      <main>
        <Outlet />
      </main>
    </div>
  );
}

export default GlobalLayout;
