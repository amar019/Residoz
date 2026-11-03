import React from "react";
import { Search, X, MapPin } from "lucide-react";

interface PgSearchBarProps {
  locationValue: string;
  onLocationChange: (val: string) => void;
  onSearchSubmit: () => void;
}

export const PgSearchBar: React.FC<PgSearchBarProps> = ({
  locationValue,
  onLocationChange,
  onSearchSubmit,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="relative flex-1 flex items-center bg-white rounded-2xl border border-[#E8E0D8] px-3.5 py-1.5 sm:py-2 shadow-xs hover:border-[#285F49]/40 focus-within:border-[#285F49] focus-within:ring-3 focus-within:ring-[#285F49]/10 transition-all duration-200"
    >
      <div className="w-8 h-8 rounded-xl bg-[#FAF5EE] flex items-center justify-center shrink-0 mr-2.5 text-[#285F49]">
        <MapPin className="w-4 h-4" />
      </div>

      <input
        type="text"
        value={locationValue}
        onChange={(e) => onLocationChange(e.target.value)}
        placeholder="Search by city, area, landmark, or PG name..."
        className="w-full text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:outline-hidden bg-transparent pr-2"
      />

      {locationValue && (
        <button
          type="button"
          onClick={() => {
            onLocationChange("");
            setTimeout(onSearchSubmit, 0);
          }}
          aria-label="Clear search"
          className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 mr-2 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      <button
        type="submit"
        className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-[#285F49] hover:bg-[#1F4B39] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shrink-0 shadow-xs transition-all hover:shadow-md active:scale-98"
      >
        <Search className="w-4 h-4" />
        <span>Search</span>
      </button>
    </form>
  );
};

export default PgSearchBar;
