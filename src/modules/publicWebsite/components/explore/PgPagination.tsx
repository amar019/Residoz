import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PublicPgPagination } from "../../types/publicPg.types";

interface PgPaginationProps {
  pagination?: PublicPgPagination;
  onPageChange: (newPage: number) => void;
}

export const PgPagination: React.FC<PgPaginationProps> = ({
  pagination,
  onPageChange,
}) => {
  if (!pagination || pagination.totalPages <= 1) {
    return null;
  }

  const { page, totalPages, total, limit } = pagination;
  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-[#D9DED7]">
      <div className="text-xs text-gray-500 font-medium">
        Showing <span className="font-bold text-gray-800">{startItem}</span> -{" "}
        <span className="font-bold text-gray-800">{endItem}</span> of{" "}
        <span className="font-bold text-gray-800">{total}</span> properties
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={!pagination.hasPrevPage}
          className="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl border border-[#D9DED7] bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs"
          aria-label="Previous Page"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Page indicators */}
        {Array.from({ length: totalPages }, (_, i) => i + 1)
          .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
          .map((p, idx, arr) => {
            const prev = arr[idx - 1];
            const showEllipsis = prev && p - prev > 1;

            return (
              <React.Fragment key={p}>
                {showEllipsis && (
                  <span className="px-1.5 sm:px-2 text-xs text-gray-400 font-bold select-none">...</span>
                )}
                <button
                  type="button"
                  onClick={() => onPageChange(p)}
                  className={`w-10 h-10 sm:w-9 sm:h-9 rounded-xl text-xs font-bold transition-all shadow-2xs ${
                    p === page
                      ? "bg-[#28513D] text-white border border-[#28513D]"
                      : "bg-white text-gray-700 border border-[#D9DED7] hover:bg-gray-50"
                  }`}
                >
                  {p}
                </button>
              </React.Fragment>
            );
          })}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={!pagination.hasNextPage}
          className="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl border border-[#D9DED7] bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs"
          aria-label="Next Page"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default PgPagination;
