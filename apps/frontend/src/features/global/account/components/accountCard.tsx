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
        <section className="relative isolate w-full overflow-hidden rounded-[20px] border border-[#ffffff1c] bg-[linear-gradient(160deg,#ffffff0b,#ffffff03),#111833] p-[30px] shadow-[0_18px_50px_#02030f80]">

            {/* Background glow */}
            <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-[radial-gradient(circle,#7c3aed,transparent_70%)] opacity-[0.22] blur-[26px]" />

            <div className="relative z-10">
                <h2 className="mb-2 text-xl font-semibold tracking-tight text-[#e9ecff]">
                    {title}
                </h2>

                {children}
            </div>

        </section>
    );
}

export default AccountCard;