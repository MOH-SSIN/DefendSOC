import { Plus } from "lucide-react";

interface AddWorkspaceCardProps {
    onClick: () => void;
}

function AddWorkspaceCard({ onClick }: AddWorkspaceCardProps) {
    return (
        <button
        type="button"
            onClick={onClick}
            className="
                group flex min-h-[230px] flex-col items-center justify-center gap-3.5
                rounded-[18px] border-2 border-dashed border-[#3a4a8c]
                bg-transparent p-[22px] text-center text-[#9aa0c3]
                outline-none transition-all duration-200
                hover:border-[#6d8cff]
                hover:bg-[linear-gradient(160deg,rgba(59,130,246,0.12),rgba(139,92,246,0.10))]
                hover:text-[#cfe0ff]
                focus-visible:border-[#6d8cff] focus-visible:ring-2 focus-visible:ring-[#3b82f6]/40
            "
        >
            <span
                className="
                    grid h-[54px] w-[54px] place-items-center rounded-full
                    border border-white/[0.12] bg-[#141a45] text-[#8fb4ff]
                    transition-all duration-200
                    group-hover:border-transparent
                    group-hover:bg-[linear-gradient(135deg,#3b82f6,#6d4df0)]
                    group-hover:text-white
                    group-hover:shadow-[0_10px_30px_rgba(59,130,246,0.47)]
                "
            >
                <Plus size={24} />
            </span>

            <span className="text-base font-semibold text-[#e9ecff]">
                Create New Workspace
            </span>

            <span className="text-[13px]">Start a fresh environment</span>
        </button>
    );
}

export default AddWorkspaceCard;