import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  ArrowRight,
  Building2,
  Bed,
  ShieldCheck,
  MessageSquare,
} from "lucide-react";

export const PricingSection: React.FC = () => {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");

  const handleScrollToContact = () => {
    const el = document.getElementById("contact");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const plans = [
    {
      id: "starter",
      name: "Starter",
      badge: "Single & Dual PG",
      popular: false,
      monthlyPrice: 499,
      annualPrice: 4999,
      perMonthAnnual: 416,
      maxBeds: "Up to 25 beds",
      maxProperties: "2 Properties",
      idealFor: "Small PG owners starting digital management",
      features: [
        "Up to 2 PG Properties",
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
      monthlyPrice: 1199,
      annualPrice: 11999,
      perMonthAnnual: 999,
      maxBeds: "Up to 60 beds",
      maxProperties: "4 Properties",
      idealFor: "Mid-size PG owners wanting complete operational automation",
      features: [
        "Up to 4 PG Properties",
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
      monthlyPrice: 2999,
      annualPrice: 29999,
      perMonthAnnual: 2499,
      maxBeds: "Up to 150 beds",
      maxProperties: "10 Properties",
      idealFor: "Growing multi-branch PG and hostel operators",
      features: [
        "Up to 10 PG Properties",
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
            Pick the plan that fits your PG bed capacity. Get started with a 45-day free trial (up to 50 beds &amp; 2 properties).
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
                <span className="sm:hidden">Save ~17%</span>
                <span className="hidden sm:inline">Save ~17% (2 Mo. Free)</span>
              </span>
            </button>
          </div>
        </div>

        {/* ================= 3. FREE TRIAL SPOTLIGHT BANNER ================= */}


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
                        ₹{plan.perMonthAnnual.toLocaleString("en-IN")}/mo billed annually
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

        {/* ================= 5. ENTERPRISE PLAN CARD ================= */}
        <div className="max-w-6xl mx-auto mt-8 sm:mt-12">
          <div className="rounded-[24px] sm:rounded-[28px] overflow-hidden bg-white border border-[#D9DED7] shadow-sm hover:shadow-md transition-shadow duration-300 grid grid-cols-1 lg:grid-cols-12">

            {/* Left Column: Positioning, Limits & Capabilities */}
            <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 bg-gradient-to-br from-[#F5F1E8]/80 via-[#FDFCF8] to-white flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-[#28513D] text-white px-3 py-1 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Enterprise</span>
                  </span>
                  <span className="text-[11px] font-bold bg-[#E7EEE8] text-[#28513D] border border-[#28513D]/15 px-3 py-1 rounded-full">
                    Annual Only
                  </span>
                </div>

                <div>
                  <h3 className="text-2xl sm:text-3xl font-black font-display text-[#17251D] tracking-tight">
                    Large PG Chains &amp; Hostel Operators
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed max-w-xl">
                    Built for multi-city PG networks and high-volume hostel portfolios needing unlimited properties, unified reporting, and hands-on onboarding support.
                  </p>
                </div>

                {/* Core Capacity Highlights */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-[#D9DED7]">
                    <div className="w-9 h-9 rounded-xl bg-[#E7EEE8] text-[#28513D] flex items-center justify-center shrink-0">
                      <Bed className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-black text-[#17251D] leading-tight">150+ Beds</div>
                      <div className="text-[11px] text-slate-500 font-medium">Custom bed capacity</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-[#D9DED7]">
                    <div className="w-9 h-9 rounded-xl bg-[#E7EEE8] text-[#28513D] flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-black text-[#17251D] leading-tight">Unlimited Properties</div>
                      <div className="text-[11px] text-slate-500 font-medium">Multi-branch portfolio control</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Enterprise Features Grid */}
              <div className="pt-5 border-t border-[#D9DED7]/80">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-3">
                  Everything in Pro, Plus Enterprise Benefits:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                  {[
                    "Unlimited PG & hostel branches",
                    "Dedicated onboarding & resident migration",
                    "Multi-branch occupancy & revenue insights",
                    "Centralized staff & admin oversight",
                    "Priority WhatsApp & phone support",
                    "Custom annual GST invoicing",
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#28513D] shrink-0 mt-0.5 stroke-[2.5]" />
                      <span className="text-xs font-medium text-slate-700 leading-snug">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Pricing Summary & Actions */}
            <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 bg-white border-t lg:border-t-0 lg:border-l border-[#D9DED7] flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Enterprise Billing
                  </span>
                  <div className="flex items-baseline gap-2.5 mt-1.5 flex-wrap">
                    <span className="text-3xl sm:text-4xl font-black text-[#17251D] font-display">
                      Custom
                    </span>
                    <span className="text-xs font-bold text-[#28513D] bg-[#E7EEE8] px-2.5 py-0.5 rounded-full">
                      Annual billing only
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    Tailored annual pricing structured around your total active beds and property rollout plan.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#F5F1E8]/70 border border-[#D9DED7] space-y-2.5">
                  {[
                    "Volume-based annual pricing for 150+ beds",
                    "Guided setup for all properties & rooms",
                    "Direct consultation with our product team",
                  ].map((point) => (
                    <div key={point} className="flex items-start gap-2 text-xs text-slate-700 font-medium">
                      <Check className="w-3.5 h-3.5 text-[#28513D] shrink-0 mt-0.5 stroke-[2.5]" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleScrollToContact}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full text-xs sm:text-sm font-bold bg-[#28513D] text-white hover:bg-[#19382A] shadow-sm hover:shadow transition-all duration-200 cursor-pointer"
                >
                  <span>Request Custom Quote</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <a
                  href="https://wa.me/919876543210?text=Hi%20Residoz,%20I%20am%20interested%20in%20the%20Enterprise%20Annual%20Plan%20(150%2B%20beds)."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full text-xs font-bold bg-white text-[#17251D] border border-[#D9DED7] hover:border-[#28513D]/40 hover:bg-[#F5F1E8]/60 transition-all duration-200"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#28513D]" />
                  <span>Chat with Enterprise Team</span>
                </a>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};

export default PricingSection;
