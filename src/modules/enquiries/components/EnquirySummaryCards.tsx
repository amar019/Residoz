import React from "react";
import { Archive, CheckCircle2, Clock, Inbox, Loader2 } from "lucide-react";
import type {
  EnquiryStatus,
  EnquirySummary,
} from "../../../types/enquiry.types";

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
  const handleCardClick = (targetStatus: EnquiryStatus | "ALL") => {
    if (targetStatus === "ALL") {
      onSelectStatus("ALL");
      return;
    }
    onSelectStatus(selectedStatus === targetStatus ? "ALL" : targetStatus);
  };

  const isClosedSelected = selectedStatus === "CLOSED";

  const cards = [
    {
      id: "ALL" as const,
      label: "Total",
      count: summary.total,
      icon: Inbox,
      iconWrap: "bg-[#EEF5F0] text-[#1E6042] border-[#D8E7DD]",
      cardBase: "bg-white border-[#DCE5DF] hover:border-[#28513D]/40",
      cardActive: "bg-[#F4F7F5] border-[#164E35] ring-1 ring-[#164E35]/20",
      countColor: "text-[#17251D]",
    },
    {
      id: "OPEN" as const,
      label: "Open",
      count: summary.open,
      icon: Clock,
      iconWrap: "bg-blue-50 text-blue-700 border-blue-200",
      cardBase: "bg-white border-[#DCE5DF] hover:border-blue-300",
      cardActive: "bg-blue-50/50 border-blue-400 ring-1 ring-blue-400/30",
      countColor: "text-blue-700",
    },
    {
      id: "IN_PROGRESS" as const,
      label: "In Progress",
      count: summary.inProgress,
      icon: Loader2,
      iconWrap: "bg-amber-50 text-amber-700 border-amber-200",
      cardBase: "bg-white border-[#DCE5DF] hover:border-amber-300",
      cardActive: "bg-amber-50/60 border-amber-400 ring-1 ring-amber-400/30",
      countColor: "text-amber-800",
    },
    {
      id: "RESOLVED" as const,
      label: "Resolved",
      count: summary.resolved,
      icon: CheckCircle2,
      iconWrap: "bg-[#DAF3E3] text-[#1E6042] border-[#BCE5CC]",
      cardBase: "bg-[#F2FBF5] border-[#CBEAD6] hover:border-[#164E35]/40",
      cardActive: "bg-[#E9F8EE] border-[#164E35] ring-1 ring-[#164E35]/25",
      countColor: "text-[#164E35]",
    },
  ];

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((card) => {
          const Icon = card.icon;
          const isSelected = selectedStatus === card.id;

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleCardClick(card.id)}
              aria-pressed={isSelected}
              className={`text-left rounded-2xl border px-4 py-3.5 flex items-center justify-between gap-2.5 transition cursor-pointer shadow-[0_1px_2px_rgba(23,37,29,0.03)] ${
                isSelected ? card.cardActive : card.cardBase
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${card.iconWrap}`}
                >
                  <Icon size={17} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5C6B62] truncate">
                    {card.label}
                  </p>
                  <p
                    className={`text-xl font-black leading-tight tabular-nums ${card.countColor}`}
                  >
                    {isLoading ? "—" : card.count.toLocaleString()}
                  </p>
                </div>
              </div>

              {isSelected && card.id !== "ALL" && (
                <span className="hidden sm:inline-block text-[10px] font-bold text-[#17251D] bg-white border border-[#DCE5DF] px-2 py-0.5 rounded-full whitespace-nowrap">
                  Active
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Show Closed as a compact secondary pill only when count > 0 */}
      {summary.closed > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => handleCardClick("CLOSED")}
            aria-pressed={isClosedSelected}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
              isClosedSelected
                ? "bg-[#17251D] text-white border-[#17251D]"
                : "bg-white hover:bg-[#F4F7F5] text-[#5C6B62] border-[#DCE5DF]"
            }`}
          >
            <Archive size={12} />
            <span className="tabular-nums">
              Closed: {isLoading ? "—" : summary.closed.toLocaleString()}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};

export default EnquirySummaryCards;
