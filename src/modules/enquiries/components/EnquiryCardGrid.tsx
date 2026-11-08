import React from "react";
import { Inbox, RotateCcw } from "lucide-react";
import type { Enquiry } from "../../../types/enquiry.types";
import EnquiryCard from "./EnquiryCard";

interface EnquiryCardGridProps {
  enquiries: Enquiry[];
  isLoading: boolean;
  onViewEnquiry: (enquiry: Enquiry) => void;
  onOpenChangeStatus?: (enquiry: Enquiry) => void;
  onClearFilters?: () => void;
  hasActiveFilters?: boolean;
}

export const EnquiryCardGrid: React.FC<EnquiryCardGridProps> = ({
  enquiries,
  isLoading,
  onViewEnquiry,
  onOpenChangeStatus,
  onClearFilters,
  hasActiveFilters,
}) => {
  // 1. Loading Skeleton State
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-3xl border border-[#D9DED7] p-5 space-y-4 animate-pulse shadow-xs"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 bg-slate-200 rounded w-24" />
              <div className="h-5 bg-slate-200 rounded-full w-16" />
            </div>
            <div className="h-5 bg-slate-200 rounded w-3/4" />
            <div className="space-y-2">
              <div className="h-3 bg-slate-100 rounded w-full" />
              <div className="h-3 bg-slate-100 rounded w-4/5" />
            </div>
            <div className="h-14 bg-slate-50 rounded-2xl" />
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <div className="h-5 bg-slate-200 rounded-full w-20" />
              <div className="h-4 bg-slate-200 rounded w-20" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // 2. Empty State
  if (enquiries.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-xs p-10 sm:p-16 text-center">
        <div className="w-16 h-16 rounded-3xl bg-[#F5F1E8] border border-[#D9DED7] mx-auto flex items-center justify-center text-[#28513D] mb-4 shadow-2xs">
          <Inbox size={32} />
        </div>
        <h3 className="text-base font-bold text-slate-900 tracking-tight">
          {hasActiveFilters ? "No matching enquiries found" : "No enquiries recorded"}
        </h3>
        <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto leading-relaxed">
          {hasActiveFilters
            ? "Try adjusting your search query or filters to find what you are looking for."
            : "Resident complaints and enquiries will appear here as cards when submitted."}
        </p>

        {hasActiveFilters && onClearFilters && (
          <div className="mt-5">
            <button
              onClick={onClearFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#28513D] text-white hover:brightness-110 shadow-xs transition cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>Clear Filters</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  // 3. Grid of Individual Compact Enquiry Cards
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
      {enquiries.map((enquiry) => (
        <EnquiryCard
          key={enquiry._id}
          enquiry={enquiry}
          onViewDetails={onViewEnquiry}
          onOpenChangeStatus={onOpenChangeStatus}
        />
      ))}
    </div>
  );
};

export default EnquiryCardGrid;

