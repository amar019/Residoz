import React from "react";
import {
  Wrench,
  AlertOctagon,
  Receipt,
  UtensilsCrossed,
  Wifi,
  Sparkles,
  ShieldAlert,
  HelpCircle,
} from "lucide-react";
import type { EnquiryCategory } from "../../../types/enquiry.types";

interface EnquiryCategoryBadgeProps {
  category: EnquiryCategory | string;
  size?: "sm" | "md";
}

export const EnquiryCategoryBadge: React.FC<EnquiryCategoryBadgeProps> = ({
  category,
  size = "md",
}) => {
  const normalized = (category || "").toUpperCase();

  const getCategoryDetails = () => {
    switch (normalized) {
      case "MAINTENANCE":
        return {
          label: "Maintenance",
          icon: Wrench,
          bg: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
          iconColor: "text-emerald-600",
        };
      case "COMPLAINT":
        return {
          label: "Complaint",
          icon: AlertOctagon,
          bg: "bg-rose-50 text-rose-800 border-rose-200/80",
          iconColor: "text-rose-600",
        };
      case "BILLING":
        return {
          label: "Billing / Rent",
          icon: Receipt,
          bg: "bg-purple-50 text-purple-800 border-purple-200/80",
          iconColor: "text-purple-600",
        };
      case "FOOD":
        return {
          label: "Food & Mess",
          icon: UtensilsCrossed,
          bg: "bg-amber-50 text-amber-800 border-amber-200/80",
          iconColor: "text-amber-600",
        };
      case "INTERNET":
        return {
          label: "Wi-Fi & Network",
          icon: Wifi,
          bg: "bg-indigo-50 text-indigo-800 border-indigo-200/80",
          iconColor: "text-indigo-600",
        };
      case "CLEANING":
        return {
          label: "Housekeeping",
          icon: Sparkles,
          bg: "bg-teal-50 text-teal-800 border-teal-200/80",
          iconColor: "text-teal-600",
        };
      case "SECURITY":
        return {
          label: "Security",
          icon: ShieldAlert,
          bg: "bg-red-50 text-red-800 border-red-200/80",
          iconColor: "text-red-600",
        };
      default:
        return {
          label: category ? category.charAt(0).toUpperCase() + category.slice(1).toLowerCase() : "General",
          icon: HelpCircle,
          bg: "bg-slate-50 text-slate-700 border-slate-200",
          iconColor: "text-slate-500",
        };
    }
  };

  const details = getCategoryDetails();
  const Icon = details.icon;

  const sizeClasses = {
    sm: "text-[10.5px] px-2 py-0.5 gap-1",
    md: "text-xs px-2.5 py-1 gap-1.5",
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-lg border shadow-2xs whitespace-nowrap select-none ${details.bg} ${sizeClasses[size]}`}
    >
      <Icon size={size === "sm" ? 11 : 13} className={details.iconColor} />
      <span>{details.label}</span>
    </span>
  );
};

export default EnquiryCategoryBadge;
