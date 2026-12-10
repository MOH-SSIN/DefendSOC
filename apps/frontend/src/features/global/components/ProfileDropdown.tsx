import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Avatar from "@/components/ui/Avatar";
import {
	UserRound,
	LogOut,
	ChevronDown,
} from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { showToast } from "@/components/ui/toast";

export default function ProfileDropdown() {
	const [isOpen, setIsOpen] = useState(false);
	const dropdownRef = useRef<HTMLDivElement>(null);

	const navigate = useNavigate();
	const { user, logout } = useAuth();

	useEffect(() => {
		function handleClickOutside(event: MouseEvent) {
			if (
				dropdownRef.current &&
				!dropdownRef.current.contains(event.target as Node)
			) {
				setIsOpen(false);
			}
		}

		function handleEscape(event: KeyboardEvent) {
			if (event.key === "Escape") {
				setIsOpen(false);
			}
		}

		document.addEventListener("mousedown", handleClickOutside);
		document.addEventListener("keydown", handleEscape);

		return () => {
			document.removeEventListener("mousedown", handleClickOutside);
			document.removeEventListener("keydown", handleEscape);
		};
	}, []);

	const handleLogout = async () => {
		setIsOpen(false);
		try {
			await logout();
			navigate("/login");
		} catch {
			showToast.error("Logout failed. Please try again.");
		}
	};

	return (
		<div ref={dropdownRef} className="relative">

			{/* Profile button */}
			<button
				type="button"
				onClick={() => setIsOpen((previous) => !previous)}
				aria-label="Profile menu"
				aria-haspopup="menu"
				aria-expanded={isOpen}
				className="
                    flex items-center gap-[10px] rounded-full
                    border border-border bg-card
                    py-1 pl-1 pr-3 transition-colors
                    hover:border-white/20 max-[860px]:pr-1
                "
			>
				<Avatar size="sm" />

        <span className="text-sm font-semibold max-[860px]:hidden">
          {user?.username}
        </span>

				<ChevronDown
					size={16}
					className={`text-text-muted transition-transform max-[860px]:hidden ${
						isOpen ? "rotate-180" : ""
					}`}
				/>
			</button>

      {/* Dropdown menu */}
      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[210px] rounded-[14px] border border-white/[0.12] bg-[#0d0f2b] p-[6px] shadow-[0_24px_60px_#02030fcc]"
        >
          <p className="px-3 pb-[6px] pt-2 text-xs text-[#9aa0c3]">
            Signed in as {user?.username}
          </p>

          <Link
            to="/profile"
            role="menuitem"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-[11px] rounded-[9px] px-3 py-[10px] text-sm text-[#c4c9ec] hover:bg-white/[0.05] hover:text-white"
          >
            <UserRound size={18} />
            My profile
          </Link>

					<div className="my-[6px] border-t border-border" />

					<button
						type="button"
						role="menuitem"
						onClick={handleLogout}
						className="
                            flex w-full items-center gap-[11px] rounded-[9px]
                            px-3 py-[10px] text-left text-sm text-text-muted
                            hover:bg-white/[0.05] hover:text-danger-text
                        "
					>
						<LogOut size={18} />
						Log out
					</button>
				</div>
			)}
		</div>
	);
}