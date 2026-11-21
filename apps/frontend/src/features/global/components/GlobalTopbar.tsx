import { useState } from "react";
import { Bell } from "lucide-react";

import SearchBar from "@/components/ui/SearchBar";
import ProfileDropdown from "./ProfileDropdown";
import { NotificationBell } from "../notifications/components/NotificationBell";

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
        <input
          type="search"
          placeholder="Search users by email or username"
          aria-label="Search users"
          className="
			h-10.5 w-full rounded-[11px] border border-white/8
			bg-[#0b0c24] py-2 pl-[42px] pr-[14px] text-sm text-[#e9ecff]
			outline-none transition placeholder:text-[#5d6390]
			focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/20
		  "
        />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-[14px]">
        <NotificationBell />
        <ProfileDropdown />
      </div>
    </header>
  );
}
