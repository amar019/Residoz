import React from "react";
import { Search, RotateCcw } from "lucide-react";
import type { Property } from "../../../types/property.types";
import type {
  AnnouncementCategory,
  AnnouncementQueryParams,
} from "../../../types/announcement.types";

interface Props {
  filters: AnnouncementQueryParams;
  onFilterChange: (newFilters: Partial<AnnouncementQueryParams>) => void;
  onReset: () => void;
  properties: Property[];
  isLoading?: boolean;
}

const CATEGORIES: { value: AnnouncementCategory | "ALL"; label: string }[] = [
  { value: "ALL", label: "All Categories" },
  { value: "GENERAL", label: "General" },
  { value: "MAINTENANCE", label: "Maintenance" },
  { value: "FOOD", label: "Food & Mess" },
  { value: "RULE_UPDATE", label: "Rule Update" },
  { value: "EVENT", label: "Event" },
  { value: "URGENT", label: "Urgent Alert" },
];

export const AnnouncementFilterBar: React.FC<Props> = ({
  filters,
  onFilterChange,
  onReset,
  properties,
  isLoading,
}) => {
  return (
    <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* Search */}
        <div className="relative lg:col-span-2">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={filters.search || ""}
            onChange={(e) => onFilterChange({ search: e.target.value })}
            placeholder="Search notices by keyword or title..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#D9DED7] bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] placeholder:text-slate-400"
          />
        </div>

        {/* Target Property Filter */}
        <div className="relative">
          <select
            value={filters.propertyId || "ALL"}
            onChange={(e) => onFilterChange({ propertyId: e.target.value })}
            className="w-full h-10 px-3 rounded-xl border border-[#D9DED7] bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D]"
          >
            <option value="ALL">All Targets (Org & Properties)</option>
            {properties.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} {p.code ? `(${p.code})` : ""}
              </option>
            ))}
          </select>
        </div>

        {/* Category Filter */}
        <div className="relative">
          <select
            value={filters.category || "ALL"}
            onChange={(e) =>
              onFilterChange({
                category: e.target.value as AnnouncementCategory | "ALL",
              })
            }
            className="w-full h-10 px-3 rounded-xl border border-[#D9DED7] bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D]"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        {/* Status & Pinned Dropdown */}
        <div className="flex items-center gap-2">
          <select
            value={
              filters.isPinned === true
                ? "PINNED"
                : filters.isActive === false
                  ? "INACTIVE"
                  : filters.isActive === true
                    ? "ACTIVE"
                    : "ALL"
            }
            onChange={(e) => {
              const val = e.target.value;
              if (val === "PINNED") {
                onFilterChange({ isPinned: true, isActive: "ALL" });
              } else if (val === "ACTIVE") {
                onFilterChange({ isActive: true, isPinned: "ALL" });
              } else if (val === "INACTIVE") {
                onFilterChange({ isActive: false, isPinned: "ALL" });
              } else {
                onFilterChange({ isActive: "ALL", isPinned: "ALL" });
              }
            }}
            className="w-full h-10 px-3 rounded-xl border border-[#D9DED7] bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D]"
          >
            <option value="ALL">All Visibility</option>
            <option value="PINNED">📌 Pinned Only</option>
            <option value="ACTIVE">● Active Notices</option>
            <option value="INACTIVE">○ Inactive / Hidden</option>
          </select>

          <button
            type="button"
            onClick={onReset}
            title="Reset Filters"
            disabled={isLoading}
            className="h-10 px-3 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-600 hover:text-[#17251D] text-xs font-semibold flex items-center gap-1 transition shrink-0 cursor-pointer"
          >
            <RotateCcw size={13} />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AnnouncementFilterBar;
