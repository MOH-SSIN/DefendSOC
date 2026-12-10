import { useState } from "react";
import SearchBar from "@/components/ui/SearchBar";
import ProfileDropdown from "./ProfileDropdown";
import { NotificationBell } from "../notifications/components/NotificationBell";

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
                className="max-w-[420px] flex-1 !bg-card px-[14px]"
            />

            <div className="ml-auto flex shrink-0 items-center gap-[14px]">
                <NotificationBell />
                <ProfileDropdown />
            </div>
        </header>
    );
}
