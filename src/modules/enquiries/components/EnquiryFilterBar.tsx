import React, { useState, useEffect } from "react";
import {
  Search,
  X,
  RotateCcw,
  Building2,
  Tag,
  AlertTriangle,
  Activity,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { EnquiryStatus, EnquiryPriority } from "../../../types/enquiry.types";

interface EnquiryFilterBarProps {
  properties: Property[];
  isPropertiesLoading: boolean;
  selectedPropertyId: string;
  selectedStatus: EnquiryStatus | "ALL";
  selectedCategory: string;
  selectedPriority: EnquiryPriority | "ALL";
  searchQuery: string;
  onPropertyChange: (propertyId: string) => void;
  onStatusChange: (status: EnquiryStatus | "ALL") => void;
  onCategoryChange: (category: string) => void;
  onPriorityChange: (priority: EnquiryPriority | "ALL") => void;
  onSearchChange: (query: string) => void;
  onResetFilters: () => void;
  totalResults: number;
  hidePropertyFilter?: boolean;
}

export const EnquiryFilterBar: React.FC<EnquiryFilterBarProps> = ({
  properties,
  isPropertiesLoading,
  selectedPropertyId,
  selectedStatus,
  selectedCategory,
  selectedPriority,
  searchQuery,
  onPropertyChange,
  onStatusChange,
  onCategoryChange,
  onPriorityChange,
  onSearchChange,
  onResetFilters,
  totalResults: _totalResults,
  hidePropertyFilter = false,
}) => {
  // Local state for debounced search
  const [localSearch, setLocalSearch] = useState(searchQuery);

  // Sync when prop changes
  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  // Debounce search update
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== searchQuery) {
        onSearchChange(localSearch);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [localSearch, searchQuery, onSearchChange]);

  const hasActiveFilters =
    (!hidePropertyFilter && selectedPropertyId !== "ALL") ||
    selectedStatus !== "ALL" ||
    selectedCategory !== "ALL" ||
    selectedPriority !== "ALL" ||
    searchQuery.trim().length > 0;

  const categories = [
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

  const statuses = [
    { value: "ALL", label: "All Statuses" },
    { value: "OPEN", label: "Open" },
    { value: "IN_PROGRESS", label: "In Progress" },
    { value: "RESOLVED", label: "Resolved" },
    { value: "CLOSED", label: "Closed" },
  ];

  const priorities = [
    { value: "ALL", label: "All Priorities" },
    { value: "URGENT", label: "Urgent" },
    { value: "HIGH", label: "High" },
    { value: "MEDIUM", label: "Medium" },
    { value: "LOW", label: "Low" },
  ];

  return (
    <div className="bg-white p-4 lg:p-5 rounded-3xl border border-[#D9DED7] shadow-xs space-y-3.5">
      {/* Top Search & Filter Summary */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Keyword Search Input */}
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search by title, description, resident, room or bed..."
            className="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition"
          />
          {localSearch && (
            <button
              onClick={() => {
                setLocalSearch("");
                onSearchChange("");
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer"
              title="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Right Action: Clear Filters if active */}
        {hasActiveFilters && (
          <button
            onClick={() => {
              setLocalSearch("");
              onResetFilters();
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-2xl border border-rose-200 bg-rose-50/60 hover:bg-rose-100/80 text-rose-700 text-xs font-semibold transition cursor-pointer shrink-0"
          >
            <RotateCcw size={13} />
            <span>Reset Filters</span>
          </button>
        )}
      </div>

      {/* Filter Selectors Bar */}
      <div className={`grid gap-2.5 pt-1 ${hidePropertyFilter ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2 sm:grid-cols-4"}`}>
        {/* Property Filter (hidden when controlled by global top navbar switcher) */}
        {!hidePropertyFilter && (
          <div className="relative">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 mb-1">
              <Building2 size={12} className="text-[#28513D]" />
              <span>Property</span>
            </div>
            <select
              value={selectedPropertyId}
              onChange={(e) => onPropertyChange(e.target.value)}
              disabled={isPropertiesLoading}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition cursor-pointer truncate"
            >
              <option value="ALL">All Properties</option>
              {properties.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} {p.code ? `(${p.code})` : ""}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Status Filter */}
        <div className="relative">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 mb-1">
            <Activity size={12} className="text-[#28513D]" />
            <span>Status</span>
          </div>
          <select
            value={selectedStatus}
            onChange={(e) => onStatusChange(e.target.value as EnquiryStatus | "ALL")}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition cursor-pointer"
          >
            {statuses.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {/* Category Filter */}
        <div className="relative">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 mb-1">
            <Tag size={12} className="text-[#28513D]" />
            <span>Category</span>
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition cursor-pointer"
          >
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {/* Priority Filter */}
        <div className="relative">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 mb-1">
            <AlertTriangle size={12} className="text-[#28513D]" />
            <span>Priority</span>
          </div>
          <select
            value={selectedPriority}
            onChange={(e) => onPriorityChange(e.target.value as EnquiryPriority | "ALL")}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition cursor-pointer"
          >
            {priorities.map((pr) => (
              <option key={pr.value} value={pr.value}>
                {pr.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};

export default EnquiryFilterBar;
