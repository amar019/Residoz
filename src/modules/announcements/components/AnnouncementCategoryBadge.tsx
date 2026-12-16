import React from "react";
import {
  Info,
  Wrench,
  UtensilsCrossed,
  ShieldAlert,
  Calendar,
  AlertTriangle,
} from "lucide-react";
import type { AnnouncementCategory } from "../../../types/announcement.types";

interface Props {
  category: AnnouncementCategory;
  className?: string;
  showIcon?: boolean;
}

const CATEGORY_CONFIG: Record<
  AnnouncementCategory,
  {
    bg: string;
    border: string;
    text: string;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
  }
> = {
  GENERAL: {
    bg: "bg-slate-100",
    border: "border-slate-200",
    text: "text-slate-700",
    label: "General Notice",
    icon: Info,
  },
  MAINTENANCE: {
    bg: "bg-amber-50",
    border: "border-amber-200",
    text: "text-amber-800",
    label: "Maintenance",
    icon: Wrench,
  },
  FOOD: {
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    text: "text-emerald-800",
    label: "Food & Mess",
    icon: UtensilsCrossed,
  },
  RULE_UPDATE: {
    bg: "bg-indigo-50",
    border: "border-indigo-200",
    text: "text-indigo-800",
    label: "Rule Update",
    icon: ShieldAlert,
  },
  EVENT: {
    bg: "bg-purple-50",
    border: "border-purple-200",
    text: "text-purple-800",
    label: "Event & Activity",
    icon: Calendar,
  },
  URGENT: {
    bg: "bg-rose-50",
    border: "border-rose-300",
    text: "text-rose-800 font-bold",
    label: "Urgent Alert",
    icon: AlertTriangle,
  },
};

export const AnnouncementCategoryBadge: React.FC<Props> = ({
  category,
  className = "",
  showIcon = true,
}) => {
  const config = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.GENERAL;
  const IconComponent = config.icon;

  return (
    <span
      className={`h-6 inline-flex items-center gap-1.5 px-2.5 rounded-full text-[11px] font-semibold border leading-none shrink-0 ${config.bg} ${config.border} ${config.text} ${className}`}
    >
      {showIcon && <IconComponent size={11} className="shrink-0" />}
      <span>{config.label}</span>
    </span>
  );
};

export default AnnouncementCategoryBadge;

