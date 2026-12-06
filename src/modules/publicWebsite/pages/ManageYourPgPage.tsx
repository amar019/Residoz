import React, { useEffect } from "react";
import { ManagePgHeroSection } from "../components/managePg/ManagePgHeroSection";
import { ProblemSolutionSection } from "../components/managePg/ProblemSolutionSection";
import { FeaturesSection } from "../components/managePg/FeaturesSection";
import { PricingSection } from "../components/managePg/PricingSection";
import { ContactSpecialistSection } from "../components/managePg/ContactSpecialistSection";

export const ManageYourPgPage: React.FC = () => {
  useEffect(() => {
    document.getElementById("public-scroll-container")?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    document.title = "Manage Your PG | Residoz - Smart PG Management Software";
  }, []);

  return (
    <div className="flex flex-col w-full">
      {/* Hero Section */}
      <ManagePgHeroSection />

      {/* Problem & Solution Comparison Section */}
      <ProblemSolutionSection />

      {/* Core Features Grid Section (with id="features" anchor) */}
      <FeaturesSection />

      {/* Transparent Pricing Section */}
      <PricingSection />

      {/* Talk to a PG Specialist & Demo Request Section */}
      <ContactSpecialistSection />
    </div>
  );
};

export default ManageYourPgPage;

