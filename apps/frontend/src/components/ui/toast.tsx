import toast from "react-hot-toast";

const toastOptions =
{
    duration: 4000,
    className: "!bg-[#111827] !text-white !border !border-[#374151]",
};

export const showToast = {
    success: (message: string) =>
        toast.success(message, toastOptions),

    error: (message: string) =>
        toast.error(message, toastOptions),

    loading: (message: string) =>
        toast.loading(message, toastOptions),

    //autre chose ... 
};