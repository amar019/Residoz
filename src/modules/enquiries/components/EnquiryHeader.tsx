import React from "react";
import { LayoutGrid, List, MessageSquareWarning } from "lucide-react";

interface EnquiryHeaderProps {
  viewMode: "cards" | "list";
  onViewModeChange: (mode: "cards" | "list") => void;
}

export const EnquiryHeader: React.FC<EnquiryHeaderProps> = ({
  viewMode,
  onViewModeChange,
}) => {
  return (
    <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#164E35] text-white flex items-center justify-center shrink-0 shadow-xs">
          <MessageSquareWarning size={20} />
        </div>
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-[#17251D] tracking-tight leading-tight">
            Enquiries &amp; Complaints
          </h1>
          <p className="text-xs text-[#5C6B62]">
            Track and resolve resident issues across your PG
          </p>
        </div>
      </div>

      {/* Cards / List Segmented Toggle */}
      <div className="flex items-center gap-0.5 bg-white p-1 rounded-xl border border-[#DCE5DF] self-start sm:self-auto shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
        <button
          type="button"
          onClick={() => onViewModeChange("cards")}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
            viewMode === "cards"
              ? "bg-[#164E35] text-white shadow-2xs"
              : "text-[#5C6B62] hover:text-[#17251D] hover:bg-[#F4F7F5]"
          }`}
          title="Cards View"
        >
          <LayoutGrid size={13} />
          <span>Cards</span>
        </button>
        <button
          type="button"
          onClick={() => onViewModeChange("list")}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
            viewMode === "list"
              ? "bg-[#164E35] text-white shadow-2xs"
              : "text-[#5C6B62] hover:text-[#17251D] hover:bg-[#F4F7F5]"
          }`}
          title="List View"
        >
          <List size={13} />
          <span>List</span>
        </button>
      </div>
    </header>
  );
};

export default EnquiryHeader;
