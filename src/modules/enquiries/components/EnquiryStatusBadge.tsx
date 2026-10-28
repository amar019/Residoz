import React from "react";
import type { EnquiryStatus } from "../../../types/enquiry.types";

interface EnquiryStatusBadgeProps {
  status: EnquiryStatus | string;
  size?: "sm" | "md" | "lg";
}

export const EnquiryStatusBadge: React.FC<EnquiryStatusBadgeProps> = ({
  status,
  size = "md",
}) => {
  const normalizedStatus = (status || "").toUpperCase();

  const getStatusConfig = () => {
    switch (normalizedStatus) {
      case "OPEN":
        return {
          label: "Open",
          bg: "bg-blue-50 text-blue-700 border-blue-200",
          dot: "bg-blue-500",
        };
      case "IN_PROGRESS":
        return {
          label: "In Progress",
          bg: "bg-amber-50 text-amber-700 border-amber-200",
          dot: "bg-amber-500 animate-pulse",
        };
      case "RESOLVED":
        return {
          label: "Resolved",
          bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
          dot: "bg-emerald-500",
        };
      case "CLOSED":
        return {
          label: "Closed",
          bg: "bg-slate-100 text-slate-700 border-slate-300",
          dot: "bg-slate-400",
        };
      default:
        return {
          label: status || "Unknown",
          bg: "bg-gray-100 text-gray-700 border-gray-200",
          dot: "bg-gray-400",
        };
    }
  };

  const config = getStatusConfig();

  const sizeClasses = {
    sm: "text-[10px] px-2 py-0.5 gap-1",
    md: "text-xs px-2.5 py-1 gap-1.5",
    lg: "text-sm px-3 py-1.5 gap-2",
  };

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border shadow-2xs whitespace-nowrap select-none ${config.bg} ${sizeClasses[size]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      <span>{config.label}</span>
    </span>
  );
};

export default EnquiryStatusBadge;
