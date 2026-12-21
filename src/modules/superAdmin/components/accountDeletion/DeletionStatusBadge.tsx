import React from "react";
import {
  Clock,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  User,
  Building2,
} from "lucide-react";
import type {
  AccountDeletionStatus,
  DeletionRequestRole,
  DeletionScope,
} from "../../../../types/accountDeletion.types";

export const DeletionStatusBadge: React.FC<{
  status: AccountDeletionStatus | string;
  size?: "sm" | "md";
}> = ({ status, size = "md" }) => {
  const normalized = String(status || "").toUpperCase();
  const sizeClass =
    size === "sm" ? "px-2 py-0.5 text-[10px] gap-1" : "px-2.5 py-1 text-xs gap-1.5";
  const iconSize = size === "sm" ? 11 : 13;

  switch (normalized) {
    case "PENDING":
      return (
        <span
          className={`inline-flex items-center font-bold rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 whitespace-nowrap ${sizeClass}`}
        >
          <Clock size={iconSize} className="text-amber-600 shrink-0" />
          <span>Pending</span>
        </span>
      );
    case "VERIFIED":
      return (
        <span
          className={`inline-flex items-center font-bold rounded-full bg-blue-50 text-blue-800 border border-blue-200/80 whitespace-nowrap ${sizeClass}`}
        >
          <ShieldCheck size={iconSize} className="text-blue-600 shrink-0" />
          <span>Verified</span>
        </span>
      );
    case "COMPLETED":
      return (
        <span
          className={`inline-flex items-center font-bold rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 whitespace-nowrap ${sizeClass}`}
        >
          <CheckCircle2 size={iconSize} className="text-[#28513D] shrink-0" />
          <span>Completed</span>
        </span>
      );
    case "REJECTED":
      return (
        <span
          className={`inline-flex items-center font-bold rounded-full bg-rose-50 text-rose-800 border border-rose-200/80 whitespace-nowrap ${sizeClass}`}
        >
          <XCircle size={iconSize} className="text-rose-600 shrink-0" />
          <span>Rejected</span>
        </span>
      );
    default:
      return (
        <span
          className={`inline-flex items-center font-bold rounded-full bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap ${sizeClass}`}
        >
          <span>{status || "Unknown"}</span>
        </span>
      );
  }
};

export const DeletionRoleBadge: React.FC<{
  role: DeletionRequestRole | string;
}> = ({ role }) => {
  const isAdmin = String(role || "").toUpperCase() === "PG_ADMIN";
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
        isAdmin
          ? "bg-[#253449]/5 text-[#253449] border-[#253449]/20"
          : "bg-[#E8EEE7] text-[#19382A] border-[#C5D3C7]"
      }`}
    >
      {isAdmin ? <Building2 size={11} /> : <User size={11} />}
      <span>{isAdmin ? "PG Admin" : "Resident"}</span>
    </span>
  );
};

export const DeletionScopeBadge: React.FC<{
  scope: DeletionScope | string;
}> = ({ scope }) => {
  const isOrg = String(scope || "").toUpperCase() === "ENTIRE_ORGANIZATION";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-semibold border whitespace-nowrap ${
        isOrg
          ? "bg-rose-50 text-rose-800 border-rose-200"
          : "bg-slate-50 text-slate-700 border-slate-200"
      }`}
    >
      {isOrg ? "Entire Organization" : "Account Only"}
    </span>
  );
};
