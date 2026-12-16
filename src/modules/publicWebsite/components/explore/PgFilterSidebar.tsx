import React, { useEffect } from "react";
import {
  SlidersHorizontal,
  RotateCcw,
  Building2,
  IndianRupee,
  Sparkles,
  MapPin,
  Check,
  X,
  ChevronDown,
} from "lucide-react";
import { useGetPublicLocationsQuery } from "../../api/publicPgApi";

export interface FilterState {
  location?: string;
  city?: string;
  state?: string;
  pgType?: string;
  minRent?: string;
  maxRent?: string;
  amenities?: string[];
  search?: string;
}

interface PgFilterSidebarProps {
  filters: FilterState;
  onFilterChange: (newFilters: FilterState) => void;
  onReset: () => void;
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
  totalResultsCount?: number;
}

const COMMON_AMENITIES = [
  "WiFi",
  "Food",
  "AC",
  "Power Backup",
  "Laundry",
  "Attached Bathroom",
  "CCTV",
  "Daily Cleaning",
  "Geyser",
  "TV",
  "Refrigerator",
  "Lift",
];

const PG_TYPES = [
  { label: "All", value: "" },
  { label: "Boys PG", value: "BOYS" },
  { label: "Girls PG", value: "GIRLS" },
  { label: "Co-Living", value: "CO_LIVING" },
];

const BUDGET_PRESETS = [
  { label: "< ₹8k", min: undefined, max: "8000" },
  { label: "₹8k - ₹12k", min: "8000", max: "12000" },
  { label: "₹12k - ₹18k", min: "12000", max: "18000" },
  { label: "> ₹18k", min: "18000", max: undefined },
];

