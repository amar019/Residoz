import React, { useState, useEffect } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import type {
  EnquiryPriority,
  EnquiryStatus,
} from "../../../types/enquiry.types";

interface EnquiryFilterBarProps {
  selectedStatus: EnquiryStatus | "ALL";
  selectedCategory: string;
  selectedPriority: EnquiryPriority | "ALL";
  searchQuery: string;
  onStatusChange: (status: EnquiryStatus | "ALL") => void;
  onCategoryChange: (category: string) => void;
  onPriorityChange: (priority: EnquiryPriority | "ALL") => void;
  onSearchChange: (query: string) => void;
  onResetFilters: () => void;
}

const CATEGORIES = [
  { value: "ALL", label: "All Categories" },
  { value: "MAINTENANCE", label: "Maintenance" },
  { value: "COMPLAINT", label: "Complaint" },
  { value: "BILLING", label: "Billing & Rent" },
  { value: "CLEANING", label: "Housekeeping" },
  { value: "FOOD", label: "Food & Mess" },
  { value: "INTERNET", label: "Wi-Fi & Internet" },
  { value: "SECURITY", label: "Security" },
  { value: "OTHER", label: "Other" },
];

const STATUSES = [
  { value: "ALL", label: "All Status" },
  { value: "OPEN", label: "Open" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
];

const PRIORITIES = [
  { value: "ALL", label: "All Priority" },
  { value: "URGENT", label: "Urgent" },
  { value: "HIGH", label: "High" },
  { value: "MEDIUM", label: "Medium" },
  { value: "LOW", label: "Low" },
];

export const EnquiryFilterBar: React.FC<EnquiryFilterBarProps> = ({
  selectedStatus,
  selectedCategory,
  selectedPriority,
  searchQuery,
  onStatusChange,
  onCategoryChange,
  onPriorityChange,
  onSearchChange,
  onResetFilters,
}) => {
  const [localSearch, setLocalSearch] = useState(searchQuery);

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== searchQuery) {
        onSearchChange(localSearch);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [localSearch, searchQuery, onSearchChange]);

  const hasActiveFilters =
    selectedStatus !== "ALL" ||
    selectedCategory !== "ALL" ||
    selectedPriority !== "ALL" ||
    searchQuery.trim().length > 0;

  return (
    <div className="bg-white rounded-2xl border border-[#DCE5DF] p-3 shadow-[0_1px_2px_rgba(23,37,29,0.03)] flex flex-col lg:flex-row lg:items-center gap-2.5">
      {/* Search */}
      <div className="relative flex-1 min-w-0">
        <Search
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C8A81] pointer-events-none"
        />
        <input
          type="text"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder="Search by title, resident, room, or bed..."
          className="w-full h-9 pl-8.5 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] focus:bg-white text-xs text-[#17251D] placeholder:text-[#7C8A81] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition"
        />
        {localSearch && (
          <button
            type="button"
            onClick={() => {
              setLocalSearch("");
              onSearchChange("");
            }}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Dropdowns + Reset */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
        <div className="relative sm:w-36">
          <select
            aria-label="Filter by Status"
            value={selectedStatus}
            onChange={(e) =>
              onStatusChange(e.target.value as EnquiryStatus | "ALL")
            }
            className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
          />
        </div>

        <div className="relative sm:w-40">
          <select
            aria-label="Filter by Category"
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
          />
        </div>

        <div className="relative sm:w-36">
          <select
            aria-label="Filter by Priority"
            value={selectedPriority}
            onChange={(e) =>
              onPriorityChange(e.target.value as EnquiryPriority | "ALL")
            }
            className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
          >
            {PRIORITIES.map((pr) => (
              <option key={pr.value} value={pr.value}>
                {pr.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setLocalSearch("");
              onResetFilters();
            }}
            className="h-9 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer transition"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );
};

export default EnquiryFilterBar;
