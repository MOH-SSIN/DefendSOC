import { Link } from "react-router-dom";
import Logo from "@/components/ui/Logo";
import { useAuth } from "@/hooks/useAuth";

const sections = [
    { href: "#how", label: "How it works" },
    { href: "#solutions", label: "Solutions" },
    { href: "#why", label: "Why us" },
];

const navLinkClass = "inline-flex min-h-10 items-center rounded-sm text-sm font-medium transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-light";

export default function LandingNavbar() {
    const { user } = useAuth();
    return (
        <header className="sticky top-0 z-50 border-b border-border bg-page/95 backdrop-blur-md">
            <div className="landing-container grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[4rem_auto] items-center gap-x-3 lg:grid-cols-[1fr_auto_1fr] lg:grid-rows-[4.25rem]">
                <a
                    href="#top"
                    aria-label="DefendSOC home"
                    className="w-fit rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-light"
                >
                    <Logo className="px-0! [&>img]:size-7 [&>span]:inline [&>span]:text-lg sm:[&>img]:size-8 sm:[&>span]:text-xl" />
                </a>

                <nav
                    aria-label="Main navigation"
                    className="col-span-2 row-start-2 flex items-center justify-between gap-4 border-t border-border text-text-muted lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:justify-center lg:gap-8 lg:border-0"
                >
                    {sections.map(({ href, label }) => (
                        <a key={href} href={href} className={navLinkClass}>{label}</a>
                    ))}
                </nav>

                <div className="col-start-2 row-start-1 flex items-center gap-3 sm:gap-5 lg:col-start-3 lg:justify-self-end">
                    <Link
                        to={user ? "/workspaces" : "/login"}
                        className={`${navLinkClass} whitespace-nowrap text-text-secondary`}
                    >
                        {user ? "Go to workspaces" : "Sign in"}
                    </Link>
                    <Link
                        to="/signup"
                        className="inline-flex min-h-10 items-center rounded-lg border border-primary/30 bg-primary/10 px-3 text-sm font-semibold whitespace-nowrap text-primary-pale transition-colors hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-light sm:px-4"
                    >
                        Start free
                    </Link>
                </div>
            </div>
        </header>
    );
}
