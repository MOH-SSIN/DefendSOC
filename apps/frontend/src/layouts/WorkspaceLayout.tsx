import { Outlet } from 'react-router-dom';

function WorkspaceLayout() {
  return (
    <div className="min-h-screen">
      {/* Workspace Sidebar */}
      {/* Workspace Topbar */}

      <main>
        <Outlet />
      </main>
    </div>
  );
}

export default WorkspaceLayout;
