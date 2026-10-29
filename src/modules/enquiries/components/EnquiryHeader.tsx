import React from "react";
import {
  Building2,
  RefreshCw,
  LayoutGrid,
  List,
} from "lucide-react";
import type { Property } from "../../../types/property.types";

interface EnquiryHeaderProps {
  totalCount: number;
  properties: Property[];
  selectedPropertyId: string;
  onPropertyChange: (propertyId: string) => void;
  viewMode: "cards" | "list";
  onViewModeChange: (mode: "cards" | "list") => void;
  onRefresh: () => void;
  isLoading: boolean;
}

export const EnquiryHeader: React.FC<EnquiryHeaderProps> = ({
  totalCount,
  properties,
  selectedPropertyId,
  onPropertyChange,
  viewMode,
  onViewModeChange,
  onRefresh,
  isLoading,
}) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2">
      {/* Title & Subtitle & Total Count Badge */}
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Enquiry Management
          </h1>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8]">
            {totalCount.toLocaleString()} total
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Track and resolve resident issues across your properties.
        </p>
      </div>

      {/* Header Controls: Property Selector, View Toggle, Refresh */}
      <div className="flex items-center flex-wrap gap-2.5 self-start md:self-auto">
        {/* Property Selector */}
        {properties.length > 0 && (
          <div className="relative">
            <div className="flex items-center bg-white border border-[#E8E0D8] rounded-2xl px-3 py-1.5 shadow-2xs hover:border-slate-300 transition">
              <Building2 size={13} className="text-[#285F49] mr-2 shrink-0" />
              <select
                value={selectedPropertyId}
                onChange={(e) => onPropertyChange(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer pr-1 truncate max-w-[160px] sm:max-w-[200px]"
                title="Select property"
              >
                <option value="ALL">All Properties</option>
                {properties.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} {p.code ? `(${p.code})` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Cards View / List View Segmented Toggle */}
        <div className="bg-slate-100 p-1 rounded-2xl border border-slate-200/80 flex items-center shadow-2xs">
          <button
            onClick={() => onViewModeChange("cards")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              viewMode === "cards"
                ? "bg-[#285F49] text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
            title="Individual Cards View"
          >
            <LayoutGrid size={13} />
            <span>Cards</span>
          </button>
          <button
            onClick={() => onViewModeChange("list")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              viewMode === "list"
                ? "bg-[#285F49] text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
            title="Conventional Table / List View"
          >
            <List size={13} />
            <span>List</span>
          </button>
        </div>

        {/* Refresh Button */}
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border border-[#E8E0D8] bg-white hover:bg-[#FAF7F2] text-slate-700 text-xs font-bold shadow-2xs transition cursor-pointer disabled:opacity-50"
          title="Refresh enquiries"
        >
          <RefreshCw
            size={13}
            className={isLoading ? "animate-spin text-[#285F49]" : "text-slate-500"}
          />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>
    </div>
  );
};

export default EnquiryHeader;

