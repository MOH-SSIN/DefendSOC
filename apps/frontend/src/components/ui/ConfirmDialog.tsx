
import { AlertTriangle, X } from "lucide-react";

interface ConfirmDialogProps {
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    loading?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

function ConfirmDialog({
    isOpen,
    title,
    message,
    confirmText = "Delete",
    cancelText = "Cancel",
    loading = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    if (!isOpen) {
        return null;
    }

    return (
        <div
            className="
                fixed inset-0 z-50 flex items-center justify-center
                bg-black/70 p-4 backdrop-blur-sm
            "
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !loading) {
                    onCancel();
                }
            }}
        >
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-dialog-title"
                aria-describedby="confirm-dialog-message"
                className="
                    w-full max-w-[420px] rounded-2xl
                    border border-white/[0.08] bg-[#0b0c24]
                    p-6 shadow-2xl
                "
            >
                {/* Header */}
                <div className="mb-5 flex items-start justify-between">
                    <div className="flex items-center gap-3">
                        <div className="
                            flex h-11 w-11 items-center justify-center
                            rounded-xl border border-[#ff4d5e]/20
                            bg-[#ff4d5e]/10 text-[#ff7b88]
                        ">
                            <AlertTriangle size={21} />
                        </div>

                        <h2
                            id="confirm-dialog-title"
                            className="text-lg font-semibold text-white"
                        >
                            {title}
                        </h2>
                    </div>

                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                        aria-label="Close dialog"
                        className="
                            rounded-lg p-2 text-[#9aa0c3]
                            transition hover:bg-white/[0.06]
                            hover:text-white disabled:opacity-50
                        "
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Message */}
                <p
                    id="confirm-dialog-message"
                    className="mb-7 text-sm leading-relaxed text-[#9aa0c3]"
                >
                    {message}
                </p>

                {/* Actions */}
                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                        className="
                            rounded-lg border border-white/[0.08]
                            bg-white/[0.04] px-4 py-2.5
                            text-sm font-medium text-[#c2c8e0]
                            transition hover:bg-white/[0.08]
                            disabled:opacity-50
                        "
                    >
                        {cancelText}
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className="
                            rounded-lg bg-[#ef4444] px-4 py-2.5
                            text-sm font-semibold text-white
                            transition hover:bg-[#dc2626]
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                    >
                        {loading ? "Please wait..." : confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ConfirmDialog;
