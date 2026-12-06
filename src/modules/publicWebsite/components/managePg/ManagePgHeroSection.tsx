import React from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  ArrowRight,
  Home,
  Users,
  TrendingUp,
} from "lucide-react";
import heroManagerImg from "../../../../assets/Confident Professional in a Sunlit Shared Room.png";
import { HeroWaveDivider } from "../home/HeroWaveDivider";

export const ManagePgHeroSection: React.FC = () => {
  const handleScrollToFeatures = () => {
    const el = document.getElementById("features");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className="relative w-full bg-[#F5F1E8] pt-6 sm:pt-10 lg:pt-14 pb-16 sm:pb-20 lg:pb-24 overflow-hidden">
      {/* Background Subtle Geometric Wireframe Circles & Ambient Glows */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <svg
          className="absolute inset-0 w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
        >
          {/* Subtle concentric circles and curves matching reference */}
          <ellipse
            cx="28%"
            cy="28%"
            rx="420"
            ry="240"
            stroke="#28513D"
            strokeOpacity="0.08"
            strokeWidth="1.2"
            fill="none"
          />
          <circle
            cx="40%"
            cy="15%"
            r="320"
            stroke="#28513D"
            strokeOpacity="0.06"
            strokeWidth="1.2"
            fill="none"
          />
          <ellipse
            cx="65%"
            cy="35%"
            rx="560"
            ry="380"
            stroke="#28513D"
            strokeOpacity="0.05"
            strokeWidth="1.2"
            fill="none"
          />
        </svg>

        {/* Soft Sage Ambient Glow Blobs */}
        <div className="absolute -top-16 left-1/4 w-[500px] h-[500px] bg-[#E2EDE5]/50 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 -right-20 w-[420px] h-[420px] bg-[#D9DED7]/40 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">

          {/* Left Column: Copy & Actions (7 Cols on desktop) */}
          <div className="lg:col-span-7 flex flex-col items-start space-y-5 sm:space-y-7">

            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-bold bg-[#E7EEE8] text-[#19382A] border border-[#28513D]/15 shadow-2xs tracking-wider uppercase">
              <ShieldCheck className="w-4 h-4 text-[#28513D] shrink-0" />
              <span>Smart PG Management Application</span>
            </div>

            {/* Headline */}
            <h1 className="text-3xl sm:text-4xl lg:text-[54px] xl:text-[62px] font-black tracking-tight font-display text-[#17251D] leading-[1.12]">
              Manage Your PG <br className="hidden sm:inline" />
              Smarter with{" "}
              <span className="text-[#28513D]">Residoz.</span>
            </h1>

            {/* Description */}
            <p className="text-sm sm:text-lg text-[#475569] max-w-xl font-normal leading-relaxed">
              Manage properties, rooms, residents and rent records effortlessly.
              Everything you need to run your PG, right at your fingertips.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 pt-1 sm:pt-2 w-full sm:w-auto">
              <Link
                to="/list-your-pg"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[46px] rounded-full text-sm font-bold text-white bg-[#28513D] hover:bg-[#19382A] shadow-sm hover:shadow-md transition-all duration-200 group"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>

              <button
                type="button"
                onClick={handleScrollToFeatures}
                className="inline-flex items-center justify-center px-7 py-3.5 min-h-[46px] rounded-full text-sm font-bold text-[#17251D] bg-white hover:bg-[#F5F1E8] border border-[#17251D] shadow-2xs transition-all duration-200 cursor-pointer"
              >
                Explore Features
              </button>
            </div>

            {/* Micro Highlights Row */}
            <div className="pt-2 sm:pt-6 w-full max-w-xl">
              <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:gap-6 py-2">
                {/* 1. Easy Property Management */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white border border-[#D9DED7] flex items-center justify-center text-[#28513D] shadow-2xs shrink-0">
                    <Home className="w-4 h-4 text-[#28513D]" />
                  </div>
                  <div className="text-[11px] sm:text-[13px] font-bold text-[#17251D] leading-snug">
                    <span>Easy Property</span>
                    <span className="block font-semibold text-slate-600">Management</span>
                  </div>
                </div>

                {/* Vertical Divider */}
                <div className="hidden sm:block h-8 w-px bg-[#D9CEC3]" />

                {/* 2. Resident Management */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white border border-[#D9DED7] flex items-center justify-center text-[#28513D] shadow-2xs shrink-0">
                    <Users className="w-4 h-4 text-[#28513D]" />
                  </div>
                  <div className="text-[11px] sm:text-[13px] font-bold text-[#17251D] leading-snug">
                    <span>Resident</span>
                    <span className="block font-semibold text-slate-600">Management</span>
                  </div>
                </div>

                {/* Vertical Divider */}
                <div className="hidden sm:block h-8 w-px bg-[#D9CEC3]" />

                {/* 3. Rent Tracking */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white border border-[#D9DED7] flex items-center justify-center text-[#28513D] shadow-2xs shrink-0">
                    <TrendingUp className="w-4 h-4 text-[#28513D]" />
                  </div>
                  <div className="text-[11px] sm:text-[13px] font-bold text-[#17251D] leading-snug">
                    <span>Rent</span>
                    <span className="block sm:inline sm:ml-1 font-semibold sm:font-bold text-slate-600 sm:text-[#17251D]">Tracking</span>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Hero Visual Mockup with Floating UI Cards (5 Cols on desktop) */}
          <div className="lg:col-span-5 relative flex items-center justify-center mt-2 lg:mt-0">

            {/* Visual Frame */}
            <div className="relative w-full max-w-[480px] lg:max-w-none">

              {/* Main Image Container */}
              <div className="relative rounded-[28px] sm:rounded-[36px] overflow-hidden shadow-2xl border-4 border-white/90 bg-white">
                <img
                  src={heroManagerImg}
                  alt="PG Manager using Residoz software"
                  className="w-full h-[260px] sm:h-[400px] lg:h-[460px] object-cover object-center"
                />
                {/* Subtle soft vignette overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent pointer-events-none" />
              </div>







            </div>

          </div>

        </div>
      </div>

      {/* Scalloped Organic Wave Divider at the bottom for smooth transition to white */}
      <HeroWaveDivider />
    </section>
  );
};

export default ManagePgHeroSection;

