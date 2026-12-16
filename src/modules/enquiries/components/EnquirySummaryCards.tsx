import React from "react";
import {
  Inbox,
  Clock,
  Loader2,
  CheckCircle2,
  Archive,
} from "lucide-react";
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
      subtitle: "All resident tickets",
      icon: Inbox,
      color: "text-slate-900",
      accentBg: "bg-slate-100 text-slate-700",
      activeRing: "ring-2 ring-[#28513D] bg-[#F5F1E8]",
    },
    {
      id: "OPEN" as const,
      title: "Open",
      count: summary.open,
      subtitle: "Awaiting review or action",
      icon: Clock,
      color: "text-blue-600",
      accentBg: "bg-blue-50 text-blue-600",
      activeRing: "ring-2 ring-blue-500 bg-blue-50/50",
    },
    {
      id: "IN_PROGRESS" as const,
      title: "In Progress",
      count: summary.inProgress,
      subtitle: "Under active investigation",
      icon: Loader2,
      color: "text-amber-600",
      accentBg: "bg-amber-50 text-amber-600",
      activeRing: "ring-2 ring-amber-500 bg-amber-50/50",
    },
    {
      id: "RESOLVED" as const,
      title: "Resolved",
      count: summary.resolved,
      subtitle: "Addressed and closed out",
      icon: CheckCircle2,
      color: "text-emerald-600",
      accentBg: "bg-emerald-50 text-emerald-600",
      activeRing: "ring-2 ring-emerald-500 bg-emerald-50/50",
    },
  ];

  const handleCardClick = (targetStatus: EnquiryStatus | "ALL") => {
    // If the clicked card is already active, clear the filter to ALL
    if (selectedStatus === targetStatus) {
      onSelectStatus("ALL");
    } else {
      onSelectStatus(targetStatus);
    }
  };

  const isClosedSelected = selectedStatus === "CLOSED";

  return (
    <div className="space-y-2.5">
      {/* 4 Compact Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          const isSelected = selectedStatus === card.id;

          return (
            <button
              key={card.id}
              onClick={() => handleCardClick(card.id)}
              className={`group text-left p-3.5 sm:p-4 rounded-3xl border border-[#D9DED7] bg-white transition-all duration-200 cursor-pointer shadow-xs hover:shadow-sm hover:-translate-y-0.5 relative overflow-hidden ${
                isSelected ? card.activeRing : "hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-slate-700 transition-colors">
                  {card.title}
                </span>
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${card.accentBg}`}
                >
                  <Icon
                    size={14}
                    className={
                      card.id === "IN_PROGRESS" && isLoading
                        ? "animate-spin"
                        : ""
                    }
                  />
                </div>
              </div>

              <div className="flex items-baseline gap-1">
                <span
                  className={`text-2xl sm:text-3xl font-black tracking-tight ${card.color}`}
                >
                  {isLoading ? "—" : card.count.toLocaleString()}
                </span>
              </div>

              <p className="text-[11px] text-slate-400 mt-1 truncate">
                {card.subtitle}
              </p>

              {isSelected && (
                <span className="absolute bottom-0 inset-x-0 h-1 bg-[#28513D]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Secondary Closed Statistic & Status Indicator */}
      <div className="flex items-center justify-between text-xs px-1 text-slate-500">
        <span className="text-[11px]">
          Click any card to filter by status • Click again to show all
        </span>

        <button
          onClick={() => handleCardClick("CLOSED")}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition border cursor-pointer ${
            isClosedSelected
              ? "bg-slate-800 text-white border-slate-900 shadow-2xs"
              : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
          }`}
          title="Filter by Closed enquiries"
        >
          <Archive size={12} />
          <span>
            Closed:{" "}
            <strong className="font-bold">
              {isLoading ? "—" : summary.closed.toLocaleString()}
            </strong>
          </span>
        </button>
      </div>
    </div>
  );
};

export default EnquirySummaryCards;
