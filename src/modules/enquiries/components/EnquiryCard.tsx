import React from "react";
import {
  Building2,
  Calendar,
  Image as ImageIcon,
  ArrowRight,
  User,
  ChevronDown,
  DoorOpen,
} from "lucide-react";
import type { Enquiry } from "../../../types/enquiry.types";
import EnquiryPriorityBadge from "./EnquiryPriorityBadge";
import EnquiryCategoryBadge from "./EnquiryCategoryBadge";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface EnquiryCardProps {
  enquiry: Enquiry;
  onViewDetails: (enquiry: Enquiry) => void;
  onOpenChangeStatus?: (enquiry: Enquiry) => void;
}

export const EnquiryCard: React.FC<EnquiryCardProps> = ({
  enquiry,
  onViewDetails,
  onOpenChangeStatus,
}) => {
  // Extract Resident Name safely
  const getResidentName = (): string => {
    if (enquiry.residentName && enquiry.residentName.trim()) {
      return enquiry.residentName;
    }
    if (typeof enquiry.userId === "object" && enquiry.userId?.profile) {
      const { firstName, lastName } = enquiry.userId.profile;
      const combined = `${firstName || ""} ${lastName || ""}`.trim();
      if (combined) return combined;
    }
    if (typeof enquiry.userId === "object" && (enquiry.userId as any)?.name) {
      return (enquiry.userId as any).name;
    }
    if (typeof enquiry.userId === "object" && enquiry.userId?.mobile) {
      return `Resident (${formatPhoneDisplay(enquiry.userId.mobile)})`;
    }
    return "Resident";
  };

  // Extract Property Name safely
  const getPropertyName = (): string | null => {
    if (typeof enquiry.propertyId === "object" && enquiry.propertyId?.name) {
      return enquiry.propertyId.name;
    }
    if (typeof enquiry.propertyId === "string" && enquiry.propertyId.trim()) {
      return enquiry.propertyId;
    }
    return null;
  };

  // Extract Room, Bed, Building, and Floor info
  const getLocationInfo = (): string => {
    const parts: string[] = [];

    if (enquiry.roomNumber) {
      parts.push(`Room ${enquiry.roomNumber}`);
    }

    const anyEnquiry = enquiry as any;
    const building =
      anyEnquiry.buildingName ||
      anyEnquiry.building?.name ||
      null;

    const floor =
      anyEnquiry.floorName ||
      (anyEnquiry.floorNumber ? `Floor ${anyEnquiry.floorNumber}` : null);

    if (building) {
      parts.push(building);
    } else if (floor) {
      parts.push(floor);
    } else if (enquiry.bedNumber) {
      parts.push(`Bed ${enquiry.bedNumber}`);
    }

    if (parts.length === 0) {
      return "Common Area";
    }

    return parts.join(" · ");
  };

  // Calculate actual attachment count
  const attachments = (
    enquiry.images ||
    enquiry.photos ||
    enquiry.attachments ||
    []
  );
  const attachmentCount = attachments.length;

  // Format creation date
  const formatDate = (dateString?: string): string => {
    if (!dateString) return "—";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "—";
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    } catch {
      return "—";
    }
  };

  const residentName = getResidentName();
  const propertyName = getPropertyName();
  const locationInfo = getLocationInfo();
  const shortId = enquiry._id ? `#${enquiry._id.slice(-6).toUpperCase()}` : "";
  const isUrgent = enquiry.priority === "URGENT";

  // Status button appearance styling
  const getStatusButtonConfig = () => {
    const s = (enquiry.status || "").toUpperCase();
    switch (s) {
      case "OPEN":
        return {
          label: "Open",
          buttonStyles:
            "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200",
          dotColor: "bg-blue-600",
        };
      case "IN_PROGRESS":
        return {
          label: "In Progress",
          buttonStyles:
            "bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200",
          dotColor: "bg-amber-500",
        };
      case "RESOLVED":
        return {
          label: "Resolved",
          buttonStyles:
            "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200",
          dotColor: "bg-emerald-600",
        };
      case "CLOSED":
        return {
          label: "Closed",
          buttonStyles:
            "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300",
          dotColor: "bg-slate-500",
        };
      default:
        return {
          label: enquiry.status || "Status",
          buttonStyles:
            "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200",
          dotColor: "bg-slate-400",
        };
    }
  };

  const statusConfig = getStatusButtonConfig();

  return (
    <div
      onClick={() => onViewDetails(enquiry)}
      className={`group bg-white rounded-3xl border border-[#D9DED7] hover:border-[#28513D]/40 p-5 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between cursor-pointer relative overflow-hidden ${
        isUrgent ? "border-l-4 border-l-rose-500" : ""
      }`}
    >
      {/* ======================================================== */}
      {/* 1. CARD TOP: Header with Title, Priority Badge & ID     */}
      {/* ======================================================== */}
      <div>
        <div className="flex items-start justify-between gap-2.5 mb-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-mono font-bold text-slate-400 shrink-0">
                {shortId}
              </span>
              <EnquiryCategoryBadge category={enquiry.category} size="sm" />
            </div>

            <h3
              className="text-sm font-bold text-slate-900 group-hover:text-[#28513D] transition-colors line-clamp-1 tracking-tight"
              title={enquiry.title}
            >
              {enquiry.title || "Untitled Enquiry"}
            </h3>
          </div>

          <div className="shrink-0">
            <EnquiryPriorityBadge priority={enquiry.priority} size="sm" />
          </div>
        </div>

        {/* Message snippet preview */}
        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3.5">
          {enquiry.message || "No description provided."}
        </p>

        {/* ======================================================== */}
        {/* 2. RESIDENT AND LOCATION DETAILS                        */}
        {/* ======================================================== */}
        <div className="space-y-1.5 py-2.5 px-3 rounded-2xl bg-[#F5F1E8]/80 border border-[#D9DED7]/60 mb-3.5 text-xs">
          {/* Resident row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="w-5 h-5 rounded-full bg-white border border-[#D9DED7] text-[#28513D] flex items-center justify-center font-bold text-[10px] shrink-0">
                {residentName !== "Resident" ? residentName.charAt(0).toUpperCase() : <User size={10} />}
              </div>
              <span className="font-bold text-slate-800 truncate">
                {residentName}
              </span>
            </div>

            {enquiry.mobileNumber && (
              <span className="text-[11px] font-mono text-slate-400 shrink-0">
                {formatPhoneDisplay(enquiry.mobileNumber)}
              </span>
            )}
          </div>

          {/* Location row: Room & Building */}
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 pt-1 border-t border-[#D9DED7]/40">
            <div className="flex items-center gap-1 min-w-0 font-medium">
              <DoorOpen size={12} className="text-[#28513D] shrink-0" />
              <span className="truncate">{locationInfo}</span>
            </div>

            {propertyName && (
              <div className="flex items-center gap-1 text-slate-400 truncate max-w-[120px]" title={propertyName}>
                <Building2 size={11} className="shrink-0" />
                <span className="truncate">{propertyName}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 3. CARD FOOTER: Date & Attachments (Meta Strip)          */}
      {/*    Followed by Action Row (Status Button + View Details) */}
      {/* ======================================================== */}
      <div className="pt-3 border-t border-slate-100 space-y-2.5">
        {/* Meta strip: Date and optional Attachments */}
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5 text-slate-400 font-medium">
            <Calendar size={12} className="text-slate-400 shrink-0" />
            <span className="whitespace-nowrap">{formatDate(enquiry.createdAt)}</span>
          </div>

          {attachmentCount > 0 && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200/80 text-slate-600 text-[10.5px] font-semibold"
              title={`${attachmentCount} image attachment${attachmentCount > 1 ? "s" : ""}`}
            >
              <ImageIcon size={11} className="text-slate-500" />
              <span>{attachmentCount} photo{attachmentCount > 1 ? "s" : ""}</span>
            </span>
          )}
        </div>

        {/* Action Row: Interactive Status Button + View Details Button */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {/* Status Button (clearly looks and behaves like an interactive button) */}
          {onOpenChangeStatus ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenChangeStatus(enquiry);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition shadow-2xs hover:shadow-xs active:scale-[0.98] cursor-pointer ${statusConfig.buttonStyles}`}
              title="Click to change status"
            >
              <span className={`w-2 h-2 rounded-full ${statusConfig.dotColor} shrink-0`} />
              <span>{statusConfig.label}</span>
              <ChevronDown size={12} className="opacity-60 shrink-0" />
            </button>
          ) : (
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${statusConfig.buttonStyles}`}
            >
              <span className={`w-2 h-2 rounded-full ${statusConfig.dotColor} shrink-0`} />
              <span>{statusConfig.label}</span>
            </div>
          )}

          {/* View Details Button (prominent Residoz primary action button) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails(enquiry);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] active:bg-[#19382A] text-white text-xs font-bold shadow-2xs hover:shadow-xs active:scale-[0.98] transition whitespace-nowrap cursor-pointer"
          >
            <span>View Details</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default EnquiryCard;
