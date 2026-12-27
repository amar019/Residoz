import React, { useEffect, useRef, useState } from "react";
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
  MoreVertical,
  Layers,
  ArrowRight,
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
  isActiveWorkspace?: boolean;
  onOpenStructure: (property: Property) => void;
  onViewDetails: (property: Property) => void;
  onViewDashboard: (property: Property) => void;
  onEdit: (property: Property) => void;
  onToggleStatus: (property: Property) => void;
  onDelete: (property: Property) => void;
  isStatusChanging?: boolean;
}

const PG_TYPE_STYLE_MAP: Record<string, string> = {
  BOYS: "bg-sky-50 text-sky-700 border-sky-200",
  GIRLS: "bg-rose-50 text-rose-700 border-rose-200",
  CO_ED: "bg-[#F4F0FA] text-[#5B4578] border-[#DFD6EC]",
};

const PG_TYPE_LABEL_MAP: Record<string, string> = {
  BOYS: "Boys",
  GIRLS: "Girls",
  CO_ED: "Co-Ed",
};

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  isActiveWorkspace = false,
  onOpenStructure,
  onViewDetails,
  onViewDashboard,
  onEdit,
  onToggleStatus,
  onDelete,
  isStatusChanging = false,
}) => {
  const [isExpandedAmenities, setIsExpandedAmenities] = useState(false);
  const [hasCopiedCode, setHasCopiedCode] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [coverImageFailed, setCoverImageFailed] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMenuOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  const isActive = property.status === "ACTIVE";
  const rawCoverPhoto =
    property.photos && property.photos.length > 0 ? property.photos[0] : null;
  const coverPhoto = coverImageFailed ? null : rawCoverPhoto;
  const propertyCode = getPropertyCode(property);

  const handleCopyCode = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!propertyCode) return;
    navigator.clipboard.writeText(propertyCode);
    setHasCopiedCode(true);
    showToastSuccess(`Property code "${propertyCode}" copied!`);
    setTimeout(() => setHasCopiedCode(false), 2000);
  };

  const amenities = sanitizeStringList(property.amenities);
  const initialLimit = 3;
  const hasExcessAmenities = amenities.length > initialLimit;
  const displayedAmenities = isExpandedAmenities
    ? amenities
    : amenities.slice(0, initialLimit);
  const excessCount = amenities.length - initialLimit;

  const formattedAddress = formatPropertyAddress(property.address);

  const buildingsCount = property.totalBuildings ?? property.buildingsCount ?? 0;
  const floorsCount = property.totalFloors ?? property.floorsCount ?? 0;
  const roomsCount = property.totalRooms ?? property.roomsCount ?? 0;
  const totalBedsCount = property.totalBeds ?? property.bedsCount ?? 0;
  const occupiedBedsCount = property.occupiedBeds ?? 0;
  const availableBedsCount =
    property.availableBeds ?? Math.max(0, totalBedsCount - occupiedBedsCount);
  const occupancyPct =
    totalBedsCount > 0
      ? Math.min(100, Math.round((occupiedBedsCount / totalBedsCount) * 100))
      : 0;

  const pgTypeBadgeClass =
    PG_TYPE_STYLE_MAP[property.pgType] ||
    "bg-[#F8FAF8] text-[#4C5C53] border-[#DCE5DF]";
  const pgTypeLabel = PG_TYPE_LABEL_MAP[property.pgType] || property.pgType;

  return (
    <article
      className={`rounded-2xl border transition-all duration-150 flex flex-col h-full relative ${
        isActiveWorkspace
          ? "bg-[#F4FAF9] border-2 border-dotted border-[#0F766E] ring-2 ring-[#0F766E]/15 shadow-[0_6px_18px_rgba(15,118,110,0.12)]"
          : "bg-white border-[#DCE5DF] hover:border-[#28513D]/40 shadow-[0_1px_2px_rgba(23,37,29,0.03)]"
      }`}
    >
      {/* Cover Header: Compact photo banner when photos exist, slim strip otherwise */}
      {coverPhoto ? (
        <div
          className={`relative h-36 w-full bg-[#F5F1E8] overflow-hidden shrink-0 border-b ${
            isActiveWorkspace
              ? "rounded-t-[14px] border-[#BBDCD6]"
              : "rounded-t-2xl border-[#E7EDE9]"
          }`}
        >
          <img
            src={coverPhoto}
            alt={property.name}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={() => setCoverImageFailed(true)}
          />

          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
            <span
              className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border bg-white/95 shadow-2xs ${pgTypeBadgeClass}`}
            >
              {pgTypeLabel}
            </span>

            <div className="flex items-center gap-1.5">
              {isActiveWorkspace && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-[#0F766E] text-white border border-[#0B5B55] shadow-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#99E0D6]" />
                  Active PG
                </span>
              )}
              {!isActive && (
                <span className="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs">
                  INACTIVE
                </span>
              )}
            </div>
          </div>

          {property.photos && property.photos.length > 0 && (
            <div className="absolute bottom-2 right-2 bg-[#17251D]/75 text-white text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1">
              <ImageIcon size={11} />
              <span className="tabular-nums">{property.photos.length}</span>
            </div>
          )}
        </div>
      ) : (
        <div
          className={`h-13 px-4 border-b flex items-center justify-between gap-2 shrink-0 ${
            isActiveWorkspace
              ? "rounded-t-[14px] bg-[#EAF5F3] border-[#BBDCD6]"
              : "rounded-t-2xl bg-[#F4F7F5] border-[#E7EDE9]"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                isActiveWorkspace
                  ? "bg-[#0F766E] text-white"
                  : "bg-white text-[#28513D] border border-[#DCE5DF]"
              }`}
            >
              <Building2 size={14} />
            </div>
            <span
              className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border ${pgTypeBadgeClass}`}
            >
              {pgTypeLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isActiveWorkspace && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-[#0F766E] text-white border border-[#0B5B55] shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-[#99E0D6]" />
                Active PG
              </span>
            )}
            {!isActive && (
              <span className="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                INACTIVE
              </span>
            )}
          </div>
        </div>
      )}

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col gap-3">
        {/* Title Row + Three-Dot Menu */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3
              onClick={() => onViewDetails(property)}
              className="font-bold text-[15px] text-[#17251D] hover:text-[#28513D] transition-colors cursor-pointer truncate leading-snug"
              title={property.name}
            >
              {property.name}
            </h3>

            {propertyCode && (
              <div className="flex items-center gap-1.5 mt-1">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#F2F6F3] hover:bg-[#E5EFE9] border border-[#DCE5DF] text-[#28513D] font-mono font-bold text-[10.5px] transition cursor-pointer"
                  title="Copy property code"
                >
                  <span>{propertyCode}</span>
                  {hasCopiedCode ? (
                    <Check size={10} className="text-[#164E35]" />
                  ) : (
                    <Copy size={10} className="text-[#6B7A71]" />
                  )}
                </button>
                <a
                  href={buildWhatsAppShareUrl(property.name, propertyCode)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="p-1 rounded-md text-[#6B7A71] hover:text-[#164E35] hover:bg-[#EEF5F0] transition"
                  title="Share property code on WhatsApp"
                  aria-label="Share property code on WhatsApp"
                >
                  <Share2 size={12} />
                </a>
              </div>
            )}
          </div>

          <div ref={menuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
              aria-label={`More actions for ${property.name}`}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
                isMenuOpen
                  ? "bg-[#EEF5F0] text-[#164E35]"
                  : "text-[#6B7A71] hover:text-[#17251D] hover:bg-[#F2F6F3]"
              }`}
            >
              <MoreVertical size={16} />
            </button>

            {isMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-8 z-30 w-44 rounded-xl bg-white border border-[#DCE5DF] shadow-lg shadow-[#17251D]/10 py-1 text-xs"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onViewDashboard(property);
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-[#17251D] hover:bg-[#F4F7F5] transition cursor-pointer font-medium"
                >
                  <BarChart3 size={14} className="text-[#28513D]" />
                  <span>Dashboard</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onViewDetails(property);
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-[#17251D] hover:bg-[#F4F7F5] transition cursor-pointer font-medium"
                >
                  <Eye size={14} className="text-[#5C6B62]" />
                  <span>View Details</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onEdit(property);
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-[#17251D] hover:bg-[#F4F7F5] transition cursor-pointer font-medium"
                >
                  <Edit3 size={14} className="text-[#5C6B62]" />
                  <span>Edit Property</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  disabled={isStatusChanging}
                  onClick={() => {
                    setIsMenuOpen(false);
                    onToggleStatus(property);
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-[#17251D] hover:bg-[#F4F7F5] disabled:opacity-50 transition cursor-pointer font-medium"
                >
                  <Power
                    size={14}
                    className={`${isActive ? "text-amber-600" : "text-[#164E35]"} ${
                      isStatusChanging ? "animate-spin" : ""
                    }`}
                  />
                  <span>{isActive ? "Deactivate" : "Activate"}</span>
                </button>

                <div className="my-1 border-t border-[#EDF1EE]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onDelete(property);
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-rose-600 hover:bg-rose-50 transition cursor-pointer font-medium"
                >
                  <Trash2 size={14} />
                  <span>Delete Property</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Address & Contact */}
        <div className="space-y-1.5 text-xs text-[#5C6B62]">
          <div className="flex items-start gap-1.5 min-w-0">
            <MapPin size={13} className="text-[#28513D] shrink-0 mt-0.5" />
            <span
              className="line-clamp-2 leading-relaxed break-words"
              title={formattedAddress || "Address not provided"}
            >
              {formattedAddress || "Address not provided"}
            </span>
          </div>

          {(property.contact?.phone || property.contact?.email) && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px]">
              {property.contact?.phone && (
                <a
                  href={`tel:${property.contact.phone}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 hover:text-[#164E35] transition-colors shrink-0"
                  title={`Call ${property.contact.phone}`}
                >
                  <Phone size={11.5} className="text-[#6B7A71]" />
                  <span>{formatPhoneDisplay(property.contact.phone)}</span>
                </a>
              )}
              {property.contact?.email && (
                <a
                  href={`mailto:${property.contact.email}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 hover:text-[#164E35] transition-colors max-w-[190px] truncate"
                  title={property.contact.email}
                >
                  <Mail size={11.5} className="text-[#6B7A71] shrink-0" />
                  <span className="truncate">{property.contact.email}</span>
                </a>
              )}
            </div>
          )}
        </div>

        {/* Capacity & Live Occupancy Bar */}
        <div className="rounded-xl bg-[#F8FAF8] border border-[#E5ECE7] p-2.5 space-y-2">
          <div className="grid grid-cols-4 text-center divide-x divide-[#E3EAE5]">
            <div>
              <span className="text-[10px] font-medium text-[#6B7A71] block">
                Bldgs
              </span>
              <span className="text-xs font-bold text-[#17251D] tabular-nums">
                {buildingsCount}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-medium text-[#6B7A71] block">
                Floors
              </span>
              <span className="text-xs font-bold text-[#17251D] tabular-nums">
                {floorsCount}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-medium text-[#6B7A71] block">
                Rooms
              </span>
              <span className="text-xs font-bold text-[#17251D] tabular-nums">
                {roomsCount}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-medium text-[#28513D] block">
                Beds
              </span>
              <span className="text-xs font-bold text-[#28513D] tabular-nums">
                {totalBedsCount}
              </span>
            </div>
          </div>

          <div className="space-y-1 pt-1.5 border-t border-[#E5ECE7]">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="text-[#5C6B62] font-medium tabular-nums">
                {occupiedBedsCount}/{totalBedsCount} occupied
                {totalBedsCount > 0 && (
                  <span className="text-[#7C8A81]">
                    {" "}
                    · {availableBedsCount} free
                  </span>
                )}
              </span>
              <span className="font-bold text-[#28513D] tabular-nums">
                {occupancyPct}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E3EAE5] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#28513D] transition-all duration-300"
                style={{ width: `${occupancyPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Compact Amenities */}
        {amenities.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {displayedAmenities.map((amenity, idx) => (
              <span
                key={`${amenity}-${idx}`}
                className="px-2 py-0.5 text-[10px] font-medium bg-[#F4F7F5] text-[#4C5C53] border border-[#E3EAE5] rounded-md truncate max-w-[130px]"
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
                  setIsExpandedAmenities((prev) => !prev);
                }}
                className="px-1.5 py-0.5 text-[10px] font-semibold text-[#28513D] hover:bg-[#EEF5F0] rounded-md border border-[#DCE5DF] transition-colors cursor-pointer"
                title={
                  isExpandedAmenities
                    ? "Collapse amenities"
                    : `View all ${amenities.length} amenities`
                }
              >
                {isExpandedAmenities ? "Less" : `+${excessCount}`}
              </button>
            )}
          </div>
        )}

        {/* Primary Action Footer */}
        <div className="mt-auto pt-3 border-t border-[#EDF1EE]">
          <button
            type="button"
            onClick={() => onOpenStructure(property)}
            className="w-full h-9 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs shadow-[#164E35]/15"
          >
            <Layers size={14} className="shrink-0" />
            <span>Setup &amp; Structure</span>
            <ArrowRight size={13} className="shrink-0 opacity-85" />
          </button>
        </div>
      </div>
    </article>
  );
};

export default PropertyCard;
