import Nav from "@/components/marketing/Nav";
import Hero from "@/components/marketing/sections/Hero";
import Marquee from "@/components/marketing/sections/Marquee";
import ProofBar from "@/components/marketing/sections/ProofBar";
// TEMPORÁRIO: duas variantes do gráfico — some quando uma for eleita
import {
  ProblemA,
  ProblemB,
} from "@/components/marketing/sections/ProblemVariants";
import Transformation from "@/components/marketing/sections/Transformation";
import HowItWorks from "@/components/marketing/sections/HowItWorks";
import Results from "@/components/marketing/sections/Results";
import WhyValora from "@/components/marketing/sections/WhyValora";
import ForWhom from "@/components/marketing/sections/ForWhom";
import Testimonials from "@/components/marketing/sections/Testimonials";
import FAQ from "@/components/marketing/sections/FAQ";
import FinalCTA from "@/components/marketing/sections/FinalCTA";
import Footer from "@/components/marketing/sections/Footer";
import ScrollAnimations from "@/components/marketing/ScrollAnimations";
import { WhatsAppFab } from "@/components/marketing/ui";

export default function LandingPage() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <ProofBar />
        <ProblemA />
        <ProblemB />
        <Transformation />
        <HowItWorks />
        <Results />
        <WhyValora />
        <ForWhom />
        <Testimonials />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
      <WhatsAppFab />
      <ScrollAnimations />
    </>
  );
}
