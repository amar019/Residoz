import React from "react";
import loaderImg from "../../assets/Loader.png";

interface PageLoaderProps {
  message?: string;
  subMessage?: string;
  minHeight?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * PageLoader
 * Senior UI/UX designed branded loader for Residoz.
 * - Clean dual-ring precision horological SVG animation
 * - Gradient brand green stroke (#24543F -> #10B981) with smooth rounded caps
 * - Floating white logo medallion with subtle micro-pulse
 * - Clean typography and indeterminate progress bar
 * - Eliminates blurry/muddy smudges and empty blank containers
 */
export const PageLoader: React.FC<PageLoaderProps> = ({
  message,
  subMessage,
  minHeight = "min-h-[280px]",
  size = "md",
  className = "",
}) => {
  const isSm = size === "sm";
  const ringSize = isSm ? "w-16 h-16" : "w-24 h-24";
  const badgeSize = isSm ? "w-10 h-10 p-2" : "w-14 h-14 p-2.5";

  return (
    <div
      className={`w-full flex flex-col items-center justify-center p-6 ${minHeight} ${className} animate-in fade-in duration-200 select-none`}
      role="status"
      aria-live="polite"
    >
      {/* Precision Circular Spinner Graphic */}
      <div className={`relative ${ringSize} flex items-center justify-center`}>
        {/* Subtle Static Background Track */}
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
            stroke="#24543F"
            strokeWidth="2.5"
            strokeOpacity="0.10"
          />
        </svg>

        {/* Counter-Orbiting Fine Accent Ring (Dashed Precision) */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none animate-residoz-spin-reverse opacity-40"
          viewBox="0 0 100 100"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r="38"
            stroke="#10B981"
            strokeWidth="1.2"
            strokeDasharray="4 8"
          />
        </svg>

        {/* Primary Rotating Gradient Arc */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none animate-residoz-spin"
          viewBox="0 0 100 100"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="residozSpinnerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#24543F" />
              <stop offset="60%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#34D399" />
            </linearGradient>
          </defs>
          <circle
            cx="50"
            cy="50"
            r="44"
            stroke="url(#residozSpinnerGrad)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="276.46"
            strokeDashoffset="180"
          />
        </svg>

        {/* Center Floating White Badge with Crisp Logo */}
        <div
          className={`relative ${badgeSize} rounded-full bg-white border border-[#E5EAE5] flex items-center justify-center shadow-[0_4px_14px_rgba(36,84,63,0.08)] animate-residoz-logo-pulse`}
        >
          <img
            src={loaderImg}
            alt="Residoz"
            className="w-full h-full object-contain filter drop-shadow-[0_1px_2px_rgba(36,84,63,0.15)] select-none pointer-events-none"
          />
        </div>
      </div>

      {/* Optional Clean Typography & Indeterminate Progress */}
      {(message || subMessage) && (
        <div className="flex flex-col items-center text-center mt-3.5 max-w-xs">
          {message && (
            <p className="text-[13px] font-bold text-slate-800 tracking-tight leading-snug">
              {message}
            </p>
          )}
          {subMessage && (
            <p className="text-[11px] font-medium text-slate-500 mt-0.5 leading-relaxed">
              {subMessage}
            </p>
          )}
          {/* Thin indeterminate gradient progress slider */}
          <div className="w-28 h-1 bg-[#E8F5ED] rounded-full overflow-hidden mt-3 relative">
            <div className="absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-[#24543F] to-transparent rounded-full animate-indeterminate-slide" />
          </div>
        </div>
      )}
    </div>
  );
};

export default PageLoader;
