import React from "react";
import heroBuildingImg from "../../../assets/pg-modern-building.png";

interface HeroArchitecturalIllustrationProps {
  className?: string;
}

/**
 * HeroArchitecturalIllustration
 * Renders the new modern PG residential building asset on the right side
 * of the Dashboard Overview hero banner with soft gradient fades into the mint canvas (#EDF7F1).
 *
 * Uses pg-modern-building.png with object-contain and natural soft-fade edge masking,
 * positioned behind the content layer with pointer-events-none.
 */
export const HeroArchitecturalIllustration: React.FC<HeroArchitecturalIllustrationProps> = ({
  className = "",
}) => {
  return (
    <div
      className={`absolute right-0 lg:right-52 xl:right-56 top-0 bottom-0 w-full sm:w-3/5 lg:w-[42%] xl:w-[38%] pointer-events-none select-none z-0 overflow-hidden flex items-center justify-center lg:justify-end opacity-25 sm:opacity-40 lg:opacity-100 transition-opacity duration-300 ${className}`}
      aria-hidden="true"
    >
      {/* Background soft ambient radial mint glow */}
      <div className="absolute right-6 top-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none" />

      {/* Main Residential PG Building Asset with Soft Natural Gradient Fade into Mint Background (#EDF7F1) */}
      <div
        className="relative h-full w-full flex items-center justify-center lg:justify-end"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.5) 8%, rgba(0,0,0,1) 20%, rgba(0,0,0,1) 88%, rgba(0,0,0,0.5) 96%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.5) 8%, rgba(0,0,0,1) 20%, rgba(0,0,0,1) 88%, rgba(0,0,0,0.5) 96%, transparent 100%)",
        }}
      >
        <img
          src={heroBuildingImg}
          alt="Modern Residential PG Building"
          className="h-[96%] max-h-[195px] w-auto object-contain filter drop-shadow-[0_8px_20px_rgba(36,84,63,0.10)]"
          style={{
            maskImage:
              "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,1) 5%, rgba(0,0,0,1) 94%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,1) 5%, rgba(0,0,0,1) 94%, transparent 100%)",
          }}
        />
      </div>
    </div>
  );
};

export default HeroArchitecturalIllustration;