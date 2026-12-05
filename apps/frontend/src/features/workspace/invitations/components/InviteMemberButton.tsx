
import { Plus } from "lucide-react";
import Button from "@/components/ui/Button";

interface InviteButtonProps {
    onClick: () => void;
}

function InviteButton({ onClick }: InviteButtonProps) {
    return (
        <Button
            onClick={onClick}
            className="ml-auto h-11 shrink-0 px-5"
        >
            <Plus size={17} aria-hidden="true" />
            Invite
        </Button>
    );
}

export default InviteButton;
