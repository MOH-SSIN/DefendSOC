import LandingNavbar from "../components/LandingNavbar";
import HeroSection from "../components/HeroSection";
import LandingFooter from "../components/LandingFooter";

export default function LandingPage()
{
    return (
        <div className="min-h-screen overflow-x-clip bg-[#050514] text-[#e9ecff]">

            <LandingNavbar />

            <main>
                <HeroSection />

                {/* Les autres sections seront ajoutees ici */}
            </main>

            <LandingFooter />

        </div>
    );
}