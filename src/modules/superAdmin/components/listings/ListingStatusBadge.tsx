import React from "react";
import {
  Clock,
  CheckCircle2,
  XCircle,
  Building,
  AlertTriangle,
  Users,
} from "lucide-react";
import type { ListingStatus, PGType } from "../../../../types/listing.types";

interface StatusBadgeProps {
  status: ListingStatus | string;
  size?: "sm" | "md";
}

export const ListingStatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = "md",
}) => {
  const normalized = String(status || "").toUpperCase();

  const sizeClasses =
    size === "sm"
      ? "px-2 py-0.5 text-[10px] gap-1"
      : "px-2.5 py-1 text-xs gap-1.5";

  if (normalized === "PENDING_APPROVAL" || normalized === "PENDING") {
    return (
      <span
        className={`inline-flex items-center font-bold rounded-full bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs ${sizeClasses}`}
      >
        <Clock size={size === "sm" ? 11 : 13} className="shrink-0 text-amber-600" />
        <span>Pending Approval</span>
      </span>
    );
  }

  if (normalized === "APPROVED") {
    return (
      <span
        className={`inline-flex items-center font-bold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs ${sizeClasses}`}
      >
        <CheckCircle2 size={size === "sm" ? 11 : 13} className="shrink-0 text-[#285F49]" />
        <span>Approved</span>
      </span>
    );
  }

  if (normalized === "REJECTED") {
    return (
      <span
        className={`inline-flex items-center font-bold rounded-full bg-rose-50 text-rose-700 border border-rose-200/80 shadow-2xs ${sizeClasses}`}
      >
        <XCircle size={size === "sm" ? 11 : 13} className="shrink-0 text-rose-600" />
        <span>Rejected</span>
      </span>
    );
  }

  if (normalized === "CLAIMED") {
    return (
      <span
        className={`inline-flex items-center font-bold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/80 shadow-2xs ${sizeClasses}`}
      >
        <Building size={size === "sm" ? 11 : 13} className="shrink-0 text-indigo-600" />
        <span>Claimed</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center font-bold rounded-full bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs ${sizeClasses}`}
    >
      <span>{status || "Unknown"}</span>
    </span>
  );
};

export const PGTypeBadge: React.FC<{ pgType?: PGType | string; size?: "sm" | "md" }> = ({
  pgType,
  size = "md",
}) => {
  const normalized = String(pgType || "").toUpperCase();
  const sizeClasses =
    size === "sm"
      ? "px-2 py-0.5 text-[10px] gap-1"
      : "px-2.5 py-0.5 text-[11px] gap-1.5";

  if (normalized === "BOYS") {
    return (
      <span
        className={`inline-flex items-center font-bold rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 shadow-2xs ${sizeClasses}`}
      >
        <Users size={size === "sm" ? 11 : 12} className="text-blue-600" />
        <span>Boys PG</span>
      </span>
    );
  }

  if (normalized === "GIRLS") {
    return (
      <span
        className={`inline-flex items-center font-bold rounded-full bg-pink-50 text-pink-700 border border-pink-200/80 shadow-2xs ${sizeClasses}`}
      >
        <Users size={size === "sm" ? 11 : 12} className="text-pink-600" />
        <span>Girls PG</span>
      </span>
    );
  }

  if (normalized === "CO_ED" || normalized === "COED") {
    return (
      <span
        className={`inline-flex items-center font-bold rounded-full bg-teal-50 text-teal-700 border border-teal-200/80 shadow-2xs ${sizeClasses}`}
      >
        <Users size={size === "sm" ? 11 : 12} className="text-teal-600" />
        <span>Co-ed PG</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full bg-slate-100 text-slate-600 border border-slate-200 ${sizeClasses}`}
    >
      <span>{pgType || "General"}</span>
    </span>
  );
};

export const AdminMatchBadge: React.FC<{
  match?: any;
  onClick?: () => void;
  size?: "sm" | "md";
}> = ({ match, onClick, size = "md" }) => {
  if (!match) {
    return <span className="text-slate-400 font-mono text-xs">—</span>;
  }

  const name =
    match.name ||
    (match.firstName
      ? `${match.firstName} ${match.lastName || ""}`.trim()
      : match.tenant?.name || "Matched Admin");

  const buttonClasses = onClick
    ? "cursor-pointer hover:bg-amber-100 hover:border-amber-400 transition-all hover:scale-105 active:scale-95"
    : "";

  return (
    <button
      type="button"
      onClick={onClick}
      title="Click to view duplicate detection and compare with registered property"
      className={`inline-flex items-center font-bold rounded-full bg-amber-50 text-amber-800 border border-amber-300 shadow-2xs gap-1.5 ${buttonClasses} ${
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
      }`}
    >
      <AlertTriangle size={size === "sm" ? 11 : 13} className="text-amber-600 shrink-0 animate-pulse" />
      <span className="truncate max-w-[130px]">{name}</span>
    </button>
  );
};
