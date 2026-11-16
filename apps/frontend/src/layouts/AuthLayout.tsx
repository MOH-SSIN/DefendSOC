
import { Outlet } from "react-router-dom";
import Logo from "@/components/ui/Logo";

export default function AuthLayout()
{
	return (
        <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#0b0f19] px-4 py-8 text-white">

            {/* Background blue glow */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]"
            />

            {/* Main content */}
            <div className="relative z-10 flex w-full max-w-md flex-col gap-8">

                {/* Defend SOC logo */}
                <div className="flex justify-center">
                    <Logo />
                </div>

                {/* Current authentication page */}
                <Outlet />

            </div>
        </main>
    );
}
