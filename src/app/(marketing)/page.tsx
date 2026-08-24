import Nav from "@/components/marketing/Nav";
import Hero from "@/components/marketing/sections/Hero";
import Marquee from "@/components/marketing/sections/Marquee";
import ProofBar from "@/components/marketing/sections/ProofBar";
import Problem from "@/components/marketing/sections/Problem";
import Transformation from "@/components/marketing/sections/Transformation";
import HowItWorks from "@/components/marketing/sections/HowItWorks";
import Results from "@/components/marketing/sections/Results";
import WhyYield from "@/components/marketing/sections/WhyYield";
import FAQ from "@/components/marketing/sections/FAQ";
import FinalCTA from "@/components/marketing/sections/FinalCTA";
import Footer from "@/components/marketing/sections/Footer";
import ScrollAnimations from "@/components/marketing/ScrollAnimations";
import { LeadModalProvider } from "@/components/marketing/LeadModal";
import { FloatingCta } from "@/components/marketing/ui";

export default function LandingPage() {
  return (
    // envolve a página inteira: qualquer CTA abre o mesmo popup
    <LeadModalProvider>
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <ProofBar />
        <Problem />
        <Transformation />
        <HowItWorks />
        <Results />
        <WhyYield />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
      <FloatingCta />
      <ScrollAnimations />
    </LeadModalProvider>
  );
}
