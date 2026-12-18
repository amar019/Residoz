import React from "react";
import {
  Eye,
  MessageSquare,
  Building2,
  Image as ImageIcon,
  User,
  Inbox,
  RotateCcw,
} from "lucide-react";
import type { Enquiry } from "../../../types/enquiry.types";
import EnquiryStatusBadge from "./EnquiryStatusBadge";
import EnquiryPriorityBadge from "./EnquiryPriorityBadge";
import EnquiryCategoryBadge from "./EnquiryCategoryBadge";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface EnquiryTableProps {
  enquiries: Enquiry[];
  isLoading: boolean;
  onViewEnquiry: (enquiry: Enquiry) => void;
  onOpenChangeStatus?: (enquiry: Enquiry) => void;
  onClearFilters?: () => void;
  hasActiveFilters?: boolean;
}

export const EnquiryTable: React.FC<EnquiryTableProps> = ({
  enquiries,
  isLoading,
  onViewEnquiry,
  onOpenChangeStatus,
  onClearFilters,
  hasActiveFilters,
}) => {
  // Helper to extract resident display name
  const getResidentName = (enquiry: Enquiry): string => {
    if (enquiry.residentName && enquiry.residentName.trim()) {
      return enquiry.residentName;
    }
    if (typeof enquiry.userId === "object" && enquiry.userId?.profile) {
      const { firstName, lastName } = enquiry.userId.profile;
      const combined = `${firstName || ""} ${lastName || ""}`.trim();
      if (combined) return combined;
    }
    if (typeof enquiry.userId === "object" && enquiry.userId?.mobile) {
      return `Resident (${formatPhoneDisplay(enquiry.userId.mobile)})`;
    }
    return "—";
  };

  // Helper to extract property display name
  const getPropertyName = (enquiry: Enquiry): string => {
    if (typeof enquiry.propertyId === "object" && enquiry.propertyId?.name) {
      return enquiry.propertyId.name;
    }
    if (typeof enquiry.propertyId === "string" && enquiry.propertyId.trim()) {
      return enquiry.propertyId;
    }
    return "—";
  };

  // Helper to format date
  const formatDate = (dateString?: string): string => {
    if (!dateString) return "—";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "—";
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    } catch {
      return "—";
    }
  };

  // Check if enquiry has attached images
  const getImagesCount = (enquiry: Enquiry): number => {
    const images = enquiry.images || enquiry.photos || enquiry.attachments || [];
    return Array.isArray(images) ? images.length : 0;
  };

  // 1. Loading Skeleton State
  if (isLoading) {
    return (
      <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-xs overflow-hidden">
        <div className="divide-y divide-slate-100">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="p-4 sm:p-5 flex items-center justify-between gap-4 animate-pulse">
              <div className="flex items-center gap-3.5 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-slate-100 shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-slate-100 rounded-md w-1/3" />
                  <div className="h-3 bg-slate-100 rounded-md w-1/2" />
                </div>
              </div>
              <div className="hidden md:flex items-center gap-3 w-1/3 justify-end">
                <div className="h-6 w-16 bg-slate-100 rounded-full" />
                <div className="h-6 w-20 bg-slate-100 rounded-full" />
                <div className="h-8 w-20 bg-slate-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 2. Empty State
  if (enquiries.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-xs p-10 lg:p-16 text-center">
        <div className="w-16 h-16 rounded-3xl bg-[#F5F1E8] border border-[#D9DED7] mx-auto flex items-center justify-center text-[#28513D] mb-4 shadow-2xs">
          <Inbox size={32} />
        </div>
        <h3 className="text-base font-bold text-slate-900 tracking-tight">
          {hasActiveFilters ? "No enquiries found" : "No enquiries yet"}
        </h3>
        <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto leading-relaxed">
          {hasActiveFilters
            ? "Try adjusting your search or filters to find what you are looking for."
            : "Resident enquiries will appear here when someone reports an issue."}
        </p>

        {hasActiveFilters && onClearFilters && (
          <div className="mt-5">
            <button
              onClick={onClearFilters}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#28513D] text-white hover:brightness-110 shadow-xs transition cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Desktop / Tablet Table View (hidden on small mobile screens) */}
      <div className="hidden md:block bg-white rounded-3xl border border-[#D9DED7] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D9DED7] bg-[#F5F1E8]/60 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4 lg:px-5">Resident</th>
                <th className="py-3.5 px-4">Title & Description</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Property</th>
                <th className="py-3.5 px-3 text-center">Room / Bed</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Submitted</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {enquiries.map((enquiry) => {
                const residentName = getResidentName(enquiry);
                const propertyName = getPropertyName(enquiry);
                const imgCount = getImagesCount(enquiry);
                const responseCount =
                  (enquiry.responseHistory || enquiry.responses || []).length;

                return (
                  <tr
                    key={enquiry._id}
                    onClick={() => onViewEnquiry(enquiry)}
                    className="group hover:bg-[#F5F1E8]/50 transition-colors cursor-pointer"
                  >
                    {/* Resident */}
                    <td className="py-3.5 px-4 lg:px-5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#F5F1E8] border border-[#D9DED7] text-[#28513D] flex items-center justify-center font-bold text-xs shrink-0 group-hover:border-[#28513D]/40 transition">
                          {residentName !== "—" ? residentName.charAt(0).toUpperCase() : <User size={14} />}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 group-hover:text-[#28513D] transition truncate">
                            {residentName}
                          </p>
                          {enquiry.mobileNumber && (
                            <p className="text-[10.5px] text-slate-400 truncate">
                              {formatPhoneDisplay(enquiry.mobileNumber)}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Title & Preview */}
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="flex items-start gap-1.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900 group-hover:text-[#28513D] transition truncate block">
                              {enquiry.title || "Untitled Enquiry"}
                            </span>
                            {imgCount > 0 && (
                              <span
                                className="inline-flex items-center gap-0.5 text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md shrink-0"
                                title={`${imgCount} attached images`}
                              >
                                <ImageIcon size={10} />
                                {imgCount}
                              </span>
                            )}
                            {responseCount > 0 && (
                              <span
                                className="inline-flex items-center gap-0.5 text-[10px] text-[#28513D] bg-[#F5F1E8] px-1.5 py-0.5 rounded-md font-semibold shrink-0"
                                title={`${responseCount} admin responses`}
                              >
                                <MessageSquare size={10} />
                                {responseCount}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {enquiry.message || "—"}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      <EnquiryCategoryBadge category={enquiry.category} size="sm" />
                    </td>

                    {/* Property */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-slate-700 truncate max-w-[150px]">
                        <Building2 size={13} className="text-[#28513D] shrink-0" />
                        <span className="truncate font-medium">{propertyName}</span>
                      </div>
                    </td>

                    {/* Room & Bed */}
                    <td className="py-3.5 px-3 text-center whitespace-nowrap">
                      {enquiry.roomNumber || enquiry.bedNumber ? (
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700">
                          {enquiry.roomNumber ? `R-${enquiry.roomNumber}` : "—"}
                          {enquiry.bedNumber ? ` / ${enquiry.bedNumber}` : ""}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    {/* Priority */}
                    <td className="py-3.5 px-4">
                      <EnquiryPriorityBadge priority={enquiry.priority} size="sm" />
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      {onOpenChangeStatus ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenChangeStatus(enquiry);
                          }}
                          className="inline-flex items-center gap-1 cursor-pointer transition hover:opacity-80"
                          title="Click to change status"
                        >
                          <EnquiryStatusBadge status={enquiry.status} size="sm" />
                          <RotateCcw size={10} className="text-slate-400" />
                        </button>
                      ) : (
                        <EnquiryStatusBadge status={enquiry.status} size="sm" />
                      )}
                    </td>

                    {/* Submitted Date */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-[11px] text-slate-500">
                      {formatDate(enquiry.createdAt)}
                    </td>

                    {/* Action */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {onOpenChangeStatus && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenChangeStatus(enquiry);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition cursor-pointer"
                            title="Change status"
                          >
                            <RotateCcw size={12} />
                            <span>Status</span>
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewEnquiry(enquiry);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 hover:text-[#28513D] text-xs font-semibold shadow-2xs transition cursor-pointer"
                        >
                          <Eye size={13} />
                          <span>View</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Responsive Cards View */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {enquiries.map((enquiry) => {
          const residentName = getResidentName(enquiry);
          const propertyName = getPropertyName(enquiry);
          const imgCount = getImagesCount(enquiry);

          return (
            <div
              key={enquiry._id}
              onClick={() => onViewEnquiry(enquiry)}
              className="bg-white p-4 rounded-3xl border border-[#D9DED7] shadow-xs space-y-3 cursor-pointer hover:border-[#28513D]/40 transition"
            >
              {/* Header Badges */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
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
                <span className="text-[10px] text-slate-400">
                  {formatDate(enquiry.createdAt)}
                </span>
              </div>

              {/* Title & Preview */}
              <div>
                <h4 className="font-bold text-sm text-slate-900 line-clamp-1">
                  {enquiry.title || "Untitled Enquiry"}
                </h4>
                <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                  {enquiry.message || "—"}
                </p>
              </div>

              {/* Meta tags */}
              <div className="flex items-center gap-2 flex-wrap text-xs text-slate-600 pt-1 border-t border-slate-100">
                <EnquiryCategoryBadge category={enquiry.category} size="sm" />
                <span className="text-slate-300">•</span>
                <span className="truncate max-w-[140px] font-medium">{propertyName}</span>
                {enquiry.roomNumber && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span className="font-semibold text-slate-700">
                      Room {enquiry.roomNumber}
                    </span>
                  </>
                )}
              </div>

              {/* Bottom Resident Info & View Action */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-full bg-[#F5F1E8] border border-[#D9DED7] text-[#28513D] flex items-center justify-center font-bold text-[10px] shrink-0">
                    {residentName !== "—" ? residentName.charAt(0).toUpperCase() : <User size={11} />}
                  </div>
                  <span className="text-xs font-semibold text-slate-800 truncate">
                    {residentName}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {imgCount > 0 && (
                    <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <ImageIcon size={11} /> {imgCount}
                    </span>
                  )}
                  <span className="text-xs font-bold text-[#28513D] hover:underline">
                    Details →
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
