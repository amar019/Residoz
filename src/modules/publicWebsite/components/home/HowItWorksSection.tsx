import React from "react";
import { Search, Users, Home } from "lucide-react";
import discoverImg from "../../../../assets/Discover.png";
import connectImg from "../../../../assets/Connect.png";
import moveImg from "../../../../assets/Move.png";

export const HowItWorksSection: React.FC = () => {
  return (
    <section className="relative w-full bg-[#F5F1E8] overflow-hidden pt-14 sm:pt-20 pb-16 sm:pb-24">
      {/* Top Background Soft Ambient Tint (Reference Match) */}
      <div
        className="absolute top-0 left-0 w-80 h-80 rounded-full pointer-events-none -translate-x-1/3 -translate-y-1/3"
        style={{
          background:
            "radial-gradient(circle, rgba(231, 246, 235, 0.7) 0%, rgba(231, 246, 235, 0.1) 70%, transparent 100%)",
          filter: "blur(40px)",
        }}
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 z-10">
        {/* ============================================================== */}
        {/* SECTION HEADER (Reference Image Match)                         */}
        {/* Clean, centered typography with "How It Works" pill badge      */}
        {/* ============================================================== */}
        <div className="text-center mb-12 sm:mb-16">
          {/* Top Centered Pill Badge with Subtle Accent Lines */}
          <div className="inline-flex items-center gap-3 mb-3">
            <span className="w-8 sm:w-12 h-px bg-[#D6DFD9]" />
            <span className="px-4 py-1 rounded-full bg-[#E8F2EC] text-xs sm:text-sm font-bold text-[#18392C] tracking-wide">
              How It Works
            </span>
            <span className="w-8 sm:w-12 h-px bg-[#D6DFD9]" />
          </div>

          {/* Main Headline */}
          <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-tight text-[#18392C] leading-tight">
            Your Journey to{" "}
            <span className="text-[#087C48]">Better Living</span>
          </h2>

          {/* Subtitle */}
          <p className="mt-2.5 text-sm sm:text-base text-[#52665B] font-normal max-w-md mx-auto">
            Three simple steps to find your perfect PG
          </p>
        </div>

        {/* ============================================================== */}
        {/* DESKTOP ROADMAP CONTAINER (Horizontal 3-Milestone Flow)        */}
        {/* ============================================================== */}
        <div className="relative hidden lg:block">
          {/* Continuous Curved SVG Roadmap Path connecting Milestones */}
          <div className="absolute inset-0 pointer-events-none z-0">
            <svg
              className="w-full h-[260px] overflow-visible"
              viewBox="0 0 1000 240"
              fill="none"
              preserveAspectRatio="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Single Smooth Continuous Curved Residoz Green Path */}
              {/* Segment 1: From Discover (near search badge) dipping down to Marker 1 then curving up to Connect */}
              <path
                d="M 260 100 C 310 100, 335 150, 385 150 C 435 150, 450 110, 485 110"
                stroke="#18392C"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Segment 2: From Connect (near users badge) dipping down to Marker 2 then curving up to Move */}
              <path
                d="M 605 185 C 655 185, 680 205, 730 175 C 775 145, 790 125, 830 125"
                stroke="#18392C"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Milestone Marker 1: Circular green node with center dot */}
              <circle cx="385" cy="150" r="7" fill="#F5F1E8" stroke="#18392C" strokeWidth="2.5" />
              <circle cx="385" cy="150" r="3" fill="#18392C" />

              {/* Milestone Marker 2: Circular green node with center dot */}
              <circle cx="730" cy="175" r="7" fill="#F5F1E8" stroke="#18392C" strokeWidth="2.5" />
              <circle cx="730" cy="175" r="3" fill="#18392C" />
            </svg>
          </div>

          {/* 3 Horizontal Milestones Grid */}
          <div className="grid grid-cols-3 gap-8 relative z-10 items-start">
            {/* ------------------------------------------------------------ */}
            {/* MILESTONE 01: DISCOVER                                       */}
            {/* ------------------------------------------------------------ */}
            <div className="flex flex-col items-center text-center group">
              {/* Image & Badges Container */}
              <div className="relative w-full max-w-[310px] mx-auto">
                {/* Organic Rounded Pebble Image */}
                <div className="w-full h-[215px] rounded-[38px] overflow-hidden shadow-[0_12px_28px_-6px_rgba(24,57,44,0.12)] bg-[#E8ECE9]">
                  <img
                    src={discoverImg}
                    alt="Discover verified PGs"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                </div>

                {/* Step Number Badge (Top-Left) */}
                <div className="absolute -top-3 -left-3 w-10 h-10 rounded-full bg-[#18392C] text-white font-extrabold text-sm flex items-center justify-center shadow-md border-2 border-[#F5F1E8]">
                  01
                </div>

                {/* Floating Search Icon Badge (Top-Right) */}
                <div className="absolute top-10 -right-4 w-12 h-12 rounded-2xl bg-white shadow-[0_8px_20px_rgba(24,57,44,0.14)] border border-[#E8ECE9] flex items-center justify-center text-[#18392C] z-10">
                  <Search className="w-5 h-5 text-[#18392C]" strokeWidth={2.4} />

                  {/* Playful Corner Accent Rays */}
                  <div className="absolute -top-3 -right-2 text-[#18392C] pointer-events-none select-none">
                    <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <line x1="4" y1="16" x2="10" y2="4" />
                      <line x1="14" y1="18" x2="18" y2="8" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Text Area Below Image */}
              <div className="mt-7 flex flex-col items-center">
                <span className="inline-block px-5 py-1.5 rounded-full bg-[#E2EDE6] text-[#18392C] font-bold text-base mb-2.5 shadow-2xs">
                  Discover
                </span>
                <p className="text-xs sm:text-[13.5px] text-[#52665B] leading-relaxed max-w-[270px]">
                  Find verified PGs that match your needs, budget, and location.
                </p>
              </div>
            </div>

            {/* ------------------------------------------------------------ */}
            {/* MILESTONE 02: CONNECT                                        */}
            {/* ------------------------------------------------------------ */}
            <div className="flex flex-col items-center text-center group">
              {/* Image & Badges Container */}
              <div className="relative w-full max-w-[310px] mx-auto">
                {/* Organic Rounded Pebble Image */}
                <div className="w-full h-[215px] rounded-[38px] overflow-hidden shadow-[0_12px_28px_-6px_rgba(24,57,44,0.12)] bg-[#E8ECE9]">
                  <img
                    src={connectImg}
                    alt="Connect with compatible roommates"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                </div>

                {/* Step Number Badge (Top-Left) */}
                <div className="absolute -top-3 -left-3 w-10 h-10 rounded-full bg-[#18392C] text-white font-extrabold text-sm flex items-center justify-center shadow-md border-2 border-[#F5F1E8]">
                  02
                </div>

                {/* Floating Users Icon Badge (Bottom-Right) */}
                <div className="absolute -bottom-3 -right-3 w-12 h-12 rounded-2xl bg-white shadow-[0_8px_20px_rgba(24,57,44,0.14)] border border-[#E8ECE9] flex items-center justify-center text-[#18392C] z-10">
                  <Users className="w-5 h-5 text-[#18392C]" strokeWidth={2.4} />
                </div>
              </div>

              {/* Text Area Below Image */}
              <div className="mt-7 flex flex-col items-center">
                <span className="inline-block px-5 py-1.5 rounded-full bg-[#E2EDE6] text-[#18392C] font-bold text-base mb-2.5 shadow-2xs">
                  Connect
                </span>
                <p className="text-xs sm:text-[13.5px] text-[#52665B] leading-relaxed max-w-[270px]">
                  Connect with compatible roommates and find your perfect match.
                </p>
              </div>
            </div>

            {/* ------------------------------------------------------------ */}
            {/* MILESTONE 03: MOVE                                           */}
            {/* ------------------------------------------------------------ */}
            <div className="flex flex-col items-center text-center group">
              {/* Image & Badges Container */}
              <div className="relative w-full max-w-[310px] mx-auto">
                {/* Organic Rounded Pebble Image */}
                <div className="w-full h-[215px] rounded-[38px] overflow-hidden shadow-[0_12px_28px_-6px_rgba(24,57,44,0.12)] bg-[#E8ECE9]">
                  <img
                    src={moveImg}
                    alt="Book your space, move in, and start your new journey"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                </div>

                {/* Step Number Badge (Top-Left) */}
                <div className="absolute -top-3 -left-3 w-10 h-10 rounded-full bg-[#18392C] text-white font-extrabold text-sm flex items-center justify-center shadow-md border-2 border-[#F5F1E8]">
                  03
                </div>

                {/* Floating Home Icon Badge (Bottom-Right) */}
                <div className="absolute -bottom-3 -right-3 w-12 h-12 rounded-2xl bg-white shadow-[0_8px_20px_rgba(24,57,44,0.14)] border border-[#E8ECE9] flex items-center justify-center text-[#18392C] z-10">
                  <Home className="w-5 h-5 text-[#18392C]" strokeWidth={2.4} />
                </div>

                {/* Playful Top-Right Burst Rays */}
                <div className="absolute -top-5 -right-3 text-[#18392C] pointer-events-none select-none">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <line x1="4" y1="18" x2="8" y2="6" />
                    <line x1="12" y1="20" x2="15" y2="4" />
                    <line x1="20" y1="20" x2="21" y2="8" />
                  </svg>
                </div>
              </div>

              {/* Text Area Below Image */}
              <div className="mt-7 flex flex-col items-center">
                <span className="inline-block px-5 py-1.5 rounded-full bg-[#E2EDE6] text-[#18392C] font-bold text-base mb-2.5 shadow-2xs">
                  Move
                </span>
                <p className="text-xs sm:text-[13.5px] text-[#52665B] leading-relaxed max-w-[270px]">
                  Book your space, move in, and start your new journey.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* MOBILE / TABLET ROADMAP CONTAINER (Winding Flow)               */}
        {/* ============================================================== */}
        <div className="relative lg:hidden max-w-sm sm:max-w-md mx-auto">
          {/* Vertical Winding SVG Path Connecting Steps on Mobile */}
          <div className="absolute top-28 bottom-28 left-1/2 -translate-x-1/2 w-10 pointer-events-none z-0">
            <svg
              className="w-full h-full"
              viewBox="0 0 40 600"
              fill="none"
              preserveAspectRatio="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M 20 0 C 35 100, 5 200, 20 300 C 35 400, 5 500, 20 600"
                stroke="#18392C"
                strokeWidth="2.5"
                strokeDasharray="6 6"
              />
              <circle cx="20" cy="150" r="6" fill="#F5F1E8" stroke="#18392C" strokeWidth="2.5" />
              <circle cx="20" cy="150" r="2.5" fill="#18392C" />
              <circle cx="20" cy="450" r="6" fill="#F5F1E8" stroke="#18392C" strokeWidth="2.5" />
              <circle cx="20" cy="450" r="2.5" fill="#18392C" />
            </svg>
          </div>

          <div className="space-y-12 sm:space-y-16 relative z-10">
            {/* MOBILE STEP 01 */}
            <div className="flex flex-col items-center text-center">
              <div className="relative w-full max-w-[270px] sm:max-w-[300px]">
                <div className="w-full h-[185px] sm:h-[205px] rounded-[34px] overflow-hidden shadow-md bg-[#E8ECE9]">
                  <img
                    src={discoverImg}
                    alt="Discover verified PGs"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="absolute -top-3 -left-3 w-9 h-9 rounded-full bg-[#18392C] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center shadow-md border-2 border-[#F5F1E8]">
                  01
                </div>
                <div className="absolute top-8 -right-3 w-10 h-10 rounded-xl bg-white shadow-md border border-[#E8ECE9] flex items-center justify-center text-[#18392C]">
                  <Search className="w-4 h-4 text-[#18392C]" strokeWidth={2.4} />
                </div>
              </div>
              <div className="mt-5 flex flex-col items-center">
                <span className="inline-block px-4 py-1 rounded-full bg-[#E2EDE6] text-[#18392C] font-bold text-sm sm:text-base mb-1.5 shadow-2xs">
                  Discover
                </span>
                <p className="text-xs sm:text-sm text-[#52665B] leading-relaxed max-w-[260px]">
                  Find verified PGs that match your needs, budget, and location.
                </p>
              </div>
            </div>

            {/* MOBILE STEP 02 */}
            <div className="flex flex-col items-center text-center">
              <div className="relative w-full max-w-[270px] sm:max-w-[300px]">
                <div className="w-full h-[185px] sm:h-[205px] rounded-[34px] overflow-hidden shadow-md bg-[#E8ECE9]">
                  <img
                    src={connectImg}
                    alt="Connect with compatible roommates"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="absolute -top-3 -left-3 w-9 h-9 rounded-full bg-[#18392C] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center shadow-md border-2 border-[#F5F1E8]">
                  02
                </div>
                <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-xl bg-white shadow-md border border-[#E8ECE9] flex items-center justify-center text-[#18392C]">
                  <Users className="w-4 h-4 text-[#18392C]" strokeWidth={2.4} />
                </div>
              </div>
              <div className="mt-5 flex flex-col items-center">
                <span className="inline-block px-4 py-1 rounded-full bg-[#E2EDE6] text-[#18392C] font-bold text-sm sm:text-base mb-1.5 shadow-2xs">
                  Connect
                </span>
                <p className="text-xs sm:text-sm text-[#52665B] leading-relaxed max-w-[260px]">
                  Connect with compatible roommates and find your perfect match.
                </p>
              </div>
            </div>

            {/* MOBILE STEP 03 */}
            <div className="flex flex-col items-center text-center">
              <div className="relative w-full max-w-[270px] sm:max-w-[300px]">
                <div className="w-full h-[185px] sm:h-[205px] rounded-[34px] overflow-hidden shadow-md bg-[#E8ECE9]">
                  <img
                    src={moveImg}
                    alt="Book your space, move in, and start your new journey"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="absolute -top-3 -left-3 w-9 h-9 rounded-full bg-[#18392C] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center shadow-md border-2 border-[#F5F1E8]">
                  03
                </div>
                <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-xl bg-white shadow-md border border-[#E8ECE9] flex items-center justify-center text-[#18392C]">
                  <Home className="w-4 h-4 text-[#18392C]" strokeWidth={2.4} />
                </div>
              </div>
              <div className="mt-5 flex flex-col items-center">
                <span className="inline-block px-4 py-1 rounded-full bg-[#E2EDE6] text-[#18392C] font-bold text-sm sm:text-base mb-1.5 shadow-2xs">
                  Move
                </span>
                <p className="text-xs sm:text-sm text-[#52665B] leading-relaxed max-w-[260px]">
                  Book your space, move in, and start your new journey.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
