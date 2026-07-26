import Nav from "@/components/marketing/Nav";
import Hero from "@/components/marketing/sections/Hero";
import Marquee from "@/components/marketing/sections/Marquee";
import ProofBar from "@/components/marketing/sections/ProofBar";
import Problem from "@/components/marketing/sections/Problem";
import Transformation from "@/components/marketing/sections/Transformation";
// TEMPORÁRIO: três variantes da dobra — some quando uma for eleita
import {
  HowA,
  HowB,
  HowC,
} from "@/components/marketing/sections/HowItWorksVariants";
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
        <Problem />
        <Transformation />
        <HowA />
        <HowB />
        <HowC />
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
