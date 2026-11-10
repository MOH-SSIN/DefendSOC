import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  MessageSquare,
  Settings,
  LogOut,
} from "lucide-react";

import Logo from "@/components/ui/Logo";
import { useAuth } from "@/hooks/useAuth";

const navigationItems = [
  {
    label: "Workspaces",
    path: "/workspaces",
    icon: LayoutDashboard,
  },
  {
    label: "Direct messages",
    path: "/dm",
    icon: MessageSquare,
  },
];

export default function GlobalSidebar() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside className="relative flex h-screen w-62.5 shrink-0 flex-col overflow-hidden bg-[#070818] border-r border-white/8 px-[14px] py-[22px] max-[860px]:w-[72px] max-[860px]:px-[10px]">
      
      <div className="pointer-events-none absolute -bottom-[120px] -left-[120px] h-[300px] w-[300px] rounded-full bg-[radial-gradient(circle,#6d28d940,#2563eb25_60%,transparent_72%)] blur-[30px]" />

      <NavLink to="/" className="pb-[26px]">
        <Logo />
      </NavLink>

      <nav className="relative grid gap-1" aria-label="Main navigation">
        {navigationItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end
              className={({ isActive }) => 
                `group relative flex items-center gap-3 rounded-[11px] px-3 py-[11px] font-medium transition-colors max-[860px]:justify-center
                ${
                  isActive
                    ? "bg-gradient-to-r from-[#3b82f633] to-[#8b5cf61a] text-white shadow-[inset_0_0_0_1px_#6d8cff33,0_10px_30px_#3b82f61f] before:absolute before:-left-[14px] before:top-[9px] before:bottom-[9px] before:w-[3px] before:rounded-full before:bg-[#3b82f6] before:shadow-[0_0_12px_#3b82f6]"
                    : "text-[#9aa0c3] hover:bg-white/[0.04] hover:text-white"
                }`
              }
            >
              <Icon
                size={20}
                className="shrink-0 transition-colors group-hover:text-white" 
              />
              <span className="max-[860px]:hidden">
                {item.label}
              </span>
            </NavLink>
          )
        })}
      </nav>

      <div className="relative mt-auto grid gap-1 border-t border-white/[0.08] pt-[14px]">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-[11px] px-3 py-[11px] font-medium transition-colors max-[860px]:justify-center
            ${
              isActive
              ? "bg-white/[0.06] text-white"
              : "text-[#9aa0c3] hover:bg-white/[0.04] hover:text-white"
            }`
          }
        >
          <Settings size={20} />
          <span className="max-[860px]:hidden">Settings</span>
        </NavLink>

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-[11px] px-3 py-[11px] text-left font-medium text-[#9aa0c3] transition-colors hover:bg-white/[0.04] hover:text-[#ff7b88] max-[860px]:justify-center"
        >
          <LogOut size={20}/>
          <span className="max-[860px]:hidden">Log out</span>
        </button>
      </div>
    </aside>
  );
}
