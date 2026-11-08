import React from "react";
import loaderImg from "../../assets/Loader.png";

interface PageLoaderProps {
  message?: string;
  subMessage?: string;
  minHeight?: string;
  className?: string;
}

export const PageLoader: React.FC<PageLoaderProps> = ({
  minHeight = "min-h-[380px]",
  className = "",
}) => {
  return (
    <div
      className={`w-full flex items-center justify-center p-6 sm:p-8 ${minHeight} ${className} animate-in fade-in duration-200 select-none`}
    >
      {/* Central Loading Graphic */}
      <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center">
        {/* Soft Brand Green Ambient Glow (#28513D) */}
        <div
          className="absolute w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#28513D]/15 blur-xl pointer-events-none animate-residoz-glow-pulse"
          aria-hidden="true"
        />

        {/* Secondary Static Ring: Subtle Muted Green Complete Circular Track */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 100"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r="44"
            stroke="#28513D"
            strokeWidth="2.5"
            strokeOpacity="0.16"
          />
        </svg>

        {/* Primary Rotating Ring: Smooth Elegant Residoz Brand Green (#28513D) Circular Arc */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none animate-residoz-spin"
          viewBox="0 0 100 100"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r="44"
            stroke="#28513D"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="276.46"
            strokeDashoffset="190"
          />
        </svg>

        {/* Center Circular Badge with Subtle Pulsing Residoz Logo */}
        <div className="relative w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-white border border-[#D9DED7] p-3 flex items-center justify-center shadow-xs animate-residoz-logo-pulse">
          <img
            src={loaderImg}
            alt="Residoz"
            className="w-full h-full object-contain filter drop-shadow-[0_2px_4px_rgba(40,122,91,0.12)] select-none pointer-events-none"
          />
        </div>
      </div>
    </div>
  );
};

export default PageLoader;
