import React from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import type { EnquiryPagination } from "../../../types/enquiry.types";

interface EnquiryPaginationBarProps {
  pagination: EnquiryPagination;
  onPageChange: (newPage: number) => void;
  onLimitChange: (newLimit: number) => void;
  isLoading?: boolean;
}

export const EnquiryPaginationBar: React.FC<EnquiryPaginationBarProps> = ({
  pagination,
  onPageChange,
  onLimitChange,
  isLoading = false,
}) => {
  const { total, page, limit, totalPages } = pagination;

  if (total === 0) return null;

  const startRecord = Math.min(total, (page - 1) * limit + 1);
  const endRecord = Math.min(total, page * limit);

  // Generate page numbers array with intelligent ellipsis
  const getPageNumbers = () => {
    const pages: (number | "...")[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push("...");

      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (page < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  };

  const pages = getPageNumbers();

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-white border border-[#D9DED7] rounded-3xl shadow-xs">
      {/* Range and count label */}
      <div className="flex items-center gap-2 text-xs text-slate-600 order-2 sm:order-1">
        <span>
          Showing <strong className="text-slate-900 font-bold">{startRecord}</strong> to{" "}
          <strong className="text-slate-900 font-bold">{endRecord}</strong> of{" "}
          <strong className="text-[#28513D] font-bold">{total.toLocaleString()}</strong> enquiries
        </span>

        {/* Page size dropdown */}
        <div className="flex items-center gap-1.5 ml-2 pl-3 border-l border-slate-200">
          <span className="text-[11px] text-slate-400">Rows:</span>
          <select
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            disabled={isLoading}
            className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#28513D] cursor-pointer"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center gap-1 order-1 sm:order-2">
        {/* First page */}
        <button
          onClick={() => onPageChange(1)}
          disabled={page <= 1 || isLoading}
          className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-[#F5F1E8] hover:text-[#28513D] disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
          title="First page"
        >
          <ChevronsLeft size={15} />
        </button>

        {/* Previous page */}
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1 || isLoading}
          className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-[#F5F1E8] hover:text-[#28513D] disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
          title="Previous page"
        >
          <ChevronLeft size={15} />
        </button>

        {/* Page Number Buttons */}
        <div className="flex items-center gap-1 mx-1">
          {pages.map((p, idx) => {
            if (p === "...") {
              return (
                <span key={`ellipsis-${idx}`} className="px-2 text-xs text-slate-400">
                  ...
                </span>
              );
            }

            const isCurrent = p === page;
            return (
              <button
                key={`page-${p}`}
                onClick={() => onPageChange(p)}
                disabled={isLoading}
                className={`min-w-[30px] h-7 px-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  isCurrent
                    ? "bg-[#28513D] text-white shadow-xs"
                    : "text-slate-600 hover:bg-[#F5F1E8] hover:text-[#28513D]"
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>

        {/* Next page */}
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages || isLoading}
          className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-[#F5F1E8] hover:text-[#28513D] disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
          title="Next page"
        >
          <ChevronRight size={15} />
        </button>

        {/* Last page */}
        <button
          onClick={() => onPageChange(totalPages)}
          disabled={page >= totalPages || isLoading}
          className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-[#F5F1E8] hover:text-[#28513D] disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
          title="Last page"
        >
          <ChevronsRight size={15} />
        </button>
      </div>
    </div>
  );
};

export default EnquiryPaginationBar;
