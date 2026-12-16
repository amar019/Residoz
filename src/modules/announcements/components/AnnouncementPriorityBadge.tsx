import React from "react";
import { Info, AlertTriangle, AlertCircle } from "lucide-react";

export type AnnouncementPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

interface Props {
  priority?: AnnouncementPriority | string;
  className?: string;
}

export const AnnouncementPriorityBadge: React.FC<Props> = ({
  priority = "NORMAL",
  className = "",
}) => {
  const normPriority = (priority || "NORMAL").toUpperCase();

  if (normPriority === "URGENT") {
    return (
      <span
        className={`h-6 inline-flex items-center gap-1.5 px-2.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 leading-none shrink-0 ${className}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
        <AlertCircle size={11} className="text-rose-500 shrink-0" />
        <span>Urgent</span>
      </span>
    );
  }

  if (normPriority === "HIGH") {
    return (
      <span
        className={`h-6 inline-flex items-center gap-1.5 px-2.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 leading-none shrink-0 ${className}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
        <AlertTriangle size={11} className="text-amber-600 shrink-0" />
        <span>High</span>
      </span>
    );
  }

  // Default to Normal
  return (
    <span
      className={`h-6 inline-flex items-center gap-1.5 px-2.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200/80 leading-none shrink-0 ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0"></span>
      <Info size={11} className="text-slate-500 shrink-0" />
      <span>Normal</span>
    </span>
  );
};

export default AnnouncementPriorityBadge;
