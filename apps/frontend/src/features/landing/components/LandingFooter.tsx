import { Link } from "react-router-dom";

import Logo from "@/components/ui/Logo";
import { useAuth } from "@/hooks/useAuth";

export default function LandingFooter()
{
    const { user } = useAuth();
    return (
        <footer className="pt-9 pb-6 sm:pt-11">
            <div className="landing-container">

                <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-[minmax(0,1.65fr)_repeat(3,minmax(0,1fr))] lg:gap-8">

                    {/* Brand */}
                    <div className="col-span-full lg:col-span-1">
                        <a
                            href="#top"
                            aria-label="DefendSOC home"
                            className="inline-flex items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-light"
                        >
                            <Logo className="px-0! [&>img]:size-7 [&>span]:inline [&>span]:text-lg" />
                        </a>

                        {/* Social Links */}
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-text-muted">
                            <a
                                href="https://www.linkedin.com/school/1337-coding-school/?originalSubdomain=ma"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="LinkedIn"
                                className="hover:text-white"
                            >
                                LinkedIn
                            </a>

                            <a
                                href="https://x.com/1337FIL"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="X"
                                className="hover:text-white"
                            >
                                X
                            </a>

                            <a
                                href="https://github.com/bchafi/DefendSOC"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="GitHub"
                                className="hover:text-white"
                            >
                                GitHub
                            </a>

                            <a
                                href="mailto:contact@1337.ma"
                                aria-label="Email"
                                className="hover:text-white"
                            >
                                Email
                            </a>
                        </div>
                    </div>

                    {/* Explore */}
                    <div>
                        <h2 className="mb-3 text-sm font-semibold">
                            Explore
                        </h2>

                        <ul className="space-y-2 text-sm text-text-muted">
                            <li>
                                <a href="#how" className="hover:text-white">
                                    How it works
                                </a>
                            </li>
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
                        </ul>
                    </div>

                    {/* Account */}
                    <div>
                        <h2 className="mb-3 text-sm font-semibold">
                            Account
                        </h2>

                        <ul className="space-y-2 text-sm text-text-muted">
                            <li>
                                <Link to={user ? "/workspaces" : "/sign in"} className="hover:text-white">
                                    {user ? "Go to workspaces" : "Sign in"}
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
                        <h2 className="mb-3 text-sm font-semibold">
                            Legal
                        </h2>

                        <ul className="space-y-2 text-sm text-text-muted">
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
                <div className="mt-7 border-t border-border pt-4 text-xs text-text-hint">
                    © 2026 DefendSOC. All rights reserved.
                </div>

            </div>
        </footer>
    );
}
