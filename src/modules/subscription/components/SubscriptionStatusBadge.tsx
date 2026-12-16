import React from "react";
import { Clock, AlertTriangle, AlertCircle, Sparkles } from "lucide-react";
import type { SubscriptionStatus } from "../../../types/subscription.types";

interface SubscriptionStatusBadgeProps {
  status: SubscriptionStatus | string;
  className?: string;
  showIcon?: boolean;
  size?: "sm" | "md" | "lg";
}

export const SubscriptionStatusBadge: React.FC<SubscriptionStatusBadgeProps> = ({
  status,
  className = "",
  showIcon = true,
  size = "md",
}) => {
  const sizeClasses = {
    sm: "text-[10px] px-2 py-0.5 gap-1",
    md: "text-xs px-2.5 py-1 gap-1.5",
    lg: "text-xs px-3.5 py-1.5 gap-2",
  }[size];

  switch (status) {
    case "ACTIVE":
      return (
        <span
          className={`inline-flex items-center font-bold rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs ${sizeClasses} ${className}`}
        >
          {showIcon && (
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          )}
          <span>Active Subscription</span>
        </span>
      );

    case "TRIAL":
      return (
        <span
          className={`inline-flex items-center font-bold rounded-full bg-gradient-to-r from-[#F5F1E8] to-[#FBF6F0] text-[#28513D] border border-[#D9DED7] shadow-2xs ${sizeClasses} ${className}`}
        >
          {showIcon && <Sparkles size={size === "sm" ? 11 : 13} className="text-[#28513D]" />}
          <span>45-Day Free Trial</span>
        </span>
      );

    case "PENDING_VERIFICATION":
      return (
        <span
          className={`inline-flex items-center font-bold rounded-full bg-blue-50 text-blue-800 border border-blue-200 shadow-2xs ${sizeClasses} ${className}`}
        >
          {showIcon && <Clock size={13} className="text-blue-600 animate-spin" />}
          <span>Verification In Progress</span>
        </span>
      );

    case "GRACE_PERIOD":
      return (
        <span
          className={`inline-flex items-center font-bold rounded-full bg-amber-50 text-amber-800 border border-amber-200 shadow-2xs ${sizeClasses} ${className}`}
        >
          {showIcon && <AlertTriangle size={13} className="text-amber-600" />}
          <span>Grace Period</span>
        </span>
      );

    case "EXPIRED":
      return (
        <span
          className={`inline-flex items-center font-bold rounded-full bg-rose-50 text-rose-800 border border-rose-200 shadow-2xs ${sizeClasses} ${className}`}
        >
          {showIcon && <AlertCircle size={13} className="text-rose-600" />}
          <span>Expired (Read-Only)</span>
        </span>
      );

    default:
      return (
        <span
          className={`inline-flex items-center font-semibold rounded-full bg-slate-100 text-slate-700 border border-slate-200 ${sizeClasses} ${className}`}
        >
          {status}
        </span>
      );
  }
};
