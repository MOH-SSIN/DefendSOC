import { useState } from "react";
import SearchBar from "@/components/ui/SearchBar";
import ProfileDropdown from "./ProfileDropdown";
import { NotificationBell } from "../notifications/components/NotificationBell";
import SearchBar from "@/components/ui/SearchBar";

export default function GlobalTopbar() {
    const [searchQuery, setSearchQuery] = useState("");

    return (
        <header
            className="
                relative z-20 flex h-[72px] shrink-0 items-center
                gap-[18px] px-8 bg-topbar/80 border-b
                border-border backdrop-blur-xl max-[860px]:px-4
            "
        >
            <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search users by email or username"
                aria-label="Search users"
                className="h-[42px] max-w-[420px] flex-1 rounded-[11px] border-border !bg-card px-[14px] focus-within:ring-4 focus-within:ring-primary/20"
            />

            <div className="ml-auto flex shrink-0 items-center gap-[14px]">
                <NotificationBell />
                <ProfileDropdown />
            </div>
        </header>
    );
}
