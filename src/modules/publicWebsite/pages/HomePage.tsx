import React from "react";
import { SeoHead, SITE_URL } from "../../../components/common/SeoHead";
import { HeroSearchSection } from "../components/home/HeroSearchSection";
import { FeaturedPgsSection } from "../components/home/FeaturedPgsSection";
import { HowItWorksSection } from "../components/home/HowItWorksSection";
import { WhyChooseUsSection } from "../components/home/WhyChooseUsSection";
// import { ResidentReviewsSection } from "../components/home/ResidentReviewsSection";
import { MobileAppPromoSection } from "../components/home/MobileAppPromoSection";

const homeJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Residoz",
    url: SITE_URL,
    logo: `${SITE_URL}/favicon.svg`,
    description:
      "Residoz is a PG and co-living discovery platform and property management software in India.",
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Residoz",
    url: SITE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/explore?search={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  },
];

export const HomePage: React.FC = () => {
  return (
    <div className="flex flex-col w-full">
      <SeoHead
        title="Residoz - PG & Hostel Management Platform"
        description="Find verified Boys, Girls, and Co-Living PGs across India with transparent rent and real-time bed availability, or manage your PG property effortlessly with Residoz."
        canonicalPath="/"
        jsonLd={homeJsonLd}
      />
      <HeroSearchSection />
      <FeaturedPgsSection />
      <HowItWorksSection />
      <WhyChooseUsSection />
      {/* <ResidentReviewsSection /> */}

      <MobileAppPromoSection />
    </div>
  );
};

export default HomePage;
