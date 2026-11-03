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
      case "createdAt-desc":
      default:
        onSortChange("createdAt", "desc");
        break;
    }
  };

  return (
    <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-2xl border border-[#E8E0D8] text-xs font-semibold text-gray-700 shadow-2xs">
      <ArrowDownUp className="w-3.5 h-3.5 text-[#285F49] shrink-0" />
      <span className="text-gray-500 hidden sm:inline">Sort:</span>
      <select
        value={currentKey}
        onChange={handleChange}
        className="bg-transparent text-gray-900 font-bold focus:outline-hidden cursor-pointer"
      >
        <option value="createdAt-desc">Newest Listings</option>
        <option value="price-asc">Rent: Low to High</option>
        <option value="price-desc">Rent: High to Low</option>
        <option value="name-asc">Name: A to Z</option>
      </select>
    </div>
  );
};

