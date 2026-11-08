import React from "react";
import discoverImg from "../../../../assets/Discover.png";
import connectImg from "../../../../assets/Connect.png";
import moveImg from "../../../../assets/Move.png";

export const HowItWorksSection: React.FC = () => {
  return (
    <section className="relative w-full bg-[#F5F1E8] overflow-hidden pt-16 sm:pt-20 pb-12 sm:pb-16">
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

      {/* Background Decorative Doodles (Faint clouds, stars, contour curves) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
        {/* Cloud 1 Left */}
        <svg
          className="absolute -top-6 left-8 w-64 h-64 text-[#EADED2]/60 opacity-60"
          viewBox="0 0 200 120"
          fill="none"
        >
          <path
            d="M 20 80 Q 10 40 40 30 Q 60 10 90 20 Q 120 10 140 35 Q 170 30 180 60 Q 190 90 160 100 Q 130 110 90 100 Q 40 110 20 80 Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>

        {/* Star Right */}
        <svg
          className="absolute top-1/4 -right-6 sm:right-10 w-48 h-48 text-[#EADED2]/70 opacity-70"
          viewBox="0 0 100 100"
          fill="none"
        >
          <polygon
            points="50,5 63,35 95,38 72,60 78,92 50,76 22,92 28,60 5,38 37,35"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>

        {/* Cloud Bottom Left */}
        <svg
          className="absolute bottom-10 left-12 w-56 h-56 text-[#EADED2]/60 opacity-50"
          viewBox="0 0 200 120"
          fill="none"
        >
          <path
            d="M 30 70 Q 20 40 50 35 Q 70 15 100 25 Q 130 15 150 40 Q 180 35 185 65 Q 190 95 155 105 Q 125 110 85 100 Q 45 105 30 70 Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>

        {/* Squiggly line middle right */}
        <svg
          className="absolute top-1/2 right-1/4 w-32 h-16 text-[#EADED2]/80 opacity-60"
          viewBox="0 0 120 50"
          fill="none"
        >
          <path
            d="M 10 25 Q 30 5 50 25 T 90 25 T 110 25"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      </div>

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 z-10">
        {/* Section Header */}
        <div className="text-center mb-10 sm:mb-12">
          <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-black text-[#17251D] tracking-tight font-display inline-flex items-center justify-center flex-wrap gap-2.5 sm:gap-3.5">
            <span>How it</span>
            <span className="relative inline-flex items-center justify-center px-5 sm:px-6 py-1 -rotate-3 sm:-rotate-6 rounded-full bg-[#28513D] text-white text-2xl sm:text-3xl lg:text-4xl font-black shadow-[3px_3px_0px_0px_#17251D] border-2 border-dashed border-[#19382A]">
              works?
            </span>
          </h2>
        </div>

        {/* Compact Timeline Container */}
        <div className="relative max-w-[620px] sm:max-w-[660px] mx-auto">
          {/* Vertical Winding Green Line in the Center (Desktop) */}
          <div className="hidden md:block absolute left-1/2 -translate-x-1/2 top-6 bottom-8 w-6 pointer-events-none z-0">
            <svg
              className="w-full h-full"
              preserveAspectRatio="none"
              viewBox="0 0 24 500"
              fill="none"
            >
              <path
                d="M 12 10 C 18 80, 6 170, 12 250 C 18 330, 6 420, 12 490"
                stroke="#28513D"
                strokeWidth="2"
              />
            </svg>
          </div>

          <div className="space-y-6 sm:space-y-8 relative z-10">
            {/* ROW 1: DISCOVER */}
            <div className="relative flex flex-col md:flex-row items-center justify-between gap-4 md:gap-8">
              {/* Left Photo */}
              <div className="w-full md:w-1/2 flex justify-center md:justify-end">
                <div className="w-[190px] sm:w-[210px] h-[145px] sm:h-[160px] rounded-3xl overflow-hidden shadow-xs border border-black/5 bg-[#F5F1E8]">
                  <img
                    src={discoverImg}
                    alt="Discover verified PGs"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              </div>

              {/* Center Dot (Desktop) */}
              <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center justify-center z-10">
                <div className="w-5 h-5 rounded-full bg-[#28513D] border-2 border-[#F5F1E8] shadow-xs flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-200" />
                </div>
              </div>

              {/* Right Card */}
              <div className="w-full md:w-1/2 flex justify-center md:justify-start">
                <div className="w-full max-w-[260px] sm:max-w-[280px] bg-[#F5F1E8] rounded-3xl border border-[#17251D] shadow-[4px_4px_0px_0px_#17251D] px-5 py-4 sm:px-6 sm:py-5">
                  <h3 className="text-lg sm:text-xl font-bold text-[#17251D] tracking-tight font-display">
                    Discover
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-[13px] text-gray-600 leading-relaxed font-normal">
                    Find verified PGs that match your needs, budget, and location.
                  </p>
                </div>
              </div>
            </div>

            {/* ROW 2: CONNECT */}
            <div className="relative flex flex-col-reverse md:flex-row items-center justify-between gap-4 md:gap-8">
              {/* Left Card */}
              <div className="w-full md:w-1/2 flex justify-center md:justify-end">
                <div className="w-full max-w-[260px] sm:max-w-[280px] bg-[#F5F1E8] rounded-3xl border border-[#17251D] shadow-[4px_4px_0px_0px_#17251D] px-5 py-4 sm:px-6 sm:py-5">
                  <h3 className="text-lg sm:text-xl font-bold text-[#17251D] tracking-tight font-display">
                    Connect
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-[13px] text-gray-600 leading-relaxed font-normal">
                    Connect with compatible roommates and find your perfect match.
                  </p>
                </div>
              </div>

              {/* Center Dot (Desktop) */}
              <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center justify-center z-10">
                <div className="w-5 h-5 rounded-full bg-[#28513D] border-2 border-[#F5F1E8] shadow-xs flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-200" />
                </div>
              </div>

              {/* Right Photo */}
              <div className="w-full md:w-1/2 flex justify-center md:justify-start">
                <div className="w-[190px] sm:w-[210px] h-[145px] sm:h-[160px] rounded-3xl overflow-hidden shadow-xs border border-black/5 bg-[#F5F1E8]">
                  <img
                    src={connectImg}
                    alt="Connect with compatible roommates"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              </div>
            </div>

            {/* ROW 3: MOVE */}
            <div className="relative flex flex-col md:flex-row items-center justify-between gap-4 md:gap-8">
              {/* Left Photo */}
              <div className="w-full md:w-1/2 flex justify-center md:justify-end">
                <div className="w-[190px] sm:w-[210px] h-[145px] sm:h-[160px] rounded-3xl overflow-hidden shadow-xs border border-black/5 bg-[#F5F1E8]">
                  <img
                    src={moveImg}
                    alt="Book your space and move in"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              </div>

              {/* Center Dot (Desktop) */}
              <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center justify-center z-10">
                <div className="w-5 h-5 rounded-full bg-[#28513D] border-2 border-[#F5F1E8] shadow-xs flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-200" />
                </div>
              </div>

              {/* Right Card */}
              <div className="w-full md:w-1/2 flex justify-center md:justify-start">
                <div className="w-full max-w-[260px] sm:max-w-[280px] bg-[#F5F1E8] rounded-3xl border border-[#17251D] shadow-[4px_4px_0px_0px_#17251D] px-5 py-4 sm:px-6 sm:py-5">
                  <h3 className="text-lg sm:text-xl font-bold text-[#17251D] tracking-tight font-display">
                    Move
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-[13px] text-gray-600 leading-relaxed font-normal">
                    Book your space, move in, and start your new journey.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
