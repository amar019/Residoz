import React from "react";
import { motion } from "framer-motion";
import { Search, Users, Handshake, ChevronRight, type LucideIcon } from "lucide-react";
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
    <section
      aria-label="How Residoz Works"
      className="relative w-full bg-[#F5F1E8] overflow-hidden pt-16 sm:pt-20 lg:pt-24 pb-16 sm:pb-20 lg:pb-24"
    >
      {/* Top Wave: Seamless organic transition from White to Warm Cream (#F5F1E8) */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 w-full overflow-hidden leading-none pointer-events-none -mt-px z-10"
      >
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
        {/* Section Header */}
        <div className="text-center max-w-xl mx-auto mb-9 sm:mb-11">
          <div className="inline-flex items-center gap-3 mb-3">
            <span aria-hidden="true" className="hidden sm:block h-px w-8 bg-gradient-to-r from-transparent to-[#087A50]/30" />
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#DDF5EA] border border-[#087A50]/15 text-[11px] font-bold text-[#124C38] tracking-[0.14em] uppercase">
              HOW IT WORKS
            </span>
            <span aria-hidden="true" className="hidden sm:block h-px w-8 bg-gradient-to-l from-transparent to-[#087A50]/30" />
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-black tracking-tight font-display text-[#172923] leading-tight">
            Your Journey to <span className="text-[#087A50]">Better Living</span>
          </h2>

          <p className="mt-2.5 text-sm sm:text-[15px] text-[#64748B] font-medium">
            Three simple steps to find your perfect PG.
          </p>
        </div>

        {/* Equal-Height Three-Step Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-10 xl:gap-12 items-stretch">
          {JOURNEY_STEPS.map((step, index) => {
            const Icon = step.icon;
            const showConnector = index < JOURNEY_STEPS.length - 1;

            return (
              <motion.article
                key={step.number}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.45,
                  delay: index * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative flex"
              >
                <div className="group w-full flex flex-col bg-[#FFFFFF] rounded-[24px] border border-[#E3F2EA] shadow-[0_8px_28px_rgba(18,76,56,0.05)] hover:shadow-[0_14px_34px_rgba(8,122,80,0.09)] transition-all duration-300 p-2.5">
                  {/* Top Image with Step Badge */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-[#E3F2EA]/60">
                    <img
                      src={step.image}
                      alt={step.imageAlt}
                      loading="lazy"
                      decoding="async"
                      className={`w-full h-full object-cover ${step.imagePosition} transition-transform duration-500 ease-out group-hover:scale-[1.03]`}
                    />
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/95 backdrop-blur-xs text-[#124C38] text-[11px] font-bold tracking-wide shadow-xs border border-[#E3F2EA]">
                      Step {step.number}
                    </span>
                  </div>

                  {/* Clean White Content Area */}
                  <div className="flex-1 flex flex-col px-3.5 pt-4 pb-3.5 sm:px-4 sm:pt-4.5 sm:pb-4">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-[#087A50] text-white ring-4 ring-[#DDF5EA]/70 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" strokeWidth={2.2} />
                      </span>
                      <h3 className="text-lg sm:text-[19px] font-bold text-[#172923] font-display leading-tight">
                        {step.title}
                      </h3>
                    </div>

                    <p className="mt-2.5 text-sm text-[#64748B] leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>

                {/* Desktop Connecting Arrow Between Cards */}
                {showConnector && (
                  <div
                    aria-hidden="true"
                    className="hidden lg:flex items-center justify-center absolute top-1/2 -translate-y-1/2 -right-10 xl:-right-12 w-10 xl:w-12 z-20 pointer-events-none"
                  >
                    <svg
                      viewBox="0 0 48 24"
                      fill="none"
                      className="w-full h-6 text-[#087A50]/45"
                    >
                      <path
                        d="M 2 14 Q 24 4, 46 14"
                        stroke="currentColor"
                        strokeWidth={1.75}
                        strokeDasharray="3.5 3.5"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute w-6 h-6 rounded-full bg-white border border-[#087A50]/35 text-[#087A50] shadow-xs flex items-center justify-center">
                      <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.4} />
                    </span>
                  </div>
                )}
              </motion.article>
            );
          })}
        </div>
      </div>

      {/* Bottom Wave: Seamless transition from Warm Cream (#F5F1E8) into Mint (#F8FFFB) */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 w-full overflow-hidden leading-none pointer-events-none -mb-px z-10"
      >
        <svg
          viewBox="0 0 1440 50"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-8 sm:h-10 md:h-12 lg:h-14 block"
          preserveAspectRatio="none"
        >
          <path
            d="M0,24.00 C6.86,25.08 27.43,31.43 41.14,30.49 C54.86,29.55 68.57,20.80 82.29,18.37 C96.00,15.94 109.71,14.04 123.43,15.92 C137.14,17.80 150.86,29.36 164.57,29.66 C178.29,29.96 192.00,20.05 205.71,17.70 C219.43,15.34 233.14,13.57 246.86,15.55 C260.57,17.53 274.29,29.00 288.00,29.59 C301.71,30.18 315.43,21.27 329.14,19.09 C342.86,16.91 356.57,14.79 370.29,16.51 C384.00,18.23 397.71,29.59 411.43,29.41 C425.14,29.22 438.86,17.03 452.57,15.40 C466.29,13.77 480.00,17.32 493.71,19.62 C507.43,21.92 521.14,30.09 534.86,29.18 C548.57,28.27 562.29,14.17 576.00,14.15 C589.71,14.13 603.43,28.25 617.14,29.07 C630.86,29.90 644.57,21.67 658.29,19.10 C672.00,16.53 685.71,12.03 699.43,13.65 C713.14,15.27 726.86,26.97 740.57,28.81 C754.29,30.66 768.00,27.49 781.71,24.74 C795.43,21.98 809.14,13.44 822.86,12.26 C836.57,11.08 850.29,14.55 864.00,17.64 C877.71,20.72 891.43,29.18 905.14,30.76 C918.86,32.33 932.57,30.03 946.29,27.10 C960.00,24.17 973.71,14.81 987.43,13.16 C1001.14,11.51 1014.86,14.27 1028.57,17.22 C1042.29,20.17 1056.00,29.68 1069.71,30.88 C1083.43,32.08 1097.14,27.53 1110.86,24.41 C1124.57,21.29 1138.29,12.43 1152.00,12.16 C1165.71,11.89 1179.43,19.53 1193.14,22.78 C1206.86,26.03 1220.57,32.28 1234.29,31.68 C1248.00,31.08 1261.71,22.28 1275.43,19.19 C1289.14,16.10 1302.86,11.77 1316.57,13.16 C1330.29,14.54 1344.00,24.69 1357.71,27.50 C1371.43,30.31 1385.14,30.61 1398.86,30.02 C1412.57,29.44 1433.14,24.99 1440.00,23.99 L1440,50 L0,50 Z"
            fill="#F8FFFB"
          />
        </svg>
      </div>
    </section>
  );
};

export default HowItWorksSection;
