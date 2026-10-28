import React from "react";
import { AlertTriangle, AlertCircle, ArrowUp, ArrowDown } from "lucide-react";
import type { EnquiryPriority } from "../../../types/enquiry.types";

interface EnquiryPriorityBadgeProps {
  priority: EnquiryPriority | string;
  size?: "sm" | "md";
}

export const EnquiryPriorityBadge: React.FC<EnquiryPriorityBadgeProps> = ({
  priority,
  size = "md",
}) => {
  const normalized = (priority || "").toUpperCase();

  const getPriorityConfig = () => {
    switch (normalized) {
      case "URGENT":
        return {
          label: "Urgent",
          bg: "bg-rose-50 text-rose-700 border-rose-200",
          icon: AlertTriangle,
          iconColor: "text-rose-600",
        };
      case "HIGH":
        return {
          label: "High",
          bg: "bg-orange-50 text-orange-700 border-orange-200",
          icon: AlertCircle,
          iconColor: "text-orange-600",
        };
      case "MEDIUM":
        return {
          label: "Medium",
          bg: "bg-sky-50 text-sky-700 border-sky-200",
          icon: ArrowUp,
          iconColor: "text-sky-600",
        };
      case "LOW":
        return {
          label: "Low",
          bg: "bg-slate-50 text-slate-600 border-slate-200",
          icon: ArrowDown,
          iconColor: "text-slate-400",
        };
      default:
        return {
          label: priority || "Normal",
          bg: "bg-gray-50 text-gray-600 border-gray-200",
          icon: ArrowDown,
          iconColor: "text-gray-400",
        };
    }
  };

  const config = getPriorityConfig();
  const Icon = config.icon;

  const sizeClasses = {
    sm: "text-[10px] px-2 py-0.5 gap-1",
    md: "text-xs px-2.5 py-1 gap-1.5",
  };

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border shadow-2xs whitespace-nowrap select-none ${config.bg} ${sizeClasses[size]}`}
    >
      <Icon size={size === "sm" ? 11 : 13} className={config.iconColor} />
      <span>{config.label}</span>
    </span>
  );
};

export default EnquiryPriorityBadge;
