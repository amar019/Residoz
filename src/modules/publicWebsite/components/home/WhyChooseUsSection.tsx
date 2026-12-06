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
    <section className="py-12 sm:py-16 bg-white border-b border-[#D9DED7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">

          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight font-display">
            Why Join Through Residoz?
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            We bridge prospective residents directly with verified PG owners for a seamless living experience.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
          {benefits.map((b, i) => {
            const Icon = b.icon;
            return (
              <div
                key={i}
                className="bg-[#FDFCF8] p-5 sm:p-6 rounded-2xl border border-[#D9DED7] hover:border-[#28513D]/40 hover:bg-[#F5F1E8]/30 transition-all duration-200 group"
              >
                <div className="w-12 h-12 rounded-xl bg-[#28513D]/10 text-[#28513D] flex items-center justify-center mb-4 group-hover:bg-[#28513D] group-hover:text-white transition-colors">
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