export const PgFilterSidebar: React.FC<PgFilterSidebarProps> = ({
  filters,
  onFilterChange,
  onReset,
  isMobileOpen = false,
  onMobileClose,
  totalResultsCount,
}) => {
  const { data: locationsData } = useGetPublicLocationsQuery();

  useEffect(() => {
    if (!isMobileOpen || !onMobileClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onMobileClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileOpen, onMobileClose]);
  const rawCities = [
    ...(locationsData?.data?.popularLocations || []).map((p) => p.city),
    ...(locationsData?.data?.cities || []),
  ];
  const cities = Array.from(
    new Map(
      rawCities.filter(Boolean).map((c) => [c.trim().toLowerCase(), c.trim()])
    ).values()
  ).sort();

  const handleCityChange = (city: string) => {
    onFilterChange({ ...filters, city: city || undefined });
  };

  const handlePgTypeChange = (type: string) => {
    onFilterChange({ ...filters, pgType: type || undefined });
  };

  const handlePricePreset = (min?: string, max?: string) => {
    // If clicking same preset, clear it
    if (filters.minRent === min && filters.maxRent === max) {
      onFilterChange({
        ...filters,
        minRent: undefined,
        maxRent: undefined,
      });
      return;
    }
    onFilterChange({
      ...filters,
      minRent: min,
      maxRent: max,
    });
  };

  const toggleAmenity = (amenity: string) => {
    const current = filters.amenities || [];
    let updated: string[];
    if (current.includes(amenity)) {
      updated = current.filter((a) => a !== amenity);
    } else {
      updated = [...current, amenity];
    }
    onFilterChange({
      ...filters,
      amenities: updated.length > 0 ? updated : undefined,
    });
  };

  const activeFiltersCount =
    (filters.city ? 1 : 0) +
    (filters.pgType ? 1 : 0) +
    (filters.minRent ? 1 : 0) +
    (filters.maxRent ? 1 : 0) +
    (filters.amenities && filters.amenities.length > 0 ? filters.amenities.length : 0);

  const filterContent = (
    <div className="space-y-6">
      {/* Header with Title and Clear All */}
      <div className="flex items-center justify-between pb-3.5 border-b border-[#D9DED7]">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#28513D]" />
          <h2 className="font-bold text-gray-900 text-sm tracking-tight font-display">
            Filters
          </h2>
          {activeFiltersCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#28513D] text-white">
              {activeFiltersCount}
            </span>
          )}
        </div>
        {activeFiltersCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-semibold text-gray-400 hover:text-rose-600 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Clear All</span>
          </button>
        )}
      </div>

      {/* 1. LOCATION SECTION */}
      <div className="space-y-2">
        <label className="text-[11px] font-bold text-gray-600 uppercase tracking-wider flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#28513D]" />
          <span>Location</span>
        </label>
        <div className="relative">
          <select
            value={filters.city || ""}
            onChange={(e) => handleCityChange(e.target.value)}
            className="w-full text-base lg:text-xs font-medium pl-3 pr-8 py-2.5 bg-white border border-[#D9DED7] rounded-xl focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/10 focus:outline-hidden text-gray-800 appearance-none cursor-pointer transition-colors shadow-2xs"
          >
            <option value="">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* 2. PG TYPE SECTION */}
      <div className="space-y-2">
        <label className="text-[11px] font-bold text-gray-600 uppercase tracking-wider flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-[#28513D]" />
          <span>PG Type</span>
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {PG_TYPES.map((type) => {
            const isSelected = (filters.pgType || "") === type.value;
            return (
              <button
                key={type.value}
                type="button"
                onClick={() => handlePgTypeChange(type.value)}
                className={`px-2.5 py-2.5 lg:py-2 rounded-xl text-xs font-bold transition-all border text-center ${
                  isSelected
                    ? "bg-[#28513D] text-white border-[#28513D] shadow-2xs"
                    : "bg-white text-gray-700 border-[#D9DED7] hover:border-gray-400 hover:bg-[#F5F1E8]"
                }`}
              >
                {type.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. MONTHLY BUDGET SECTION */}
      <div className="space-y-2.5">
        <label className="text-[11px] font-bold text-gray-600 uppercase tracking-wider flex items-center gap-1.5">
          <IndianRupee className="w-3.5 h-3.5 text-[#28513D]" />
          <span>Monthly Budget</span>
        </label>

        {/* Min / Max Inputs */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="text-[10px] text-gray-400 font-medium block mb-1">Min Rent</span>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-semibold">₹</span>
              <input
                type="number"
                inputMode="numeric"
                value={filters.minRent || ""}
                onChange={(e) =>
                  onFilterChange({ ...filters, minRent: e.target.value || undefined })
                }
                placeholder="3,000"
                className="w-full text-base lg:text-xs font-medium pl-6 pr-2 py-2 bg-white border border-[#D9DED7] rounded-xl focus:border-[#28513D] focus:outline-hidden text-gray-800 shadow-2xs"
              />
            </div>
          </div>
          <div>
            <span className="text-[10px] text-gray-400 font-medium block mb-1">Max Rent</span>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-semibold">₹</span>
              <input
                type="number"
                inputMode="numeric"
                value={filters.maxRent || ""}
                onChange={(e) =>
                  onFilterChange({ ...filters, maxRent: e.target.value || undefined })
                }
                placeholder="25,000"
                className="w-full text-base lg:text-xs font-medium pl-6 pr-2 py-2 bg-white border border-[#D9DED7] rounded-xl focus:border-[#28513D] focus:outline-hidden text-gray-800 shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* Predefined Budget Ranges */}
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          {BUDGET_PRESETS.map((preset, idx) => {
            const isMatch =
              filters.minRent === preset.min && filters.maxRent === preset.max;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handlePricePreset(preset.min, preset.max)}
                className={`text-xs lg:text-[11px] px-2 py-2 lg:py-1.5 rounded-lg font-semibold border transition-all text-center ${
                  isMatch
                    ? "bg-[#28513D] text-white border-[#28513D] shadow-2xs"
                    : "bg-[#F5F1E8] text-gray-700 border-[#D9DED7] hover:border-gray-400 hover:bg-white"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. AMENITIES SECTION */}
      <div className="space-y-2">
        <label className="text-[11px] font-bold text-gray-600 uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#28513D]" />
          <span>Amenities</span>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {COMMON_AMENITIES.map((amenity) => {
            const isSelected = filters.amenities?.includes(amenity);
            return (
              <button
                key={amenity}
                type="button"
                onClick={() => toggleAmenity(amenity)}
                className={`text-xs px-3 py-2 lg:px-2.5 lg:py-1.5 rounded-lg font-medium transition-all flex items-center gap-1 border ${
                  isSelected
                    ? "bg-[#28513D] text-white border-[#28513D] shadow-2xs font-semibold"
                    : "bg-white text-gray-700 border-[#D9DED7] hover:border-gray-400 hover:bg-[#F5F1E8]"
                }`}
              >
                {isSelected && <Check className="w-3 h-3 text-emerald-200" />}
                <span>{amenity}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Subtle Reset Link at bottom */}
      {activeFiltersCount > 0 && (
        <div className="pt-2">
          <button
            type="button"
            onClick={onReset}
            className="w-full py-2 text-center text-xs font-semibold text-gray-500 hover:text-rose-600 hover:underline transition-colors"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Panel: 220-240px wide */}
      <div className="hidden lg:block w-[240px] shrink-0">
        <div className="sticky top-24 bg-white rounded-2xl border border-[#D9DED7] p-4 sm:p-5 shadow-xs">
          {filterContent}
        </div>
      </div>

      {/* Mobile Drawer (Clean slide-over) */}
      {isMobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter Properties"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-fade-in"
            onClick={onMobileClose}
          />
          <div className="relative ml-auto w-[88vw] max-w-sm bg-white h-full shadow-2xl p-5 pb-0 overflow-y-auto overscroll-contain flex flex-col justify-between z-10 custom-scrollbar">
            <div className="pb-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#D9DED7] mb-4">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#28513D]" />
                  <span className="font-bold text-base text-gray-900 font-display">
                    Filter Properties
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onMobileClose}
                  aria-label="Close filters"
                  className="w-10 h-10 flex items-center justify-center rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {filterContent}
            </div>

            {/* Mobile Footer Apply Button */}
            <div className="pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-[#D9DED7] mt-auto sticky bottom-0 bg-white">
              <button
                type="button"
                onClick={onMobileClose}
                className="w-full py-3.5 min-h-[48px] rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white font-bold text-sm shadow-xs transition-colors text-center"
              >
                {totalResultsCount !== undefined
                  ? `Show ${totalResultsCount} Properties`
                  : "Show Results"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PgFilterSidebar;
