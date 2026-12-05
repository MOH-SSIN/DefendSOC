import toast from "react-hot-toast";

const toastOptions =
{
    duration: 4000,
    className: "!bg-card !text-text !border !border-border",
};

export const showToast = {
    success: (message: string) =>
        toast.success(message, toastOptions),

    error: (message: string, id?: string) =>
        toast.error(message, { ...toastOptions, id }),

    loading: (message: string) =>
        toast.loading(message, toastOptions),
};
