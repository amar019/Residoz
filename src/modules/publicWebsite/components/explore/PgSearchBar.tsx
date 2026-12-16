import React, { useState, useRef, useEffect } from "react";
import { Search, X, MapPin, Building2, Flame } from "lucide-react";
import { useGetPublicLocationsQuery } from "../../api/publicPgApi";

interface PgSearchBarProps {
  locationValue: string;
  onLocationChange: (val: string) => void;
  onSearchSubmit: (explicitValue?: string) => void;
}

export const PgSearchBar: React.FC<PgSearchBarProps> = ({
  locationValue,
  onLocationChange,
  onSearchSubmit,
}) => {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Dynamic locations from backend API
  const { data: locationsData } = useGetPublicLocationsQuery();
  const popularLocations = locationsData?.data?.popularLocations || [];
  const rawCities = [
    ...popularLocations.map((p) => p.city),
    ...(locationsData?.data?.cities || []),
  ];

  // Unique list of cities from API
  const allCities = Array.from(
    new Map(
      rawCities.filter(Boolean).map((c) => [c.trim().toLowerCase(), c.trim()])
    ).values()
  );

  // Filtered autocomplete matching current input
  const query = locationValue.trim().toLowerCase();
  const filteredSuggestions = query
    ? allCities.filter((city) => city.toLowerCase().includes(query)).slice(0, 5)
    : allCities.slice(0, 6);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    onSearchSubmit();
  };

  const handleSelectCity = (city: string) => {
    onLocationChange(city);
    setShowSuggestions(false);
    onSearchSubmit(city);
  };

  return (
    <div ref={containerRef} className="relative flex-1">
      <form
        onSubmit={handleSubmit}
        className="relative flex items-center bg-white rounded-2xl border border-[#D9DED7] px-3 sm:px-3.5 py-1.5 sm:py-2 shadow-xs hover:border-[#28513D]/40 focus-within:border-[#28513D] focus-within:ring-3 focus-within:ring-[#28513D]/10 transition-all duration-200"
      >
        <div className="hidden sm:flex w-8 h-8 rounded-xl bg-[#F5F1E8] items-center justify-center shrink-0 mr-2.5 text-[#28513D]">
          <MapPin className="w-4 h-4" />
        </div>
        <MapPin className="w-4 h-4 text-[#28513D] shrink-0 mr-2 sm:hidden" />

        <input
          type="text"
          value={locationValue}
          onFocus={() => setShowSuggestions(true)}
          onChange={(e) => {
            onLocationChange(e.target.value);
            setShowSuggestions(true);
          }}
          placeholder="Search city, area, or PG name..."
          className="w-full min-w-0 text-base sm:text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:outline-hidden bg-transparent pr-2 py-1"
        />

        {locationValue && (
          <button
            type="button"
            onClick={() => {
              onLocationChange("");
              setShowSuggestions(false);
              onSearchSubmit("");
            }}
            aria-label="Clear search"
            className="p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 mr-1 sm:mr-2 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <button
          type="submit"
          className="px-3.5 py-2.5 sm:px-5 sm:py-2.5 min-h-[40px] rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shrink-0 shadow-xs transition-all hover:shadow-md active:scale-98 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span>Search</span>
        </button>
      </form>

      {/* Autocomplete Dropdown from GET /api/pg/listings/locations */}
      {showSuggestions && filteredSuggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-[#D9DED7] shadow-lg p-2.5 z-40 space-y-1 animate-in fade-in duration-150">
          <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
            <Flame className="w-3 h-3 text-[#28513D]" />
            <span>Popular Cities & Locations</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
            {filteredSuggestions.map((city) => {
              const matchedPop = popularLocations.find(
                (p) => p.city.toLowerCase() === city.toLowerCase()
              );
              const count = matchedPop?.activePgCount ?? matchedPop?.count;

              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => handleSelectCity(city)}
                  className="w-full text-left flex items-center justify-between px-3 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-gray-700 hover:bg-[#F5F1E8] hover:text-[#28513D] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-gray-400" />
                    <span>{city}</span>
                  </div>
                  {typeof count === "number" && count > 0 && (
                    <span className="text-[10px] text-gray-600 font-medium bg-[#F5F1E8] px-2 py-0.5 rounded-full border border-[#D9DED7]">
                      {count} PGs
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default PgSearchBar;
