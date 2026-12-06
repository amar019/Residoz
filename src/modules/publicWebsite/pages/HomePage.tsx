import React from "react";
import { HeroSearchSection } from "../components/home/HeroSearchSection";
import { FeaturedPgsSection } from "../components/home/FeaturedPgsSection";
import { HowItWorksSection } from "../components/home/HowItWorksSection";
import { WhyChooseUsSection } from "../components/home/WhyChooseUsSection";
import { ResidentReviewsSection } from "../components/home/ResidentReviewsSection";
import { MobileAppPromoSection } from "../components/home/MobileAppPromoSection";

export const HomePage: React.FC = () => {
  return (
    <div className="flex flex-col w-full">
      <HeroSearchSection />
      <FeaturedPgsSection />
      <HowItWorksSection />
      <ResidentReviewsSection />
      <WhyChooseUsSection />
      <MobileAppPromoSection />
    </div>
  );
};

export default HomePage;
