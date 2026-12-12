import { Link } from "react-router-dom";

export default function HeroSection()
{
    return (
        <section id="top">
            <div className="mx-auto grid w-full max-w-[1100px] grid-cols-1 items-center gap-[30px] px-6 py-[90px] min-[861px]:grid-cols-[1.1fr_1fr]">

                <div>
                    <p className="text-[13px] font-semibold uppercase tracking-[0.28em] text-[#3b6fe0]">
                        Security operations, together
                    </p>

                    <h1 className="mb-[26px] mt-[14px] text-[clamp(38px,5.2vw,58px)] font-bold leading-[1.1] tracking-[-0.01em] text-[#e9ecff]">
                        Defend Every Workspace. Together.
                    </h1>

                    <p className="mb-9 max-w-[470px] text-[17px] text-[#9aa0c3]">
                        Give your security team shared workspaces to monitor
                        alerts, investigate incidents and respond as one,
                        from a single console.
                    </p>

                    <Link
                        to="/signup"
                        className="inline-block rounded-[7px] bg-primary px-7 py-[14px] text-[15px] font-semibold text-text transition-colors hover:bg-primary-hover"
                    >
                        Start free
                    </Link>
                </div>
                {/* Dashboard Preview */}
                <div className="relative mx-auto h-[320px] w-full max-w-[460px]">

                    {/* Background Glow */}
                    <div className="absolute left-1/2 top-1/2 h-64 w-64
                        -translate-x-1/2 -translate-y-1/2 rounded-full
                        bg-blue-600/20 blur-[70px]"
                    />

                    {/* First Image */}
                    <div className="absolute left-0 top-4 z-10 w-[65%]
                        overflow-hidden rounded-xl border border-[#ffffff20]
                        shadow-2xl"
                    >
                        <img
                            src="/Dashboard.png"
                            alt="DefendSOC workspace"
                            className="h-auto w-full"
                            />
                    </div>

                    {/* Second Image */}
                    <div className="absolute bottom-4 right-0 z-20 w-[65%]
                        overflow-hidden rounded-xl border border-[#ffffff20]
                        shadow-2xl"
                        >
                        <img
                            src="/workspace.png"
                            alt="DefendSOC dashboard"
                            className="h-auto w-full"
                        />
                    </div>

                </div>
            </div>
        </section>
    );
}