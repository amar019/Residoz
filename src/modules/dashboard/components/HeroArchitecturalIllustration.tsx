import React from "react";
import heroBuildingImg from "../../../assets/pg-modern-building.png";

interface HeroArchitecturalIllustrationProps {
  className?: string;
}

/**
 * HeroArchitecturalIllustration
 * Renders the modern PG residential building asset on the right side
 * of the Dashboard Overview dark green hero banner with soft radial/gradient masking.
 *
 * Uses pg-modern-building.png with object-contain and natural soft-fade edge masking,
 * positioned behind the content layer with pointer-events-none.
 */
export const HeroArchitecturalIllustration: React.FC<HeroArchitecturalIllustrationProps> = ({
  className = "",
}) => {
  return (
    <div
      className={`absolute right-0 lg:right-52 xl:right-56 top-0 bottom-0 w-full sm:w-3/5 lg:w-[42%] xl:w-[38%] pointer-events-none select-none z-0 overflow-hidden flex items-center justify-center lg:justify-end opacity-20 sm:opacity-35 lg:opacity-95 transition-opacity duration-300 ${className}`}
      aria-hidden="true"
    >
      {/* Subtle warm-emerald ambient spotlight behind the architectural illustration */}
      <div className="absolute right-8 top-1/2 -translate-y-1/2 w-72 h-56 rounded-full bg-[#A8E8BE]/15 blur-3xl pointer-events-none" />

      {/* Main Residential PG Building Asset with Soft Natural Gradient Fade into Dark Green Banner */}
      <div
        className="relative h-full w-full flex items-center justify-center lg:justify-end"
        style={{
          maskImage:
            "radial-gradient(ellipse 76% 84% at 56% 52%, rgba(0,0,0,1) 42%, rgba(0,0,0,0.65) 64%, transparent 94%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 76% 84% at 56% 52%, rgba(0,0,0,1) 42%, rgba(0,0,0,0.65) 64%, transparent 94%)",
        }}
      >
        <img
          src={heroBuildingImg}
          alt="Modern Residential PG Building"
          className="h-[96%] max-h-[195px] w-auto object-contain rounded-2xl filter drop-shadow-[0_12px_28px_rgba(0,0,0,0.28)]"
          style={{
            maskImage:
              "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,1) 8%, rgba(0,0,0,1) 90%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,1) 8%, rgba(0,0,0,1) 90%, transparent 100%)",
          }}
        />
      </div>
    </div>
  );
};

export default HeroArchitecturalIllustration;