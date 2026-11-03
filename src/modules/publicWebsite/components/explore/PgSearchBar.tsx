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
      className="relative flex-1 flex items-center bg-white rounded-2xl border border-[#E8E0D8] px-3.5 py-2 shadow-2xs focus-within:border-[#285F49] focus-within:ring-2 focus-within:ring-[#285F49]/10 transition-all"
    >
      <MapPin className="w-4 h-4 text-[#285F49] shrink-0 mr-2.5" />
      <input
        type="text"
        value={locationValue}
        onChange={(e) => onLocationChange(e.target.value)}
        placeholder="Search by city, area, landmark, or PG name..."
        className="w-full text-sm text-gray-900 placeholder-gray-400 focus:outline-hidden bg-transparent"
      />
      {locationValue && (
        <button
          type="button"
          onClick={() => {
            onLocationChange("");
            setTimeout(onSearchSubmit, 0);
          }}
          className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 mr-1"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
      <button
        type="submit"
        className="px-3.5 py-1.5 rounded-xl bg-[#285F49] text-white text-xs font-bold hover:bg-[#1F4B39] transition-colors shrink-0 flex items-center gap-1.5"
      >
        <Search className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Search</span>
      </button>
    </form>
  );
};

