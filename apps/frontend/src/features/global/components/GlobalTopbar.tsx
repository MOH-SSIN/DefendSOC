import { Search } from "lucide-react";
import ProfileDropdown from "./ProfileDropdown";
import { NotificationBell } from "../notifications/components/NotificationBell";
import SearchBar from "@/components/ui/SearchBar";

export default function GlobalTopbar() {
  return (
    <header className="
		relative z-20 flex h-18 shrink-0 items-center
		gap-4.5 px-8 bg-[#050514]/80 border-b
		border-white/8 backdrop-blur-xl max-[860px]:px-4
	">
      <div className="relative w-full max-w-105 flex-1 ">
        <Search
          size={18}
          className="
			pointer-events-none absolute left-3.5
			top-1/2 -translate-y-1/2 text-[#6b73a8]
		  "
        />
        <SearchBar
          value=""
          onChange={() => {}}
          placeholder="Search..."
          className="max-w-105"
        />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-[14px]">
        <NotificationBell />
        <ProfileDropdown />
      </div>
    </header>
  );
}
