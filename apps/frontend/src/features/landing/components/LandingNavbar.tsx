import { Link } from "react-router-dom";

import Logo from "@/components/ui/Logo";

export default function LandingNavbar()
{
    return (
        <header className="sticky top-0 z-50 bg-[#050514cc] backdrop-blur-[10px]">
            <div className="mx-auto flex h-[84px] w-full max-w-[1100px] items-center justify-between px-6">

                {/* Logo */}
                <a
                    href="#top"
                    aria-label="DefendSOC home"
                    className="shrink-0"
                >
                    <Logo />
                </a>

                {/* Navigation */}
                <nav className="hidden items-center gap-[46px] text-[15px] text-[#9aa0c3] min-[861px]:flex">
                    <a href="#solutions" className="transition-colors hover:text-white">
                        Solutions
                    </a>

                    <a href="#why" className="transition-colors hover:text-white">
                        Why us
                    </a>

                    <a href="#help" className="transition-colors hover:text-white">
                        How we help
                    </a>

                    <a href="#how" className="transition-colors hover:text-white">
                        How it works
                    </a>
                </nav>

                {/* Account Actions */}
                <div className="flex shrink-0 items-center gap-[22px]">
                    <Link
                        to="/login"
                        className="hidden text-[15px] font-semibold text-[#e9ecff] transition-colors hover:text-blue-500 min-[861px]:inline-block"
                    >
                        Sign in
                    </Link>

                    <Link
                        to="/signup"
                        className="rounded-[7px] border border-[#ffffff14] bg-[#06061a] px-[26px] py-[13px] text-[15px] font-semibold text-white transition-colors hover:bg-[#111833]"
                    >
                        Start free
                    </Link>
                </div>

            </div>
        </header>
    );
}