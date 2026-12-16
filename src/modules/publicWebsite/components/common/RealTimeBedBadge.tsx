import React from "react";
import { Bed, Flame, CheckCircle2, AlertCircle } from "lucide-react";
import type { PublicPgListing, PublicPgDetail } from "../../types/publicPg.types";
import { getBedAvailabilityStatus } from "../../utils/bedAvailabilityUtils";

interface RealTimeBedBadgeProps {
  pg?: PublicPgListing | PublicPgDetail | any;
  size?: "sm" | "md" | "lg";
  className?: string;
  showSubLabel?: boolean;
}

export const RealTimeBedBadge: React.FC<RealTimeBedBadgeProps> = ({
  pg,
  size = "md",
  className = "",
  showSubLabel = false,
}) => {
  const status = getBedAvailabilityStatus(pg);

  // If no genuine availability data exists, return null so we don't display fake data
  if (!status.hasData) return null;

  const sizeClasses = {
    sm: "px-2 py-0.5 text-[10px] gap-1",
    md: "px-2.5 py-1 text-[11px] gap-1.5",
    lg: "px-3.5 py-1.5 text-xs gap-2",
  }[size];

  const iconSizes = {
    sm: 11,
    md: 12,
    lg: 14,
  }[size];

  // Tone styling
  const toneStyles = {
    urgent:
      "bg-[#FFF3E0] text-[#9A3412] border border-[#FED7AA] shadow-2xs font-extrabold",
    available:
      "bg-[#EAF4EF] text-[#28513D] border border-[#C5DCCE] shadow-2xs font-bold",
    soldOut:
      "bg-slate-100 text-slate-600 border border-slate-200 shadow-2xs font-bold",
    unspecified:
      "bg-white/95 text-gray-700 border border-gray-200 shadow-2xs font-semibold",
  }[status.badgeTone];

  const renderIcon = () => {
    switch (status.badgeTone) {
      case "urgent":
        return <Flame size={iconSizes} className="text-[#EA580C] shrink-0 animate-bounce" />;
      case "available":
        return <Bed size={iconSizes} className="text-[#28513D] shrink-0" />;
      case "soldOut":
        return <AlertCircle size={iconSizes} className="text-slate-400 shrink-0" />;
      default:
        return <CheckCircle2 size={iconSizes} className="text-gray-400 shrink-0" />;
    }
  };

  return (
    <div className={`inline-flex flex-col ${className}`}>
      <span
        className={`inline-flex items-center rounded-full leading-none tracking-tight select-none transition-all ${sizeClasses} ${toneStyles}`}
      >
        {renderIcon()}
        <span>{status.statusLabel}</span>
        {status.isUrgent && (
          <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C] animate-ping ml-0.5" />
        )}
      </span>
      {showSubLabel && status.subLabel && (
        <span className="text-[10px] text-gray-500 font-medium mt-1">
          {status.subLabel}
        </span>
      )}
    </div>
  );
};

export default RealTimeBedBadge;

