import { Hero } from "./Hero";
import { HowItWorks } from "./HowItWorks";
import { LanguagesSection } from "./LanguagesSection";
import { WhyVoice } from "./WhyVoice";
import { UseCases } from "./UseCases";

export default function Landing() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <LanguagesSection />
      <WhyVoice />
      <UseCases />
    </>
  );
}
