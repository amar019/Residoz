import React, { useEffect } from "react";
import { SeoHead, SITE_URL } from "../../../components/common/SeoHead";
import { ManagePgHeroSection } from "../components/managePg/ManagePgHeroSection";
import { ProblemSolutionSection } from "../components/managePg/ProblemSolutionSection";
import { FeaturesSection } from "../components/managePg/FeaturesSection";
import { PricingSection } from "../components/managePg/PricingSection";
import { ContactSpecialistSection } from "../components/managePg/ContactSpecialistSection";

const managePgJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Residoz PG Management Software",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  url: `${SITE_URL}/manage-your-pg`,
  description:
    "Smart PG and co-living management software for automated rent collection, room & bed allocation, security deposits, and resident enquiries.",
};

export const ManageYourPgPage: React.FC = () => {
  useEffect(() => {
    document.getElementById("public-scroll-container")?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  return (
    <div className="flex flex-col w-full">
      <SeoHead
        title="Manage Your PG | Residoz - PG & Hostel Management Platform"
        description="Automate PG rent collection, room and bed allocation, security deposits, resident records, and tenant enquiries with Residoz PG Management Software."
        canonicalPath="/manage-your-pg"
        jsonLd={managePgJsonLd}
      />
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

