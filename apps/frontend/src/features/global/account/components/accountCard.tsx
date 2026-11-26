import type { ReactNode } from "react";

interface AccountCardProps
{
    title: string;
    children: ReactNode;
}

function AccountCard({
    title,
    children,
}: AccountCardProps)
{
    return (
        <section className="w-full rounded-[20px] border border-gray-700 bg-[#111827] p-[30px]">
            <h2 className="mb-2 text-xl font-semibold text-white">
                {title}
            </h2>

            {children}
        </section>
    );
}

export default AccountCard;