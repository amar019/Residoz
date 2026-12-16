import React from "react";
import { Link } from "react-router-dom";
import {
  Smartphone,
  Monitor,
  Globe,
  ArrowRight,
} from "lucide-react";
import mobileAppMockupImg from "../../../../assets/residoz_mobile_app_mockup.jpg";
import webDashboardMockupImg from "../../../../assets/residoz_web_dashboard_mockup.jpg";
import pgDiscoveryMockupImg from "../../../../assets/residoz_pg_discovery_mockup.jpg";

export const FeaturesSection: React.FC = () => {
  const platformPillars = [
    {
      badge: "Android App",
      badgeStyle: "bg-emerald-50 text-[#28513D] border-emerald-200/80",
      icon: Smartphone,
      title: "Residoz Mobile App",
      storeNotice: "Available on Google Play Store",
      image: mobileAppMockupImg,
      imageAlt: "Residoz PG Management Mobile App",
      description:
        "Manage daily PG operations right from your phone. Check bed vacancies, log rent payments at the gate, and receive instant resident notifications.",
      bulletPoints: [
        "Instant rent collection logging (Cash/UPI)",
        "Check vacant bed status at a glance",
        "On-the-spot resident check-in & KYC",
      ],
      ctaText: "Google Play Store",
      isPrimary: false,
    },
    {
      badge: "Desktop & Laptop",
      badgeStyle: "bg-[#EAF3EE] text-[#28513D] border-[#28513D]/20",
      icon: Monitor,
      title: "Powerful Web Dashboard",
      storeNotice: "Cloud-Based • Instant Access",
      image: webDashboardMockupImg,
      imageAlt: "Residoz PG Management Web Dashboard",
      description:
        "Full-screen command center for complete property operations. Deep floor mapping, comprehensive accounting ledgers, and multi-branch management.",
      bulletPoints: [
        "Interactive room & bed layout matrix",
        "Automated rent dues & deposit ledger",
        "Multi-property occupancy & revenue reports",
      ],
      ctaText: "Open Web Dashboard",
      isPrimary: true,
    },
    {
      badge: "100% Free Promotion",
      badgeStyle: "bg-amber-50 text-amber-900 border-amber-200/80",
      icon: Globe,
      title: "Free PG Promotion",
      storeNotice: "Zero Commission • Direct Leads",
      image: pgDiscoveryMockupImg,
      imageAlt: "Residoz PG Listing Discovery Platform",
      description:
        "Your PG is automatically showcased to thousands of students and working professionals browsing the Residoz consumer website and mobile app.",
      bulletPoints: [
        "Free listing on website & resident app",
        "Direct prospective resident enquiries",
        "Zero broker commissions or hidden fees",
      ],
      ctaText: "List Your PG for Free",
      isPrimary: false,
    },
  ];

  return (
    <section
      id="features"
      className="scroll-mt-20 pt-16 sm:pt-24 lg:pt-28 pb-12 sm:pb-20 lg:pb-24 bg-[#F5F1E8] border-b border-[#D9DED7] relative overflow-hidden"
    >
      {/* Top Wave: Seamless organic transition from White to Warm Cream */}
      <div className="absolute top-0 left-0 right-0 w-full overflow-hidden leading-none pointer-events-none -mt-px z-10">
        <svg
          viewBox="0 0 1440 50"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-8 sm:h-10 md:h-12 lg:h-14 block"
          preserveAspectRatio="none"
        >
          <path
            d="M0,24.00 C6.86,25.08 27.43,31.43 41.14,30.49 C54.86,29.55 68.57,20.80 82.29,18.37 C96.00,15.94 109.71,14.04 123.43,15.92 C137.14,17.80 150.86,29.36 164.57,29.66 C178.29,29.96 192.00,20.05 205.71,17.70 C219.43,15.34 233.14,13.57 246.86,15.55 C260.57,17.53 274.29,29.00 288.00,29.59 C301.71,30.18 315.43,21.27 329.14,19.09 C342.86,16.91 356.57,14.79 370.29,16.51 C384.00,18.23 397.71,29.59 411.43,29.41 C425.14,29.22 438.86,17.03 452.57,15.40 C466.29,13.77 480.00,17.32 493.71,19.62 C507.43,21.92 521.14,30.09 534.86,29.18 C548.57,28.27 562.29,14.17 576.00,14.15 C589.71,14.13 603.43,28.25 617.14,29.07 C630.86,29.90 644.57,21.67 658.29,19.10 C672.00,16.53 685.71,12.03 699.43,13.65 C713.14,15.27 726.86,26.97 740.57,28.81 C754.29,30.66 768.00,27.49 781.71,24.74 C795.43,21.98 809.14,13.44 822.86,12.26 C836.57,11.08 850.29,14.55 864.00,17.64 C877.71,20.72 891.43,29.18 905.14,30.76 C918.86,32.33 932.57,30.03 946.29,27.10 C960.00,24.17 973.71,14.81 987.43,13.16 C1001.14,11.51 1014.86,14.27 1028.57,17.22 C1042.29,20.17 1056.00,29.68 1069.71,30.88 C1083.43,32.08 1097.14,27.53 1110.86,24.41 C1124.57,21.29 1138.29,12.43 1152.00,12.16 C1165.71,11.89 1179.43,19.53 1193.14,22.78 C1206.86,26.03 1220.57,32.28 1234.29,31.68 C1248.00,31.08 1261.71,22.28 1275.43,19.19 C1289.14,16.10 1302.86,11.77 1316.57,13.16 C1330.29,14.54 1344.00,24.69 1357.71,27.50 C1371.43,30.31 1385.14,30.61 1398.86,30.02 C1412.57,29.44 1433.14,24.99 1440.00,23.99 L1440,0 L0,0 Z"
            fill="#FFFFFF"
          />
        </svg>
      </div>
      {/* Subtle Background Geometric Curve for Depth */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <svg
          className="absolute inset-0 w-full h-full opacity-40"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
        >
          <ellipse
            cx="50%"
            cy="0%"
            rx="700"
            ry="260"
            stroke="#28513D"
            strokeOpacity="0.06"
            strokeWidth="1.2"
            fill="none"
          />
        </svg>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* ================= 1. SECTION HEADER ================= */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-16">
          <h2 className="text-2xl sm:text-4xl lg:text-[42px] font-black text-[#17251D] tracking-tight font-display leading-[1.15]">
            Web Dashboard, Mobile App & Free Property Listings.
          </h2>
        </div>

        {/* ================= 2. THE 3 PLATFORM PILLARS ================= */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch">
          {platformPillars.map((p, idx) => {
            const Icon = p.icon;
            return (
              <div
                key={idx}
                className={`rounded-[24px] sm:rounded-[32px] p-5 sm:p-8 lg:p-9 flex flex-col justify-between transition-all duration-300 group ${p.isPrimary
                  ? "bg-white border-2 border-[#28513D] shadow-xl shadow-[#28513D]/8 relative md:-translate-y-1 hover:shadow-2xl hover:-translate-y-2"
                  : "bg-white border border-[#D9DED7] shadow-xs hover:shadow-xl hover:border-[#28513D]/40 hover:-translate-y-1.5"
                  }`}
              >

                <div>
                  {/* Top Bar: Icon Container + Badge */}
                  <div className="flex items-center justify-between gap-3 mb-6">
                    <div
                      className={`w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 transition-colors duration-300 ${p.isPrimary
                        ? "bg-[#28513D] text-white shadow-sm"
                        : "bg-[#EAF3EE] text-[#28513D] group-hover:bg-[#28513D] group-hover:text-white"
                        }`}
                    >
                      <Icon className="w-6 h-6 stroke-[2.2]" />
                    </div>
                    <span
                      className={`text-[11px] font-bold px-3 py-1 rounded-full border shadow-2xs ${p.badgeStyle}`}
                    >
                      {p.badge}
                    </span>
                  </div>

                  {/* Title & Store Notice */}
                  <h3 className="text-xl sm:text-2xl font-bold text-[#17251D] font-display">
                    {p.title}
                  </h3>
                  <div className="inline-flex items-center gap-1.5 mt-1.5 text-xs font-semibold text-[#28513D]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#28513D]" />
                    <span>{p.storeNotice}</span>
                  </div>

                  {/* Description */}
                  <p className="mt-3.5 text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                    {p.description}
                  </p>

                  {/* Platform Device/Interface Mockup Showcase */}
                  <div className="mt-5 w-full h-[180px] sm:h-[195px] rounded-2xl overflow-hidden bg-[#F5F1E8] border border-[#D9DED7] shadow-xs group-hover:shadow-md transition-all duration-300">
                    <img
                      src={p.image}
                      alt={p.imageAlt}
                      className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                      loading="lazy"
                    />
                  </div>

                  {/* Feature Bullet Points */}

                </div>

                {/* Bottom Action Footer */}
                <div className="mt-8 pt-5 border-t border-[#D9DED7] flex items-center justify-between">
                  {p.title.includes("Mobile App") ? (
                    <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-[#F5F1E8] hover:bg-white border border-[#D9DED7] text-[#17251D] text-xs font-bold shadow-2xs transition-all cursor-default">
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M32.5 17.5C28.5 21.6 26.2 28.1 26.2 36.7v438.6c0 8.6 2.3 15.1 6.3 19.2l1.1 1.1 245.7-245.7v-5.8L33.6 16.4l-1.1 1.1z" fill="#00D3FF" />
                        <path d="M360.7 348.6l-81.4-81.4v-5.8l81.4-81.4 1.8 1 96.4 54.8c27.5 15.6 27.5 41.2 0 56.9l-96.4 54.8-1.8 1.1z" fill="#FFC800" />
                        <path d="M362.5 347.5L279.3 264.3 32.5 511.1c9.1 9.6 23.9 10.8 40.5 1.4l289.5-165" fill="#FF3A44" />
                        <path d="M362.5 164.5L73 2.5C56.4-6.9 41.6-5.7 32.5 3.9L279.3 250.7l83.2-86.2z" fill="#00F076" />
                      </svg>
                      <span>Google Play Store</span>
                    </div>
                  ) : p.title.includes("Web Dashboard") ? (
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#28513D] hover:bg-[#19382A] shadow-2xs hover:shadow-xs transition-all group/btn"
                    >
                      <span>Access Web Dashboard</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover/btn:translate-x-1" />
                    </Link>
                  ) : (
                    <Link
                      to="/list-your-pg"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#28513D] hover:text-[#19382A] group/link py-1"
                    >
                      <span>List Property Free</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover/link:translate-x-1" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};

export default FeaturesSection;
