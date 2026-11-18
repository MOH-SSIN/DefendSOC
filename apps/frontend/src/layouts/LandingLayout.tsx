import { Outlet } from 'react-router-dom';

function LandingLayout() {
  return (
    <div className="min-h-screen">
      {/* Landing Navbar */}

      <main>
        <Outlet />
      </main>

      {/* Landing Footer */}
    </div>
  );
}

export default LandingLayout;
