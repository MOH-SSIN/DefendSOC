
import { Plus } from "lucide-react";

interface InviteButtonProps {
    onClick: () => void;
}

function InviteButton({ onClick }: InviteButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="
                ml-auto inline-flex h-[44px] shrink-0
                cursor-pointer items-center gap-2 rounded-[11px]
                border border-[#6d8cff3a]
                bg-[#3b82f61f] px-5
                text-[14.5px] font-semibold text-[#bcd0ff]
                transition-colors
                hover:border-[#6d8cff66]
                hover:bg-[#3b82f633]
            "
        >
            <Plus size={17} />
            Invite
        </button>
    );
}

export default InviteButton;
