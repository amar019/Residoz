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
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#DDF5EA] border border-[#087A50]/15 text-[11px] font-bold text-[#124C38] tracking-[0.14em] uppercase mb-3">
            WHY RESIDOZ
          </span>

          <h2 className="text-2xl sm:text-3xl font-black text-[#172923] tracking-tight font-display">
            Why Join Through <span className="text-[#087A50]">Residoz?</span>
          </h2>
          <p className="mt-2 text-sm text-[#64748B] font-medium">
            We bridge prospective residents directly with verified PG owners for a seamless living experience.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
          {benefits.map((b, i) => {
            const Icon = b.icon;
            return (
              <div
                key={i}
                className="bg-[#F8FFFB] p-5 sm:p-6 rounded-[22px] border border-[#E3F2EA] hover:border-[#087A50]/45 hover:bg-white hover:shadow-[0_12px_30px_rgba(8,122,80,0.08)] transition-all duration-200 group"
              >
                <div className="w-12 h-12 rounded-xl bg-[#DDF5EA] text-[#087A50] flex items-center justify-center mb-4 group-hover:bg-[#087A50] group-hover:text-white transition-colors">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#172923] mb-2">
                  {b.title}
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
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
