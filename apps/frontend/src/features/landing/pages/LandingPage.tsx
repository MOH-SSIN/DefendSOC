import LandingNavbar from "../components/LandingNavbar";
import HeroSection from "../components/HeroSection";
import SolutionsSection from "../components/SolutionsSection";
import WhyUsSection from "../components/WhyUsSection";
import JourneySection from "../components/JourneySection";
import LandingFooter from "../components/LandingFooter";
import "./landing.css";

export default function LandingPage() {
    return (
        <div id="top" className="landing-page min-h-screen bg-page text-text">
            <LandingNavbar />
            <main>
                <HeroSection />
                <JourneySection />
                <SolutionsSection />
                <WhyUsSection />
            </main>
            <LandingFooter />
        </div>
    );
}
