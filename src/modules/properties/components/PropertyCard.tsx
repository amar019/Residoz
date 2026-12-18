import React, { useState } from "react";
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  BarChart3,
  Edit3,
  Trash2,
  Eye,
  Power,
  Image as ImageIcon,
  Copy,
  Check,
  Share2,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import {
  sanitizeStringList,
  formatPropertyAddress,
  getPropertyCode,
  buildWhatsAppShareUrl,
} from "../propertyUtils";
import { showToastSuccess } from "../../../lib/sweetalert";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface PropertyCardProps {
  property: Property;
  onViewDetails: (property: Property) => void;
  onViewDashboard: (property: Property) => void;
  onEdit: (property: Property) => void;
  onToggleStatus: (property: Property) => void;
  onDelete: (property: Property) => void;
  isStatusChanging?: boolean;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  onViewDetails,
  onViewDashboard,
  onEdit,
  onToggleStatus,
  onDelete,
  isStatusChanging = false,
}) => {
  const [isExpandedAmenities, setIsExpandedAmenities] = useState(false);
  const [hasCopiedCode, setHasCopiedCode] = useState(false);

  const isActive = property.status === "ACTIVE";
  const coverPhoto = property.photos && property.photos.length > 0 ? property.photos[0] : null;
  const propertyCode = getPropertyCode(property);

  const handleCopyCode = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!propertyCode) return;
    navigator.clipboard.writeText(propertyCode);
    setHasCopiedCode(true);
    showToastSuccess(`Property code "${propertyCode}" copied!`);
    setTimeout(() => setHasCopiedCode(false), 2000);
  };

  // Existing Residoz brand color maps - preserved strictly
  const pgTypeColorMap = {
    BOYS: "bg-blue-50 text-blue-700 border-blue-200",
    GIRLS: "bg-pink-50 text-pink-700 border-pink-200",
    CO_ED: "bg-purple-50 text-purple-700 border-purple-200",
  };

  const pgTypeLabelMap = {
    BOYS: "Boys Hostel",
    GIRLS: "Girls Hostel",
    CO_ED: "Co-Ed / Unisex",
  };

  // Sanitize amenities to prevent raw JSON/array stringification
  const amenities = sanitizeStringList(property.amenities);
  const initialLimit = 4;
  const hasExcessAmenities = amenities.length > initialLimit;
  const displayedAmenities = isExpandedAmenities
    ? amenities
    : amenities.slice(0, initialLimit);
  const excessCount = amenities.length - initialLimit;

  // Formatted address for clean wrapping
  const formattedAddress = formatPropertyAddress(property.address);

  return (
    <div className="group bg-white rounded-3xl border border-[#D9DED7] shadow-2xs hover:shadow-lg hover:border-[#28513D]/40 transition-all duration-300 flex flex-col h-full overflow-hidden">
      {/* Property Cover Image & Overlays */}
      <div className="relative h-48 w-full bg-[#F5F1E8] overflow-hidden shrink-0">
        {coverPhoto ? (
          <img
            src={coverPhoto}
            alt={property.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLElement).style.display = "none";
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F5F1E8] to-[#F5F1E8] text-[#28513D]/60">
            <Building2 size={36} className="text-[#28513D] mb-1" />
            <span className="text-xs font-medium text-slate-500">No photos uploaded</span>
          </div>
        )}

        {/* Top Badges (Status & PG Type) */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border backdrop-blur-md shadow-2xs flex items-center gap-1.5 ${
              pgTypeColorMap[property.pgType] || "bg-white/90 text-slate-700 border-[#D9DED7]"
            }`}
          >
            {pgTypeLabelMap[property.pgType] || property.pgType}
          </span>

          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border backdrop-blur-md shadow-2xs flex items-center gap-1.5 ${
              isActive
                ? "bg-[#28513D] text-white border-[#28513D]"
                : "bg-slate-800/85 text-slate-200 border-slate-700"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isActive ? "bg-white animate-pulse" : "bg-slate-400"
              }`}
            />
            {property.status}
          </span>
        </div>

        {/* Photo count indicator */}
        {property.photos && property.photos.length > 0 && (
          <div className="absolute bottom-3 right-3 bg-slate-900/75 backdrop-blur-md text-white text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-xs">
            <ImageIcon size={12} />
            <span>
              {property.photos.length} {property.photos.length === 1 ? "Photo" : "Photos"}
            </span>
          </div>
        )}
      </div>

      {/* Property Details Body */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-3">
          {/* Property Name & Property Code */}
          <div className="flex items-start justify-between gap-2 min-w-0">
            <h3
              onClick={() => onViewDetails(property)}
              className="font-bold text-base text-[#17251D] line-clamp-1 group-hover:text-[#28513D] transition-colors cursor-pointer truncate leading-tight"
              title={property.name}
            >
              {property.name}
            </h3>
          </div>

          {/* Auto-Generated Property Code Pill & Share Action */}
          {propertyCode && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Code:
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#F5F1E8] hover:bg-[#F5F1E8] border border-[#D9DED7] text-[#28513D] font-mono font-bold text-xs transition cursor-pointer group/code"
                title="Click to copy property code for residents"
              >
                <span>{propertyCode}</span>
                {hasCopiedCode ? (
                  <Check size={11} className="text-[#28513D]" />
                ) : (
                  <Copy size={11} className="text-slate-400 group-hover/code:text-[#28513D]" />
                )}
              </button>
              <a
                href={buildWhatsAppShareUrl(property.name, propertyCode)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="p-1 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition"
                title="Share property code on WhatsApp"
              >
                <Share2 size={13} />
              </a>
            </div>
          )}

          {/* Physical Address */}
          <div className="flex items-start gap-1.5 text-xs text-slate-500 min-w-0">
            <MapPin size={14} className="text-[#28513D] shrink-0 mt-0.5" />
            <span
              className="line-clamp-2 leading-relaxed break-words"
              title={formattedAddress || "No address provided"}
            >
              {formattedAddress || "Address not provided"}
            </span>
          </div>

          {/* Contact Pills */}
          {(property.contact?.phone || property.contact?.email) && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
              {property.contact?.phone && (
                <a
                  href={`tel:${property.contact.phone}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 hover:text-[#28513D] transition-colors bg-[#F5F1E8] px-2.5 py-1 rounded-lg border border-[#D9DED7] shrink-0"
                  title={`Call ${property.contact.phone}`}
                >
                  <Phone size={12} className="text-[#28513D] shrink-0" />
                  <span>{formatPhoneDisplay(property.contact.phone)}</span>
                </a>
              )}
              {property.contact?.email && (
                <a
                  href={`mailto:${property.contact.email}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 hover:text-[#28513D] transition-colors bg-[#F5F1E8] px-2.5 py-1 rounded-lg border border-[#D9DED7] max-w-[200px] truncate"
                  title={property.contact.email}
                >
                  <Mail size={12} className="text-slate-400 shrink-0" />
                  <span className="truncate">{property.contact.email}</span>
                </a>
              )}
            </div>
          )}

          {/* Real Facility Capacity Breakdown (Buildings, Floors, Rooms, Beds) */}
          <div className="grid grid-cols-4 gap-1.5 p-2 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-center">
            <div className="p-1">
              <span className="text-[10px] text-slate-500 font-medium block">Buildings</span>
              <span className="text-xs font-bold text-[#17251D]">
                {property.totalBuildings ?? property.buildingsCount ?? 0}
              </span>
            </div>
            <div className="p-1 border-l border-[#D9DED7]">
              <span className="text-[10px] text-slate-500 font-medium block">Floors</span>
              <span className="text-xs font-bold text-[#17251D]">
                {property.totalFloors ?? property.floorsCount ?? 0}
              </span>
            </div>
            <div className="p-1 border-l border-[#D9DED7]">
              <span className="text-[10px] text-slate-500 font-medium block">Rooms</span>
              <span className="text-xs font-bold text-[#17251D]">
                {property.totalRooms ?? property.roomsCount ?? 0}
              </span>
            </div>
            <div
              className="p-1 border-l border-[#D9DED7]"
              title={`${property.occupiedBeds ?? 0} Occupied • ${property.availableBeds ?? 0} Available`}
            >
              <span className="text-[10px] text-[#28513D] font-medium block">Beds</span>
              <span className="text-xs font-bold text-[#28513D]">
                {property.totalBeds ?? property.bedsCount ?? 0}
              </span>
            </div>
          </div>

          {/* Amenities individual chips & expansion control */}
          {amenities.length > 0 && (
            <div className="pt-1 flex flex-wrap items-center gap-1.5">
              {displayedAmenities.map((amenity, idx) => (
                <span
                  key={`${amenity}-${idx}`}
                  className="px-2 py-0.5 text-[10px] font-semibold bg-[#F0D8C0]/40 text-[#28513D] border border-[#D9DED7] rounded-md truncate max-w-[140px]"
                  title={amenity}
                >
                  {amenity}
                </span>
              ))}

              {hasExcessAmenities && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpandedAmenities(!isExpandedAmenities);
                  }}
                  className="px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:text-[#28513D] bg-[#F5F1E8] hover:bg-[#F5F1E8] rounded-md border border-[#D9DED7] transition-colors cursor-pointer"
                  title={
                    isExpandedAmenities
                      ? "Collapse amenities"
                      : `View all ${amenities.length} amenities`
                  }
                >
                  {isExpandedAmenities ? "Show less" : `+${excessCount} more`}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons Toolbar - Pinned consistently at bottom */}
        <div className="mt-auto pt-3.5 border-t border-[#D9DED7] flex items-center justify-between gap-1.5 sm:gap-2">
          {/* View Dashboard / Analytics */}
          <button
            onClick={() => onViewDashboard(property)}
            className="flex-1 min-w-[85px] h-9 rounded-xl bg-[#F5F1E8] hover:bg-[#EFE2D4] text-[#28513D] border border-[#D9DED7] font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-2xs"
            title="View Property Analytics & Metrics"
          >
            <BarChart3 size={14} className="shrink-0 text-[#28513D]" />
            <span>Dashboard</span>
          </button>

          {/* View Details */}
          <button
            onClick={() => onViewDetails(property)}
            className="w-9 h-9 shrink-0 rounded-xl border border-[#D9DED7] hover:bg-[#F5F1E8] text-slate-600 hover:text-[#17251D] flex items-center justify-center transition cursor-pointer"
            title="View Full Details & Photos"
            aria-label="View Full Details"
          >
            <Eye size={15} />
          </button>

          {/* Edit */}
          <button
            onClick={() => onEdit(property)}
            className="w-9 h-9 shrink-0 rounded-xl border border-[#D9DED7] hover:bg-[#F5F1E8] text-slate-600 hover:text-[#17251D] flex items-center justify-center transition cursor-pointer"
            title="Edit Property & Photos"
            aria-label="Edit Property"
          >
            <Edit3 size={15} />
          </button>

          {/* Toggle Status (Active/Inactive) */}
          <button
            onClick={() => onToggleStatus(property)}
            disabled={isStatusChanging}
            className={`w-9 h-9 shrink-0 rounded-xl border flex items-center justify-center transition cursor-pointer ${
              isActive
                ? "border-[#C5DCCE] text-[#28513D] bg-[#EEF4F1] hover:bg-[#E2EDE8]"
                : "border-slate-300 text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            }`}
            title={isActive ? "Set to INACTIVE" : "Set to ACTIVE"}
            aria-label={isActive ? "Set to INACTIVE" : "Set to ACTIVE"}
          >
            <Power size={15} className={isStatusChanging ? "animate-spin" : ""} />
          </button>

          {/* Delete */}
          <button
            onClick={() => onDelete(property)}
            className="w-9 h-9 shrink-0 rounded-xl border border-rose-200/70 text-rose-500 hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center transition cursor-pointer"
            title="Delete Property"
            aria-label="Delete Property"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default PropertyCard;
