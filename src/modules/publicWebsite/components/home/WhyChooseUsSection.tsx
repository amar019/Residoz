import React from "react";
import {
  ShieldCheck,
  BadgeIndianRupee,
  Clock,
  Users,
} from "lucide-react";

export const WhyChooseUsSection: React.FC = () => {
  const benefits = [
    {
      icon: ShieldCheck,
      title: "100% Verified Properties",
      desc: "Every PG and co-living home is inspected with genuine room photos and real address details.",
    },
    {
      icon: BadgeIndianRupee,
      title: "Zero Brokerage & Hidden Fees",
      desc: "Transparent monthly rents and clear security deposits directly from registered PG operators.",
    },
    {
      icon: Clock,
      title: "Instant Bed Availability",
      desc: "Live occupancy statuses so you know exactly which single, double, or triple beds are ready.",
    },
    {
      icon: Users,
      title: "Community & Amenities",
      desc: "High-speed Wi-Fi, 3x meals, daily housekeeping, power backup, and modern resident lounges.",
    },
  ];

  return (
    <section className="py-16 bg-white border-b border-[#E8E0D8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">

          <h2 className="text-3xl font-black text-gray-900 tracking-tight font-display">
            Why Join Through Residoz?
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            We bridge prospective residents directly with verified PG owners for a seamless living experience.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {benefits.map((b, i) => {
            const Icon = b.icon;
            return (
              <div
                key={i}
                className="bg-[#FAFAF8] p-6 rounded-2xl border border-[#E8E0D8] hover:border-[#285F49]/40 hover:bg-[#F7EEE5]/30 transition-all duration-200 group"
              >
                <div className="w-12 h-12 rounded-xl bg-[#285F49]/10 text-[#285F49] flex items-center justify-center mb-4 group-hover:bg-[#285F49] group-hover:text-white transition-colors">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-gray-900 mb-2">
                  {b.title}
                </h3>
                <p className="text-xs text-gray-600 leading-relaxed">
                  {b.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
