import React from "react";
import { Inbox, Clock, Loader2, CheckCircle2, Archive } from "lucide-react";
import type { EnquirySummary, EnquiryStatus } from "../../../types/enquiry.types";

interface EnquirySummaryCardsProps {
  summary: EnquirySummary;
  selectedStatus: EnquiryStatus | "ALL";
  onSelectStatus: (status: EnquiryStatus | "ALL") => void;
  isLoading?: boolean;
}

export const EnquirySummaryCards: React.FC<EnquirySummaryCardsProps> = ({
  summary,
  selectedStatus,
  onSelectStatus,
  isLoading = false,
}) => {
  const cards = [
    {
      id: "ALL" as const,
      title: "Total Enquiries",
      count: summary.total,
      subtitle: "All recorded resident tickets",
      icon: Inbox,
      color: "text-slate-800",
      accentBg: "bg-slate-100",
      activeRing: "ring-2 ring-slate-400 bg-slate-50/60",
    },
    {
      id: "OPEN" as const,
      title: "Open",
      count: summary.open,
      subtitle: "Awaiting review or action",
      icon: Clock,
      color: "text-blue-600",
      accentBg: "bg-blue-50 text-blue-600",
      activeRing: "ring-2 ring-blue-500 bg-blue-50/40",
    },
    {
      id: "IN_PROGRESS" as const,
      title: "In Progress",
      count: summary.inProgress,
      subtitle: "Under investigation / repair",
      icon: Loader2,
      color: "text-amber-600",
      accentBg: "bg-amber-50 text-amber-600",
      activeRing: "ring-2 ring-amber-500 bg-amber-50/40",
    },
    {
      id: "RESOLVED" as const,
      title: "Resolved",
      count: summary.resolved,
      subtitle: "Addressed and completed",
      icon: CheckCircle2,
      color: "text-emerald-600",
      accentBg: "bg-emerald-50 text-emerald-600",
      activeRing: "ring-2 ring-emerald-500 bg-emerald-50/40",
    },
    {
      id: "CLOSED" as const,
      title: "Closed",
      count: summary.closed,
      subtitle: "Archived & finalized tickets",
      icon: Archive,
      color: "text-slate-600",
      accentBg: "bg-slate-100 text-slate-600",
      activeRing: "ring-2 ring-slate-500 bg-slate-100/50",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
      {cards.map((card) => {
        const Icon = card.icon;
        const isSelected = selectedStatus === card.id;

        return (
          <button
            key={card.id}
            onClick={() => onSelectStatus(card.id)}
            className={`group text-left p-4 rounded-3xl border border-[#E8E0D8] bg-white transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md hover:-translate-y-0.5 relative overflow-hidden ${
              isSelected ? card.activeRing : "hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-slate-700 transition-colors">
                {card.title}
              </span>
              <div
                className={`w-7 h-7 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${card.accentBg}`}
              >
                <Icon
                  size={15}
                  className={card.id === "IN_PROGRESS" && isLoading ? "animate-spin" : ""}
                />
              </div>
            </div>

            <div className="flex items-baseline gap-1">
              <span
                className={`text-2xl lg:text-3xl font-black tracking-tight ${card.color}`}
              >
                {isLoading ? "—" : card.count.toLocaleString()}
              </span>
            </div>

            <p className="text-[11px] text-slate-400 mt-1 truncate">
              {card.subtitle}
            </p>

            {isSelected && (
              <span className="absolute bottom-0 inset-x-0 h-1 bg-[#285F49]" />
            )}
          </button>
        );
      })}
    </div>
  );
};

export default EnquirySummaryCards;
