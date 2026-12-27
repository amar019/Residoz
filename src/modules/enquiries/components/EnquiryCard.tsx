import React from "react";
import {
  ArrowRight,
  Building2,
  Calendar,
  DoorOpen,
  Image as ImageIcon,
  MessageSquare,
  User,
} from "lucide-react";
import type { Enquiry } from "../../../types/enquiry.types";
import EnquiryPriorityBadge from "./EnquiryPriorityBadge";
import EnquiryCategoryBadge from "./EnquiryCategoryBadge";
import EnquiryStatusBadge from "./EnquiryStatusBadge";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import {
  formatEnquiryDate,
  getEnquiryAttachmentCount,
  getEnquiryLocationInfo,
  getEnquiryPropertyName,
  getEnquiryResidentName,
  getEnquiryResponseCount,
  getEnquiryShortId,
} from "../utils/enquiryHelpers";

interface EnquiryCardProps {
  enquiry: Enquiry;
  propertyNameMap?: Map<string, string>;
  showPropertyName?: boolean;
  onViewDetails: (enquiry: Enquiry) => void;
  onOpenChangeStatus?: (enquiry: Enquiry) => void;
}

export const EnquiryCard: React.FC<EnquiryCardProps> = ({
  enquiry,
  propertyNameMap,
  showPropertyName = false,
  onViewDetails,
  onOpenChangeStatus,
}) => {
  const residentName = getEnquiryResidentName(enquiry);
  const propertyName = showPropertyName
    ? getEnquiryPropertyName(enquiry, propertyNameMap)
    : null;
  const locationInfo = getEnquiryLocationInfo(enquiry);
  const shortId = getEnquiryShortId(enquiry);
  const attachmentCount = getEnquiryAttachmentCount(enquiry);
  const responseCount = getEnquiryResponseCount(enquiry);
  const isUrgent = enquiry.priority === "URGENT";

  return (
    <article
      onClick={() => onViewDetails(enquiry)}
      className={`group bg-white rounded-2xl border transition-colors p-4 flex flex-col justify-between cursor-pointer shadow-[0_1px_2px_rgba(23,37,29,0.03)] ${
        isUrgent
          ? "border-[#DCE5DF] border-l-4 border-l-rose-500 hover:border-r-[#28513D]/40 hover:border-t-[#28513D]/40 hover:border-b-[#28513D]/40"
          : "border-[#DCE5DF] hover:border-[#28513D]/45"
      }`}
    >
      {/* Top: Short ID, Category, Priority, Title, Snippet */}
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            {shortId && (
              <span className="text-[10.5px] font-mono font-bold text-[#7C8A81] shrink-0">
                {shortId}
              </span>
            )}
            <EnquiryCategoryBadge category={enquiry.category} size="sm" />
          </div>
          <div className="shrink-0">
            <EnquiryPriorityBadge priority={enquiry.priority} size="sm" />
          </div>
        </div>

        <h3
          className="text-sm font-bold text-[#17251D] group-hover:text-[#164E35] transition-colors line-clamp-1 tracking-tight"
          title={enquiry.title}
        >
          {enquiry.title || "Untitled Enquiry"}
        </h3>

        <p className="text-xs text-[#5C6B62] line-clamp-2 leading-relaxed mt-1 mb-3">
          {enquiry.message || "No description provided."}
        </p>

        {/* Resident & Location Strip */}
        <div className="px-3 py-2 rounded-xl bg-[#F8FAF8] border border-[#E5ECE7] space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="w-5 h-5 rounded-full bg-[#EEF5F0] border border-[#D8E7DD] text-[#164E35] flex items-center justify-center font-bold text-[10px] shrink-0">
                {residentName !== "Resident" ? (
                  residentName.charAt(0).toUpperCase()
                ) : (
                  <User size={10} />
                )}
              </div>
              <span className="font-semibold text-[#17251D] truncate">
                {residentName}
              </span>
            </div>

            {enquiry.mobileNumber && (
              <span className="text-[10.5px] font-mono text-[#6B7A71] shrink-0">
                {formatPhoneDisplay(enquiry.mobileNumber)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-[#5C6B62] pt-1 border-t border-[#E5ECE7]">
            <div className="flex items-center gap-1 min-w-0 font-medium">
              <DoorOpen size={12} className="text-[#164E35] shrink-0" />
              <span className="truncate">{locationInfo}</span>
            </div>

            {propertyName && (
              <div
                className="flex items-center gap-1 text-[#6B7A71] truncate max-w-[130px]"
                title={propertyName}
              >
                <Building2 size={11} className="shrink-0" />
                <span className="truncate">{propertyName}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer: Meta & Single Status Action + View Link */}
      <div className="pt-3 mt-3 border-t border-[#EDF1EE] space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B7A71]">
          <div className="flex items-center gap-1 min-w-0">
            <Calendar size={11.5} className="shrink-0 text-[#7C8A81]" />
            <span className="truncate tabular-nums">
              {formatEnquiryDate(enquiry.createdAt)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {attachmentCount > 0 && (
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F4F7F5] border border-[#E5ECE7] text-[10px] font-semibold text-[#5C6B62] tabular-nums"
                title={`${attachmentCount} attached photo${attachmentCount > 1 ? "s" : ""}`}
              >
                <ImageIcon size={10.5} />
                {attachmentCount}
              </span>
            )}
            {responseCount > 0 && (
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#EEF5F0] border border-[#D8E7DD] text-[10px] font-semibold text-[#164E35] tabular-nums"
                title={`${responseCount} response${responseCount > 1 ? "s" : ""}`}
              >
                <MessageSquare size={10.5} />
                {responseCount}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          {/* Single interactive status pill */}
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
              <EnquiryStatusBadge status={enquiry.status} size="sm" />
            </button>
          ) : (
            <EnquiryStatusBadge status={enquiry.status} size="sm" />
          )}

          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#164E35] group-hover:gap-1.5 transition-all">
            <span>View</span>
            <ArrowRight size={13} />
          </span>
        </div>
      </div>
    </article>
  );
};

export default EnquiryCard;
