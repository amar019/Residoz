import React from "react";
import { HeroSearchSection } from "../components/home/HeroSearchSection";
import { FeaturedPgsSection } from "../components/home/FeaturedPgsSection";
import { HowItWorksSection } from "../components/home/HowItWorksSection";
import { QuickCodeLookupCta } from "../components/home/QuickCodeLookupCta";
import { WhyChooseUsSection } from "../components/home/WhyChooseUsSection";

export const HomePage: React.FC = () => {
  return (
    <div className="flex flex-col w-full">
      <HeroSearchSection />
      <FeaturedPgsSection />
      <HowItWorksSection />
      <WhyChooseUsSection />
      <QuickCodeLookupCta />
    </div>
  );
};

export default HomePage;
