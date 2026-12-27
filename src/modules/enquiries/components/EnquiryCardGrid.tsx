import React from "react";
import { Inbox, RotateCcw } from "lucide-react";
import type { Enquiry } from "../../../types/enquiry.types";
import EnquiryCard from "./EnquiryCard";

interface EnquiryCardGridProps {
  enquiries: Enquiry[];
  propertyNameMap?: Map<string, string>;
  showPropertyName?: boolean;
  isLoading: boolean;
  onViewEnquiry: (enquiry: Enquiry) => void;
  onOpenChangeStatus?: (enquiry: Enquiry) => void;
  onClearFilters?: () => void;
  hasActiveFilters?: boolean;
}

export const EnquiryCardGrid: React.FC<EnquiryCardGridProps> = ({
  enquiries,
  propertyNameMap,
  showPropertyName = false,
  isLoading,
  onViewEnquiry,
  onOpenChangeStatus,
  onClearFilters,
  hasActiveFilters,
}) => {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl border border-[#DCE5DF] p-4 space-y-3 animate-pulse"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 bg-[#F2F6F3] rounded w-24" />
              <div className="h-4 bg-[#F2F6F3] rounded-md w-14" />
            </div>
            <div className="h-4 bg-[#F2F6F3] rounded w-3/4" />
            <div className="space-y-1.5">
              <div className="h-3 bg-[#F4F7F5] rounded w-full" />
              <div className="h-3 bg-[#F4F7F5] rounded w-4/5" />
            </div>
            <div className="h-14 bg-[#F8FAF8] rounded-xl" />
            <div className="flex items-center justify-between pt-2 border-t border-[#EDF1EE]">
              <div className="h-5 bg-[#F2F6F3] rounded-md w-20" />
              <div className="h-4 bg-[#F2F6F3] rounded w-12" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (enquiries.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#DCE5DF] p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-[#EEF5F0] text-[#1E6042] mx-auto flex items-center justify-center">
          <Inbox size={24} />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-[#17251D]">
            {hasActiveFilters
              ? "No matching enquiries"
              : "No enquiries recorded yet"}
          </h3>
          <p className="text-xs text-[#5C6B62] max-w-sm mx-auto">
            {hasActiveFilters
              ? "Try adjusting your search or filters to find what you need."
              : "Resident enquiries and complaints will appear here when submitted."}
          </p>
        </div>

        {hasActiveFilters && onClearFilters && (
          <div className="pt-1">
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-semibold border border-[#DCE5DF] text-[#17251D] hover:bg-[#F4F7F5] transition cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>Reset Filters</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {enquiries.map((enquiry) => (
        <EnquiryCard
          key={enquiry._id}
          enquiry={enquiry}
          propertyNameMap={propertyNameMap}
          showPropertyName={showPropertyName}
          onViewDetails={onViewEnquiry}
          onOpenChangeStatus={onOpenChangeStatus}
        />
      ))}
    </div>
  );
};

export default EnquiryCardGrid;
