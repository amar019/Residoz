import React from "react";
import { Search, Users, Handshake, type LucideIcon } from "lucide-react";
import discoverImg from "../../../../assets/Discover.png";
import connectImg from "../../../../assets/Connect.png";
import moveImg from "../../../../assets/Move.png";

interface JourneyStep {
  number: string;
  title: string;
  description: string;
  icon: LucideIcon;
  image: string;
  imageAlt: string;
  imagePosition: string;
}

const JOURNEY_STEPS: JourneyStep[] = [
  {
    number: "01",
    title: "Discover",
    description: "Find verified PGs that match your needs, budget, and location.",
    icon: Search,
    image: discoverImg,
    imageAlt: "Young Indian student exploring verified PG accommodations on a laptop",
    imagePosition: "object-[50%_20%]",
  },
  {
    number: "02",
    title: "Connect",
    description: "Connect with compatible roommates and PG owners.",
    icon: Users,
    image: connectImg,
    imageAlt: "Students visiting a modern PG and discussing accommodation with the owner",
    imagePosition: "object-[50%_18%]",
  },
  {
    number: "03",
    title: "Move In",
    description: "Book your PG and start your new chapter.",
    icon: Handshake,
    image: moveImg,
    imageAlt: "Comfortable modern PG bedroom with clean bedding and natural lighting",
    imagePosition: "object-[50%_22%]",
  },
];

export const HowItWorksSection: React.FC = () => {
  return (
    <section className="relative w-full bg-[#F7EEE5] overflow-hidden py-14 sm:py-20 lg:py-24 border-b border-[#E7DDD2]">

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 z-10">
        {/* ================= SECTION HEADER ================= */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14 lg:mb-16">
          <div className="inline-flex items-center gap-2.5 sm:gap-3 mb-3.5">
            <span className="w-7 sm:w-10 h-px bg-[#245640]/25" />
            <span className="px-3.5 py-1 rounded-full bg-[#EAF2EC] border border-[#245640]/15 text-[11px] sm:text-xs font-bold text-[#245640] tracking-[0.12em] uppercase">
              HOW IT WORKS
            </span>
            <span className="w-7 sm:w-10 h-px bg-[#245640]/25" />
          </div>

          <h2 className="text-[26px] min-[375px]:text-[30px] sm:text-4xl lg:text-[42px] font-black tracking-tight font-display text-[#172B25] leading-[1.14]">
            Your Journey to{" "}
            <span className="text-[#245640]">Better Living</span>
          </h2>

          <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-[#718096] font-normal max-w-md mx-auto leading-relaxed">
            Three simple steps to find your perfect PG
          </p>
        </div>

        {/* ================= DESKTOP EDITORIAL TIMELINE & CARDS ================= */}
        <div className="hidden lg:block relative">
          {/* Subtle Horizontal Connecting Timeline Behind Cards */}
          <div
            aria-hidden="true"
            className="absolute top-[118px] left-[16.666%] right-[16.666%] flex items-center justify-between pointer-events-none z-0"
          >
            <div className="w-full border-t-2 border-dashed border-[#245640]/25" />
          </div>

          {/* Circular Timeline Markers Positioned Between Columns */}
          <div
            aria-hidden="true"
            className="absolute top-[111px] left-[33.333%] -translate-x-1/2 z-20 w-4 h-4 rounded-full bg-[#F7EEE5] border-2 border-[#245640] flex items-center justify-center shadow-xs"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#245640]" />
          </div>
          <div
            aria-hidden="true"
            className="absolute top-[111px] left-[66.666%] -translate-x-1/2 z-20 w-4 h-4 rounded-full bg-[#F7EEE5] border-2 border-[#245640] flex items-center justify-center shadow-xs"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#245640]" />
          </div>

          {/* 3-Column Connected Journey Cards */}
          <div className="grid grid-cols-3 gap-8 relative z-10 items-start">
            {JOURNEY_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <article
                  key={step.number}
                  className="bg-white rounded-3xl border border-[#E5EBE7] hover:border-[#C9D8CE] shadow-xs transition-colors duration-200 overflow-hidden flex flex-col"
                >
                  {/* Large Lifestyle Image */}
                  <div className="relative aspect-[16/11] w-full overflow-hidden bg-[#EAF2EC]">
                    <img
                      src={step.image}
                      alt={step.imageAlt}
                      className={`w-full h-full object-cover ${step.imagePosition}`}
                      loading="lazy"
                    />

                    {/* Circular Numbered Badge */}
                    <div className="absolute top-3.5 left-3.5 w-9 h-9 rounded-full bg-[#245640] text-white font-bold text-xs flex items-center justify-center shadow-sm ring-2 ring-white">
                      {step.number}
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#EAF2EC] text-[#245640] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" strokeWidth={2} />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-[#245640]/70">
                          Step {step.number}
                        </span>
                        <h3 className="text-xl font-bold text-[#172B25] font-display leading-snug">
                          {step.title}
                        </h3>
                      </div>
                    </div>

                    <p className="mt-3 text-sm text-[#718096] leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* ================= MOBILE & TABLET VERTICAL JOURNEY ================= */}
        <div className="lg:hidden relative max-w-md sm:max-w-lg mx-auto">
          {/* Subtle Dashed Vertical Connecting Line Behind Cards */}
          <div
            aria-hidden="true"
            className="absolute top-12 bottom-12 left-1/2 -translate-x-1/2 border-l-2 border-dashed border-[#245640]/25 pointer-events-none z-0"
          />

          <div className="relative z-10 flex flex-col">
            {JOURNEY_STEPS.map((step, index) => {
              const Icon = step.icon;
              const isLast = index === JOURNEY_STEPS.length - 1;

              return (
                <React.Fragment key={step.number}>
                  <article className="bg-white rounded-2xl sm:rounded-3xl border border-[#E5EBE7] shadow-xs overflow-hidden flex flex-col">
                    {/* Prominent Lifestyle Image */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAF2EC]">
                      <img
                        src={step.image}
                        alt={step.imageAlt}
                        className={`w-full h-full object-cover ${step.imagePosition}`}
                        loading="lazy"
                      />

                      {/* Consistent Circular Numbered Badge */}
                      <div className="absolute top-3 left-3 w-9 h-9 rounded-full bg-[#245640] text-white font-bold text-xs flex items-center justify-center shadow-sm ring-2 ring-white">
                        {step.number}
                      </div>
                    </div>

                    {/* Readable Content */}
                    <div className="p-4 sm:p-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#EAF2EC] text-[#245640] flex items-center justify-center shrink-0">
                          <Icon className="w-[18px] h-[18px]" strokeWidth={2} />
                        </div>
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#245640]/70">
                            Step {step.number}
                          </span>
                          <h3 className="text-lg font-bold text-[#172B25] font-display leading-snug">
                            {step.title}
                          </h3>
                        </div>
                      </div>

                      <p className="mt-2.5 text-[13.5px] sm:text-sm text-[#718096] leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </article>

                  {/* Circular Marker Between Steps */}
                  {!isLast && (
                    <div
                      aria-hidden="true"
                      className="flex items-center justify-center py-4 sm:py-5"
                    >
                      <div className="w-4 h-4 rounded-full bg-[#F7EEE5] border-2 border-[#245640] flex items-center justify-center shadow-2xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#245640]" />
                      </div>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
