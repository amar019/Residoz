import React from "react";
import {
  ArrowRight,
  Image as ImageIcon,
  Inbox,
  MessageSquare,
  RotateCcw,
  User,
} from "lucide-react";
import type { Enquiry } from "../../../types/enquiry.types";
import EnquiryStatusBadge from "./EnquiryStatusBadge";
import EnquiryPriorityBadge from "./EnquiryPriorityBadge";
import EnquiryCategoryBadge from "./EnquiryCategoryBadge";
import {
  formatEnquiryDate,
  getEnquiryAttachmentCount,
  getEnquiryLocationInfo,
  getEnquiryPropertyName,
  getEnquiryResidentName,
  getEnquiryResponseCount,
  getEnquiryShortId,
} from "../utils/enquiryHelpers";

interface EnquiryTableProps {
  enquiries: Enquiry[];
  propertyNameMap?: Map<string, string>;
  showPropertyName?: boolean;
  isLoading: boolean;
  onViewEnquiry: (enquiry: Enquiry) => void;
  onOpenChangeStatus?: (enquiry: Enquiry) => void;
  onClearFilters?: () => void;
  hasActiveFilters?: boolean;
}

export const EnquiryTable: React.FC<EnquiryTableProps> = ({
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
      <div className="bg-white rounded-2xl border border-[#DCE5DF] overflow-hidden">
        <div className="divide-y divide-[#EDF1EE]">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="p-4 flex items-center justify-between gap-4 animate-pulse"
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="h-4 bg-[#F2F6F3] rounded w-1/3" />
                <div className="h-3 bg-[#F4F7F5] rounded w-1/2" />
              </div>
              <div className="hidden md:flex items-center gap-3">
                <div className="h-5 w-16 bg-[#F2F6F3] rounded-md" />
                <div className="h-5 w-20 bg-[#F2F6F3] rounded-md" />
              </div>
            </div>
          ))}
        </div>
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
            {hasActiveFilters ? "No matching enquiries" : "No enquiries yet"}
          </h3>
          <p className="text-xs text-[#5C6B62] max-w-sm mx-auto">
            {hasActiveFilters
              ? "Try adjusting your search or filters to find what you need."
              : "Resident enquiries will appear here when someone reports an issue."}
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
    <div className="space-y-3">
      {/* Desktop Clean 6-Column Table */}
      <div className="hidden md:block bg-white rounded-2xl border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#DCE5DF] bg-[#F4F7F5] text-[10.5px] font-bold uppercase tracking-wider text-[#5C6B62]">
                <th className="py-3 px-4">Issue</th>
                <th className="py-3 px-3">Resident &amp; Room</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1EE] text-[#17251D]">
              {enquiries.map((enquiry) => {
                const residentName = getEnquiryResidentName(enquiry);
                const propertyName = showPropertyName
                  ? getEnquiryPropertyName(enquiry, propertyNameMap)
                  : null;
                const locationInfo = getEnquiryLocationInfo(enquiry);
                const shortId = getEnquiryShortId(enquiry);
                const imgCount = getEnquiryAttachmentCount(enquiry);
                const responseCount = getEnquiryResponseCount(enquiry);
                const isUrgent = enquiry.priority === "URGENT";

                return (
                  <tr
                    key={enquiry._id}
                    onClick={() => onViewEnquiry(enquiry)}
                    className={`group hover:bg-[#F8FAF8] transition-colors cursor-pointer ${
                      isUrgent ? "border-l-4 border-l-rose-500" : ""
                    }`}
                  >
                    {/* 1. Issue */}
                    <td className="py-3 px-4 max-w-xs">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {shortId && (
                            <span className="text-[10px] font-mono font-bold text-[#7C8A81] shrink-0">
                              {shortId}
                            </span>
                          )}
                          <span className="font-bold text-[#17251D] group-hover:text-[#164E35] transition truncate">
                            {enquiry.title || "Untitled Enquiry"}
                          </span>
                          {imgCount > 0 && (
                            <span
                              className="inline-flex items-center gap-0.5 text-[10px] text-[#5C6B62] bg-[#F4F7F5] border border-[#E5ECE7] px-1.5 py-0.5 rounded shrink-0 tabular-nums"
                              title={`${imgCount} attached images`}
                            >
                              <ImageIcon size={10} />
                              {imgCount}
                            </span>
                          )}
                          {responseCount > 0 && (
                            <span
                              className="inline-flex items-center gap-0.5 text-[10px] text-[#164E35] bg-[#EEF5F0] border border-[#D8E7DD] px-1.5 py-0.5 rounded font-semibold shrink-0 tabular-nums"
                              title={`${responseCount} responses`}
                            >
                              <MessageSquare size={10} />
                              {responseCount}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#5C6B62] truncate mt-0.5">
                          {enquiry.message || "—"}
                        </p>
                      </div>
                    </td>

                    {/* 2. Resident & Room */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-[#EEF5F0] border border-[#D8E7DD] text-[#164E35] flex items-center justify-center font-bold text-[10.5px] shrink-0">
                          {residentName !== "Resident" ? (
                            residentName.charAt(0).toUpperCase()
                          ) : (
                            <User size={12} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#17251D] truncate max-w-[160px]">
                            {residentName}
                          </p>
                          <p className="text-[10.5px] text-[#5C6B62] truncate max-w-[180px]">
                            {locationInfo}
                            {propertyName ? ` · ${propertyName}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* 3. Category */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <EnquiryCategoryBadge
                        category={enquiry.category}
                        size="sm"
                      />
                    </td>

                    {/* 4. Priority */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <EnquiryPriorityBadge
                        priority={enquiry.priority}
                        size="sm"
                      />
                    </td>

                    {/* 5. Status (Single clickable trigger) */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      {onOpenChangeStatus ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenChangeStatus(enquiry);
                          }}
                          className="cursor-pointer transition hover:opacity-80"
                          title="Change status"
                        >
                          <EnquiryStatusBadge
                            status={enquiry.status}
                            size="sm"
                          />
                        </button>
                      ) : (
                        <EnquiryStatusBadge status={enquiry.status} size="sm" />
                      )}
                    </td>

                    {/* 6. Submitted + subtle View affordance */}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2 text-[11px] text-[#5C6B62]">
                        <span className="tabular-nums">
                          {formatEnquiryDate(enquiry.createdAt, true)}
                        </span>
                        <ArrowRight
                          size={13}
                          className="text-[#164E35] opacity-60 group-hover:opacity-100 transition-opacity"
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards View */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {enquiries.map((enquiry) => {
          const residentName = getEnquiryResidentName(enquiry);
          const propertyName = showPropertyName
            ? getEnquiryPropertyName(enquiry, propertyNameMap)
            : null;
          const locationInfo = getEnquiryLocationInfo(enquiry);
          const imgCount = getEnquiryAttachmentCount(enquiry);
          const isUrgent = enquiry.priority === "URGENT";

          return (
            <div
              key={enquiry._id}
              onClick={() => onViewEnquiry(enquiry)}
              className={`bg-white p-4 rounded-2xl border shadow-[0_1px_2px_rgba(23,37,29,0.03)] space-y-2.5 cursor-pointer transition ${
                isUrgent
                  ? "border-[#DCE5DF] border-l-4 border-l-rose-500"
                  : "border-[#DCE5DF] hover:border-[#28513D]/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {onOpenChangeStatus ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenChangeStatus(enquiry);
                      }}
                      className="cursor-pointer"
                      title="Change status"
                    >
                      <EnquiryStatusBadge status={enquiry.status} size="sm" />
                    </button>
                  ) : (
                    <EnquiryStatusBadge status={enquiry.status} size="sm" />
                  )}
                  <EnquiryPriorityBadge priority={enquiry.priority} size="sm" />
                </div>
                <span className="text-[10px] text-[#6B7A71] tabular-nums">
                  {formatEnquiryDate(enquiry.createdAt)}
                </span>
              </div>

              <div>
                <h4 className="font-bold text-sm text-[#17251D] line-clamp-1">
                  {enquiry.title || "Untitled Enquiry"}
                </h4>
                <p className="text-xs text-[#5C6B62] line-clamp-2 mt-0.5">
                  {enquiry.message || "—"}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap text-[11px] text-[#5C6B62] pt-2 border-t border-[#EDF1EE]">
                <EnquiryCategoryBadge category={enquiry.category} size="sm" />
                <span className="truncate font-medium">{locationInfo}</span>
                {propertyName && (
                  <span className="truncate max-w-[120px] text-[#7C8A81]">
                    · {propertyName}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#EDF1EE]">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-lg bg-[#EEF5F0] border border-[#D8E7DD] text-[#164E35] flex items-center justify-center font-bold text-[10px] shrink-0">
                    {residentName !== "Resident" ? (
                      residentName.charAt(0).toUpperCase()
                    ) : (
                      <User size={11} />
                    )}
                  </div>
                  <span className="text-xs font-semibold text-[#17251D] truncate">
                    {residentName}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {imgCount > 0 && (
                    <span className="text-[10px] text-[#5C6B62] bg-[#F4F7F5] border border-[#E5ECE7] px-1.5 py-0.5 rounded flex items-center gap-1 tabular-nums">
                      <ImageIcon size={10.5} /> {imgCount}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#164E35]">
                    View <ArrowRight size={12} />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default EnquiryTable;
