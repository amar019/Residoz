import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  ArrowRight,
  Building2,
  Bed,
} from "lucide-react";

export const PricingSection: React.FC = () => {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");

  const plans = [
    {
      id: "starter",
      name: "Starter",
      badge: "Single Small PG",
      popular: false,
      monthlyPrice: 499,
      annualPrice: 4999,
      perMonthAnnual: 416,
      maxBeds: "Up to 25 beds",
      maxProperties: "1 Property",
      idealFor: "Single small PG owners starting digital management",
      features: [
        "1 PG Property supported",
        "Up to 25 beds allocation",
        "Android Mobile App (Play Store)",
        "Web Dashboard access",
        "Free listing on Residoz consumer app",
        "Automated rent records & dues",
        "Digital resident KYC directory",
        "Standard support",
      ],
      ctaText: "Start 45-Day Free Trial",
      ctaLink: "/list-your-pg",
    },
    {
      id: "growth",
      name: "Growth",
      badge: "Most Popular",
      popular: true,
      monthlyPrice: 999,
      annualPrice: 9999,
      perMonthAnnual: 833,
      maxBeds: "Up to 60 beds",
      maxProperties: "2 Properties",
      idealFor: "Mid-size PG owners wanting complete operational automation",
      features: [
        "Up to 2 PG Properties",
        "Up to 60 beds allocation",
        "Android Mobile App (Play Store)",
        "Web Dashboard with multi-property switch",
        "Free verified listing on Residoz app",
        "Automated rent dues & payment modes",
        "Security deposit ledger & refund tracker",
        "Enquiry & walk-in pipeline manager",
        "Priority WhatsApp support",
      ],
      ctaText: "Start 45-Day Free Trial",
      ctaLink: "/list-your-pg",
    },
    {
      id: "pro",
      name: "Pro",
      badge: "Multi-Property",
      popular: false,
      monthlyPrice: 1999,
      annualPrice: 19999,
      perMonthAnnual: 1666,
      maxBeds: "Up to 150 beds",
      maxProperties: "5 Properties",
      idealFor: "Growing multi-branch PG and hostel operators",
      features: [
        "Up to 5 PG Properties",
        "Up to 150 beds allocation",
        "Android Mobile App (Play Store)",
        "Advanced Web Dashboard command center",
        "Priority verified placement on Residoz",
        "Multi-branch occupancy & revenue analytics",
        "Floor-by-floor vacant bed matrix",
        "Full financial deposit ledger",
        "Dedicated account manager",
      ],
      ctaText: "Start 45-Day Free Trial",
      ctaLink: "/list-your-pg",
    },
  ];

  return (
    <section id="pricing" className="scroll-mt-20 py-12 sm:py-20 lg:py-24 bg-white border-b border-[#D9DED7] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* ================= 1. HEADER ================= */}
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-4xl lg:text-[42px] font-black text-[#17251D] tracking-tight font-display leading-[1.15]">
            Simple Plans. Unlimited Growth.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl mx-auto">
            Pick the plan that fits your PG bed capacity. Every plan comes with a 45-day free trial.
          </p>

          {/* ================= 2. BILLING CYCLE TOGGLE ================= */}
          <div className="mt-6 sm:mt-8 inline-flex items-center p-1 rounded-full bg-[#F5F1E8] border border-[#D9DED7] shadow-2xs max-w-full">
            <button
              type="button"
              onClick={() => setBillingCycle("monthly")}
              className={`px-3.5 sm:px-5 py-2 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer whitespace-nowrap ${billingCycle === "monthly"
                ? "bg-[#28513D] text-white shadow-xs"
                : "text-[#17251D] hover:text-[#28513D]"
                }`}
            >
              <span className="sm:hidden">Monthly</span>
              <span className="hidden sm:inline">Monthly Billing</span>
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle("annual")}
              className={`px-3.5 sm:px-5 py-2 rounded-full text-xs font-bold transition-all duration-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${billingCycle === "annual"
                ? "bg-[#28513D] text-white shadow-xs"
                : "text-[#17251D] hover:text-[#28513D]"
                }`}
            >
              <span className="sm:hidden">Annual</span>
              <span className="hidden sm:inline">Annual Billing</span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${billingCycle === "annual"
                  ? "bg-emerald-300 text-[#19382A]"
                  : "bg-[#E7EEE8] text-[#28513D]"
                  }`}
              >
                <span className="sm:hidden">Save 17%</span>
                <span className="hidden sm:inline">Save ~17% (2 Mo. Free)</span>
              </span>
            </button>
          </div>
        </div>




        {/* ================= 4. PRICING TIERS (3 CARDS) ================= */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-7 sm:gap-6 lg:gap-8 items-stretch max-w-6xl mx-auto">
          {plans.map((plan) => {
            const isAnnual = billingCycle === "annual";
            const price = isAnnual ? plan.annualPrice : plan.monthlyPrice;

            return (
              <div
                key={plan.id}
                className={`rounded-[24px] sm:rounded-[28px] p-5 sm:p-8 flex flex-col justify-between transition-all duration-300 relative group ${plan.popular
                  ? "bg-white border-2 border-[#28513D] shadow-xl shadow-[#28513D]/8 mt-2 md:mt-0 md:-translate-y-2 hover:-translate-y-3"
                  : "bg-[#FDFCF8] border border-[#D9DED7] shadow-xs hover:shadow-lg hover:border-[#28513D]/40 hover:-translate-y-1"
                  }`}
              >
                {/* Popular Pill */}
                {plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#28513D] text-white text-[10px] font-extrabold uppercase tracking-wider py-1 px-4 rounded-full shadow-sm">
                    Most Popular Choice
                  </div>
                )}

                <div>
                  {/* Top Badge & Name */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-bold text-[#28513D] bg-[#E7EEE8] px-2.5 py-0.5 rounded-full border border-[#28513D]/15">
                      {plan.badge}
                    </span>
                  </div>

                  <h3 className="text-2xl font-black text-[#17251D] font-display">
                    {plan.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 min-h-[36px] leading-relaxed">
                    {plan.idealFor}
                  </p>

                  {/* Price Block */}
                  <div className="mt-4 pt-4 border-t border-[#D9DED7]">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl sm:text-4xl font-black text-[#17251D] font-display">
                        ₹{price.toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        /{isAnnual ? "year" : "month"}
                      </span>
                    </div>
                    {isAnnual && (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md inline-block mt-1">
                        ₹{plan.perMonthAnnual}/mo billed annually
                      </span>
                    )}
                  </div>

                  {/* Core Capacity Limits */}
                  <div className="mt-5 p-3.5 rounded-2xl bg-white border border-[#D9DED7] space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#17251D]">
                      <Bed className="w-4 h-4 text-[#28513D] shrink-0" />
                      <span>{plan.maxBeds}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold text-[#17251D]">
                      <Building2 className="w-4 h-4 text-[#28513D] shrink-0" />
                      <span>{plan.maxProperties}</span>
                    </div>
                  </div>

                  {/* Features List */}
                  <div className="mt-6 pt-5 border-t border-[#D9DED7]/80 space-y-2.5">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                      Features Included:
                    </span>
                    {plan.features.map((feat, fIdx) => (
                      <div key={fIdx} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#28513D] shrink-0 mt-0.5 stroke-[2.5]" />
                        <span className="text-xs font-medium text-slate-700 leading-snug">
                          {feat}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom CTA Button */}
                <div className="mt-8 pt-4">
                  <Link
                    to={plan.ctaLink}
                    className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full text-xs font-bold transition-all duration-200 ${plan.popular
                      ? "bg-[#28513D] text-white hover:bg-[#19382A] shadow-sm hover:shadow"
                      : "bg-white text-[#17251D] border border-[#17251D] hover:bg-[#F5F1E8]"
                      }`}
                  >
                    <span>{plan.ctaText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};

export default PricingSection;
