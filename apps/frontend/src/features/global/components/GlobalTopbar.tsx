import GlobalUserSearch from "./GlobalUserSearch";
import ProfileDropdown from "./ProfileDropdown";
import { NotificationBell } from "../notifications/components/NotificationBell";

export default function GlobalTopbar() {
    return (
        <header
            className="
                relative z-20 flex h-[72px] shrink-0 items-center
                gap-[18px] px-8 bg-topbar/80 border-b
                border-border backdrop-blur-xl max-[860px]:px-4
            "
        >
            <GlobalUserSearch />

            <div className="ml-auto flex shrink-0 items-center gap-[14px]">
                <NotificationBell />
                <ProfileDropdown />
            </div>
        </header>
    );
}
