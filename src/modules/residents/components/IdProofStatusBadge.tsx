import React from "react";
import { ShieldCheck, Clock, FileText, XCircle } from "lucide-react";
import type { IdProofStatus } from "../../../types/management.types";

interface IdProofStatusBadgeProps {
  status?: IdProofStatus | string;
  rejectionReason?: string | null;
  size?: "sm" | "md";
  showReasonTooltip?: boolean;
  className?: string;
}

export const IdProofStatusBadge: React.FC<IdProofStatusBadgeProps> = ({
  status = "NOT_UPLOADED",
  rejectionReason,
  size = "md",
  showReasonTooltip = true,
  className = "",
}) => {
  const normStatus = (status || "NOT_UPLOADED").toUpperCase() as IdProofStatus;

  const isSmall = size === "sm";
  const iconSize = isSmall ? 10 : 12;

  switch (normStatus) {
    case "VERIFIED":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-bold uppercase tracking-wider rounded-full border shadow-2xs transition ${
            isSmall ? "px-2 py-0.5 text-[9px]" : "px-2.5 py-1 text-[10px]"
          } bg-emerald-50 text-emerald-700 border-emerald-200/80 ${className}`}
          title="Document has been verified and approved"
        >
          <ShieldCheck size={iconSize} className="text-emerald-600 shrink-0" />
          <span>Verified</span>
        </span>
      );

    case "PENDING":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-bold uppercase tracking-wider rounded-full border shadow-2xs transition ${
            isSmall ? "px-2 py-0.5 text-[9px]" : "px-2.5 py-1 text-[10px]"
          } bg-amber-50 text-amber-800 border-amber-300/80 animate-pulse ${className}`}
          title="Resident has uploaded ID proof and is awaiting PG Admin verification"
        >
          <Clock size={iconSize} className="text-amber-600 shrink-0" />
          <span>Pending Review</span>
        </span>
      );

    case "REJECTED":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-bold uppercase tracking-wider rounded-full border shadow-2xs transition ${
            isSmall ? "px-2 py-0.5 text-[9px]" : "px-2.5 py-1 text-[10px]"
          } bg-rose-50 text-rose-700 border-rose-200 ${className}`}
          title={
            showReasonTooltip && rejectionReason
              ? `Rejected: ${rejectionReason}`
              : "Document was rejected by PG Admin"
          }
        >
          <XCircle size={iconSize} className="text-rose-600 shrink-0" />
          <span>Rejected</span>
        </span>
      );

    case "NOT_UPLOADED":
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider rounded-full border shadow-2xs transition ${
            isSmall ? "px-2 py-0.5 text-[9px]" : "px-2.5 py-1 text-[10px]"
          } bg-slate-50 text-slate-500 border-slate-200 ${className}`}
          title="No document uploaded yet"
        >
          <FileText size={iconSize} className="text-slate-400 shrink-0" />
          <span>No Document</span>
        </span>
      );
  }
};
