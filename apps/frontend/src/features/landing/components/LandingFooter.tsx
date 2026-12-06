import { Link } from "react-router-dom";

import Logo from "@/components/ui/Logo";

export default function LandingFooter()
{
    return (
        <footer className="pb-[50px] pt-[80px]">
            <div className="relative z-10 mx-auto w-full max-w-[1100px] px-6">

                <div className="grid grid-cols-2 gap-[30px] min-[861px]:grid-cols-[1.6fr_1fr_1fr_1fr]">

                    {/* Brand */}
                    <div className="col-span-2 min-[861px]:col-span-1">
                        <a
                            href="#top"
                            aria-label="DefendSOC home"
                            className="inline-flex items-center"
                        >
                            <Logo />
                        </a>

                        <p className="my-[18px] max-w-[340px] text-[15px] text-[#9aa0c3]">
                            DefendSOC brings your security team into one shared
                            console for alerts, incidents and collaboration.
                        </p>

                        {/* Social Links */}
                        <div className="flex gap-3">
                            <a
                                href="https://www.linkedin.com/school/1337-coding-school/?originalSubdomain=ma"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="LinkedIn"
                                className="grid h-[26px] w-[26px] place-items-center rounded-[5px] border border-[#1d3a8a] text-xs text-[#4f8df7] hover:text-white"
                            >
                                in
                            </a>

                            <a
                                href="https://x.com/1337FIL"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="X"
                                className="grid h-[26px] w-[26px] place-items-center rounded-[5px] border border-[#1d3a8a] text-xs text-[#4f8df7] hover:text-white"
                            >
                                X
                            </a>

                            <a
                                href="https://github.com/bchafi/DefendSOC"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="GitHub"
                                className="grid h-[26px] w-[26px] place-items-center rounded-[5px] border border-[#1d3a8a] text-xs text-[#4f8df7] hover:text-white"
                            >
                                G
                            </a>

                            <a
                                href="mailto:contact@1337.ma"
                                aria-label="Email"
                                className="grid h-[26px] w-[26px] place-items-center rounded-[5px] border border-[#1d3a8a] text-xs text-[#4f8df7] hover:text-white"
                            >
                                @
                            </a>
                        </div>
                    </div>

                    {/* Explore */}
                    <div>
                        <h4 className="mb-[22px] text-base font-medium tracking-[0.02em] text-[#e9ecff]">
                            Explore
                        </h4>

                        <ul className="space-y-4 text-[15px] text-[#9aa0c3]">
                            <li>
                                <a href="#solutions" className="hover:text-white">
                                    Solutions
                                </a>
                            </li>
                            <li>
                                <a href="#why" className="hover:text-white">
                                    Why us
                                </a>
                            </li>
                            <li>
                                <a href="#how" className="hover:text-white">
                                    How it works
                                </a>
                            </li>
                        </ul>
                    </div>

                    {/* Account */}
                    <div>
                        <h4 className="mb-[22px] text-base font-medium tracking-[0.02em] text-[#e9ecff]">
                            Account
                        </h4>

                        <ul className="space-y-4 text-[15px] text-[#9aa0c3]">
                            <li>
                                <Link to="/login" className="hover:text-white">
                                    Sign in
                                </Link>
                            </li>
                            <li>
                                <Link to="/signup" className="hover:text-white">
                                    Start free
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Legal */}
                    <div>
                        <h4 className="mb-[22px] text-base font-medium tracking-[0.02em] text-[#e9ecff]">
                            Legal
                        </h4>

                        <ul className="space-y-4 text-[15px] text-[#9aa0c3]">
                            <li>
                                <Link to="/privacy" className="hover:text-white" target="_blank" >
                                    Privacy Policy
                                </Link>
                            </li>
                            <li>
                                <Link to="/terms" className="hover:text-white">
                                    Terms of Service
                                </Link>
                            </li>
                        </ul>
                    </div>

                </div>

                {/* Copyright */}
                <div className="mt-10 border-t border-[#ffffff14] pt-[22px] text-[13px] text-[#6b7194]">
                    © 2026 DefendSOC. All rights reserved.
                </div>

            </div>
        </footer>
    );
}