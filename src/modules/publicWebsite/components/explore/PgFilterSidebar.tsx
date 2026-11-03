import React from "react";
import {
  Filter,
  RotateCcw,
  Building2,
  IndianRupee,
  Sparkles,
  MapPin,
  Check,
  X,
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

export const PgFilterSidebar: React.FC<PgFilterSidebarProps> = ({
  filters,
  onFilterChange,
  onReset,
  isMobileOpen = false,
  onMobileClose,
}) => {
  const { data: locationsData } = useGetPublicLocationsQuery();
  const rawCities = [
    ...(locationsData?.data?.popularLocations || []).map((p) => p.city),
    ...(locationsData?.data?.cities || []),
  ];
  const cities = Array.from(
    new Map(
      rawCities.filter(Boolean).map((c) => [c.trim().toLowerCase(), c.trim()])
    ).values()
  );

  const handleCityChange = (city: string) => {
    onFilterChange({ ...filters, city: city || undefined });
  };

  const handlePgTypeChange = (type: string) => {
    onFilterChange({ ...filters, pgType: type || undefined });
  };

  const handlePricePreset = (min?: string, max?: string) => {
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
    (filters.amenities && filters.amenities.length > 0 ? 1 : 0) +
    (filters.location ? 1 : 0) +
    (filters.search ? 1 : 0);

  const content = (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[#E8E0D8]">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#285F49]" />
          <h3 className="font-bold text-gray-900 text-sm">Filters</h3>
          {activeFiltersCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#285F49] text-white">
              {activeFiltersCount}
            </span>
          )}
        </div>
        {activeFiltersCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-red-600 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Filter: City */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#285F49]" />
          <span>City</span>
        </label>
        <select
          value={filters.city || ""}
          onChange={(e) => handleCityChange(e.target.value)}
          className="w-full text-xs font-medium px-3 py-2 bg-white border border-[#E8E0D8] rounded-xl focus:border-[#285F49] focus:outline-hidden text-gray-800"
        >
          <option value="">All Cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Filter: PG Type */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-[#285F49]" />
          <span>PG Type</span>
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { label: "All", value: "" },
            { label: "Boys PG", value: "BOYS" },
            { label: "Girls PG", value: "GIRLS" },
            { label: "Co-Living", value: "CO_LIVING" },
          ].map((type) => {
            const isSelected = (filters.pgType || "") === type.value;
            return (
              <button
                key={type.value}
                type="button"
                onClick={() => handlePgTypeChange(type.value)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                  isSelected
                    ? "bg-[#285F49] text-white border-[#285F49] shadow-2xs"
                    : "bg-white text-gray-700 border-[#E8E0D8] hover:border-gray-400"
                }`}
              >
                {type.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter: Rent Range */}
      <div className="space-y-2.5">
        <label className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
          <IndianRupee className="w-3.5 h-3.5 text-[#285F49]" />
          <span>Starting Rent (₹ / mo)</span>
        </label>

        {/* Inputs */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="text-[10px] text-gray-500 font-medium">Min (₹)</span>
            <input
              type="number"
              value={filters.minRent || ""}
              onChange={(e) =>
                onFilterChange({ ...filters, minRent: e.target.value || undefined })
              }
              placeholder="3,000"
              className="w-full text-xs font-medium px-2.5 py-1.5 bg-white border border-[#E8E0D8] rounded-lg focus:border-[#285F49] focus:outline-hidden"
            />
          </div>
          <div>
            <span className="text-[10px] text-gray-500 font-medium">Max (₹)</span>
            <input
              type="number"
              value={filters.maxRent || ""}
              onChange={(e) =>
                onFilterChange({ ...filters, maxRent: e.target.value || undefined })
              }
              placeholder="25,000"
              className="w-full text-xs font-medium px-2.5 py-1.5 bg-white border border-[#E8E0D8] rounded-lg focus:border-[#285F49] focus:outline-hidden"
            />
          </div>
        </div>

        {/* Quick Presets */}
        <div className="flex flex-wrap gap-1 pt-1">
          {[
            { label: "< ₹8k", min: undefined, max: "8000" },
            { label: "₹8k - ₹12k", min: "8000", max: "12000" },
            { label: "₹12k - ₹18k", min: "12000", max: "18000" },
            { label: "> ₹18k", min: "18000", max: undefined },
          ].map((preset, idx) => {
            const isMatch =
              filters.minRent === preset.min && filters.maxRent === preset.max;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handlePricePreset(preset.min, preset.max)}
                className={`text-[11px] px-2.5 py-1 rounded-md font-medium border transition-colors ${
                  isMatch
                    ? "bg-[#285F49]/15 text-[#285F49] border-[#285F49]"
                    : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter: Amenities */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#285F49]" />
          <span>Key Amenities</span>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {COMMON_AMENITIES.map((amenity) => {
            const isSelected = filters.amenities?.includes(amenity);
            return (
              <button
                key={amenity}
                type="button"
                onClick={() => toggleAmenity(amenity)}
                className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1 border ${
                  isSelected
                    ? "bg-[#285F49] text-white border-[#285F49] shadow-2xs"
                    : "bg-white text-gray-700 border-[#E8E0D8] hover:border-gray-400"
                }`}
              >
                {isSelected && <Check className="w-3 h-3" />}
                <span>{amenity}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Panel */}
      <div className="hidden lg:block w-72 shrink-0">
        <div className="sticky top-24 bg-white rounded-2xl border border-[#E8E0D8] p-5 shadow-xs">
          {content}
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={onMobileClose}
          />
          <div className="relative ml-auto w-full max-w-xs bg-white h-full shadow-2xl p-5 overflow-y-auto flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b mb-4">
                <span className="font-bold text-base text-gray-900">Filters</span>
                <button
                  type="button"
                  onClick={onMobileClose}
                  className="p-1 rounded-lg text-gray-500 hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {content}
            </div>

            <div className="pt-4 border-t mt-6">
              <button
                type="button"
                onClick={onMobileClose}
                className="w-full py-2.5 rounded-xl bg-[#285F49] text-white font-bold text-sm"
              >
                Show Results
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

