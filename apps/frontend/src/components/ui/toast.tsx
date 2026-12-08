import toast from "react-hot-toast";

import { SESSION_EXPIRED_MESSAGE } from "@/lib/api";

const toastOptions =
{
    duration: 4000,
    className: "!bg-card !text-text !border !border-border",
};

export const showToast = {
    success: (message: string) =>
        toast.success(message, toastOptions),

    error: (message: string, id?: string) =>
        toast.error(message, {
            ...toastOptions,
            id: message === SESSION_EXPIRED_MESSAGE ? message : id ?? message,
        }),
};
