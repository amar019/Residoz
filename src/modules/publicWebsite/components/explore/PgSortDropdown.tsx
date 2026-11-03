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
  const currentKey = `${sortBy}-${sortOrder}`;

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    switch (val) {
      case "price-asc":
        onSortChange("price", "asc");
        break;
      case "price-desc":
        onSortChange("price", "desc");
        break;
      case "name-asc":
        onSortChange("name", "asc");
        break;
      case "recommended":
      case "createdAt-desc":
      default:
        onSortChange("createdAt", "desc");
        break;
    }
  };

  return (
    <div className="flex items-center gap-2 bg-white px-3.5 py-2 sm:py-2.5 rounded-2xl border border-[#E8E0D8] text-xs font-semibold text-gray-700 shadow-xs hover:border-gray-300 transition-colors shrink-0">
      <div className="w-6 h-6 rounded-lg bg-[#FAF5EE] flex items-center justify-center text-[#285F49] shrink-0">
        <ArrowDownUp className="w-3.5 h-3.5" />
      </div>
      <span className="text-gray-400 font-medium hidden sm:inline">Sort by:</span>
      <select
        value={currentKey === "createdAt-desc" ? "createdAt-desc" : currentKey}
        onChange={handleChange}
        className="bg-transparent text-gray-900 font-bold focus:outline-hidden cursor-pointer pr-1 py-0.5 text-xs sm:text-sm"
      >
        <option value="createdAt-desc">Recommended</option>
        <option value="createdAt-desc">Newest Listings</option>
        <option value="price-asc">Rent: Low to High</option>
        <option value="price-desc">Rent: High to Low</option>
        <option value="name-asc">Name: A to Z</option>
      </select>
    </div>
  );
};

export default PgSortDropdown;
