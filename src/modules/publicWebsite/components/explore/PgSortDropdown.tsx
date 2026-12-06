import React from "react";
import { ArrowDownUp } from "lucide-react";

interface PgSortDropdownProps {
  sortBy: string;
  sortOrder: "asc" | "desc";
  onSortChange: (sortBy: string, sortOrder: "asc" | "desc") => void;
}

export const PgSortDropdown: React.FC<PgSortDropdownProps> = ({
  sortBy,
  sortOrder,
  onSortChange,
}) => {
  // Normalize key for select element value
  const currentKey = `${sortBy}-${sortOrder}`;

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    switch (val) {
      case "createdAt-asc":
        onSortChange("createdAt", "asc");
        break;
      case "startingRent-asc":
        onSortChange("startingRent", "asc");
        break;
      case "startingRent-desc":
        onSortChange("startingRent", "desc");
        break;
      case "name-asc":
        onSortChange("name", "asc");
        break;
      case "createdAt-desc":
      default:
        onSortChange("createdAt", "desc");
        break;
    }
  };

  return (
    <div className="flex-1 sm:flex-none min-w-0 flex items-center gap-2 bg-white px-3 sm:px-3.5 py-2 sm:py-2.5 min-h-[44px] rounded-2xl border border-[#D9DED7] text-xs font-semibold text-gray-700 shadow-xs hover:border-gray-300 transition-colors shrink-0">
      <div className="w-6 h-6 rounded-lg bg-[#F5F1E8] flex items-center justify-center text-[#28513D] shrink-0">
        <ArrowDownUp className="w-3.5 h-3.5" />
      </div>
      <span className="text-gray-400 font-medium hidden sm:inline">Sort by:</span>
      <select
        value={currentKey}
        onChange={handleChange}
        aria-label="Sort PG listings"
        className="w-full min-w-0 bg-transparent text-gray-900 font-bold focus:outline-hidden cursor-pointer pr-1 py-0.5 text-base sm:text-sm"
      >
        <option value="createdAt-desc">Newest Listings</option>
        <option value="createdAt-asc">Oldest Listings</option>
        <option value="startingRent-asc">Rent: Low to High</option>
        <option value="startingRent-desc">Rent: High to Low</option>
        <option value="name-asc">Name: A to Z</option>
      </select>
    </div>
  );
};

export default PgSortDropdown;
