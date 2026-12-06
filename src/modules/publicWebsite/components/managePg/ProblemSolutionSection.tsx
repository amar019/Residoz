import React from "react";
import { X, Check, AlertCircle } from "lucide-react";

export const ProblemSolutionSection: React.FC = () => {
  const comparisons = [
    {
      problem: "Searching WhatsApp chats & bank statements for rent proofs",
      solution: "Live rent status tracker with instant paid, due & overdue records",
    },
    {
      problem: "Confusion over vacant beds and room allocations across floors",
      solution: "Visual bed matrix showing occupied, available & notice beds",
    },
    {
      problem: "Checkout arguments over security deposits & deduction notes",
      solution: "Transparent digital deposit ledger with clear refund history",
    },
    {
      problem: "Losing walk-in enquiries and forgetting to follow up leads",
      solution: "Centralized enquiry pipeline to quickly convert leads to tenants",
    },
    {
      problem: "Driving to different PG branches just to verify daily status",
      solution: "Manage multiple PG properties in one unified cloud dashboard",
    },
  ];

  return (
    <section className="py-12 sm:py-20 lg:py-24 bg-white relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-16">
          <h2 className="text-2xl sm:text-4xl font-black text-[#17251D] tracking-tight font-display">
            Still Managing Your PG Manually?
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
            Stop juggling paper registers, spreadsheets, and endless WhatsApp messages. Here is how Residoz simplifies your daily workflow.
          </p>
        </div>

        {/* Side-by-Side Comparison Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">

          {/* Card 1: The Manual Way (Pain) */}
          <div className="bg-[#F5F1E8] rounded-3xl p-5 sm:p-8 border border-[#D9DED7] flex flex-col justify-between">
            <div>
              {/* Header */}
              <div className="flex items-center gap-3 pb-6 border-b border-[#D9DED7]">
                <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#17251D] font-display">
                    The Manual Way
                  </h3>
                  <p className="text-xs text-slate-500">
                    Registers, spreadsheets & WhatsApp messages
                  </p>
                </div>
              </div>

              {/* Problem Bullets */}
              <ul className="mt-6 space-y-4">
                {comparisons.map((item, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
                      <X className="w-3 h-3 stroke-[3]" />
                    </div>
                    <span className="text-xs sm:text-sm text-slate-700 leading-snug">
                      {item.problem}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-[#D9DED7]/80 text-[11px] font-semibold text-rose-600/90 flex items-center gap-1.5">
              <span>Time-consuming • High error risk • No real-time view</span>
            </div>
          </div>

          {/* Card 2: The Residoz Way (Solution) */}
          <div className="bg-white rounded-3xl p-5 pt-9 sm:p-8 border-2 border-[#28513D]/40 shadow-xl shadow-[#28513D]/5 flex flex-col justify-between relative overflow-hidden">
            {/* Top Accent Ribbon */}
            <div className="absolute top-0 right-0 bg-[#28513D] text-white text-[10px] font-extrabold uppercase tracking-wider py-1 px-4 rounded-bl-xl shadow-xs">
              Smart & Automated
            </div>

            <div>
              {/* Header */}
              <div className="flex items-center gap-3 pb-6 border-b border-[#D9DED7]">
                <div className="w-10 h-10 rounded-xl bg-[#E7EEE8] border border-[#28513D]/20 flex items-center justify-center text-[#28513D] shrink-0">
                  <Check className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#17251D] font-display">
                    The Residoz Way
                  </h3>
                  <p className="text-xs text-[#28513D] font-semibold">
                    One unified, mobile-friendly PG operating system
                  </p>
                </div>
              </div>

              {/* Solution Bullets */}
              <ul className="mt-6 space-y-4">
                {comparisons.map((item, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#E7EEE8] text-[#28513D] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                    <span className="text-xs sm:text-sm font-semibold text-[#17251D] leading-snug">
                      {item.solution}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-[#D9DED7] text-[11px] font-bold text-[#28513D] flex items-center gap-1.5">
              <span>✓ Instant clarity • Zero manual math • 100% control</span>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};

export default ProblemSolutionSection;

