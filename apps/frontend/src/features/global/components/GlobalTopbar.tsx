import { Bell, Search } from "lucide-react";

import ProfileDropdown from "./ProfileDropdown";

export default function GlobalTopbar() {
  return (
    <header className="
		relative z-20 flex h-[72px] shrink-0 items-center
		gap-[18px] px-8 bg-[#050514]/80 border-b
		border-white/[0.08] backdrop-blur-xl max-[860px]:px-4
	">
      <div className="relative w-full max-w-[420px] flex-1 ">
        <Search 
          size={18}
          className="
			pointer-events-none absolute left-[14px]
			top-1/2 -translate-y-1/2 text-[#6b73a8]
		  "
        />
        <input 
          type="search"
          placeholder="Search users by email or username"
          aria-label="Search users"
          className="
			h-[42px] w-full rounded-[11px] border border-white/[0.08]
			bg-[#0b0c24] py-2 pl-[42px] pr-[14px] text-sm text-[#e9ecff]
			outline-none transition placeholder:text-[#5d6390]
			focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/20
		  "
        />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-[14px]">
        <button
          type="button"
          className="
			relative grid h-[42px] w-[42px] place-items-center
			rounded-[11px] border border-white/[0.08] bg-[#0b0c24]
			text-[#9aa0c3] transition-colors hover:border-white/20 hover:text-white
		  "
        >
          <Bell size={20}/>
          <span className="
			absolute right-[9px] top-[8px] h-2 w-2 rounded-full
			border-2 border-[#0b0c24] bg-[#ffa62b] shadow-[0_0_8px_#ffa62b]
		  "></span>
        </button>
        <ProfileDropdown />
      </div>
    </header>
  );
}
