import LandingNavbar from "../components/LandingNavbar";
import HeroSection from "../components/HeroSection";
import SolutionsSection from "../components/SolutionsSection";
import WhyUsSection from "../components/WhyUsSection";
import JourneySection from "../components/JourneySection";
import LandingFooter from "../components/LandingFooter";

export default function LandingPage()
{
    return (
        <div className="min-h-screen overflow-x-clip bg-[#050514] text-[#e9ecff]">

            <LandingNavbar />

            <main>
                <HeroSection />
                <SolutionsSection />
                <WhyUsSection />
                <JourneySection />
            </main>

            <LandingFooter />

        </div>
    );
}