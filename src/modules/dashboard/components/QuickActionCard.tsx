import React from "react";
import { ArrowRight, type LucideIcon } from "lucide-react";

export type CardTheme = "green" | "amber" | "rose" | "blue";

interface QuickActionCardProps {
  title: string;
  value: number | string;
  statusText: string;
  icon: LucideIcon;
  theme: CardTheme;
  assetSrc: string;
  assetAlt?: string;
  isLoading?: boolean;
  onClick?: () => void;
  className?: string;
}

const THEME_STYLES: Record<
  CardTheme,
  {
    cardBorder: string;
    cardHover: string;
    iconBg: string;
    pillBg: string;
    numberColor: string;
  }
> = {
  green: {
    cardBorder: "border-[#E5EFE7]",
    cardHover: "hover:border-[#24543F]/40 hover:shadow-[0_4px_12px_rgba(36,84,63,0.08)]",
    iconBg: "bg-[#E3F4EA] text-[#24543F]",
    pillBg: "bg-[#E8F5ED] text-[#24543F] group-hover:bg-[#d8eedf]",
    numberColor: "text-slate-900",
  },
  amber: {
    cardBorder: "border-[#FDEBD8]",
    cardHover: "hover:border-[#D97706]/40 hover:shadow-[0_4px_12px_rgba(217,119,6,0.08)]",
    iconBg: "bg-[#FEF0E2] text-[#D97706]",
    pillBg: "bg-[#FEF3C7] text-[#B45309] group-hover:bg-[#fde68a]",
    numberColor: "text-slate-900",
  },
  rose: {
    cardBorder: "border-[#FCE2E5]",
    cardHover: "hover:border-[#DC2626]/40 hover:shadow-[0_4px_12px_rgba(220,38,38,0.08)]",
    iconBg: "bg-[#FEE8EA] text-[#DC2626]",
    pillBg: "bg-[#FFE4E6] text-[#BE123C] group-hover:bg-[#fecdd3]",
    numberColor: "text-[#DC2626]",
  },
  blue: {
    cardBorder: "border-[#E1EFFF]",
    cardHover: "hover:border-[#0284C7]/40 hover:shadow-[0_4px_12px_rgba(2,132,199,0.08)]",
    iconBg: "bg-[#E0F0FE] text-[#0284C7]",
    pillBg: "bg-[#E0F2FE] text-[#0369A1] group-hover:bg-[#bae6fd]",
    numberColor: "text-slate-900",
  },
};

/**
 * QuickActionCard
 * Renders an operational action card matching the exact visual design of the reference SaaS dashboard.
 * Features:
 * - Circular icon badge in theme color
 * - Title and prominent metric number
 * - Action pill with right navigation arrow
 * - Right-aligned masked 3D asset fading seamlessly into the background
 */
export const QuickActionCard: React.FC<QuickActionCardProps> = ({
  title,
  value,
  statusText,
  icon: Icon,
  theme,
  assetSrc,
  assetAlt = "",
  isLoading = false,
  onClick,
  className = "",
}) => {
  const styles = THEME_STYLES[theme];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative w-full h-[78px] bg-white rounded-2xl border ${styles.cardBorder} p-3.5 flex items-center justify-between text-left shadow-[0_1px_3px_rgba(0,0,0,0.02)] transition-all duration-200 cursor-pointer overflow-hidden select-none ${styles.cardHover} ${className}`}
    >
      {/* Left Data Content */}
      <div className="relative z-10 flex items-center gap-3 min-w-0 pr-2">
        {/* Left Circular Icon Badge */}
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${styles.iconBg}`}
        >
          <Icon size={19} strokeWidth={2.2} />
        </div>

        {/* Metric Info */}
        <div className="min-w-0 flex flex-col justify-center">
          <p className="text-[12px] font-semibold text-slate-600 truncate leading-tight">
            {title}
          </p>
          <div className="flex items-center gap-2 mt-1">
            {isLoading ? (
              <span className="inline-block w-8 h-6 bg-slate-100 animate-pulse rounded-md" />
            ) : (
              <span
                className={`text-2xl font-black tracking-tight leading-none ${styles.numberColor}`}
              >
                {value}
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold transition-colors duration-150 shrink-0 ${styles.pillBg}`}
            >
              <span>{statusText}</span>
              <ArrowRight
                size={11}
                className="transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </span>
          </div>
        </div>
      </div>

      {/* Right Decorative Asset with Smooth Alpha Mask */}
      <div className="absolute right-0 top-0 bottom-0 h-full w-[88px] sm:w-[94px] pointer-events-none select-none flex items-center justify-end overflow-hidden z-0">
        <img
          src={assetSrc}
          alt={assetAlt}
          className="h-full w-auto object-contain object-right filter drop-shadow-[0_2px_6px_rgba(0,0,0,0.05)] transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    </button>
  );
};

export default QuickActionCard;
