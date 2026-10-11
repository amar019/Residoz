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
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import { sanitizeStringList, formatPropertyAddress } from "../propertyUtils";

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

  const isActive = property.status === "ACTIVE";
  const coverPhoto = property.photos && property.photos.length > 0 ? property.photos[0] : null;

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
    <div className="group bg-white rounded-3xl border border-slate-200/80 shadow-2xs hover:shadow-xl hover:shadow-orange-500/5 hover:border-orange-200/90 transition-all duration-300 flex flex-col h-full overflow-hidden">
      {/* Property Cover Image & Overlays */}
      <div className="relative h-48 w-full bg-slate-100 overflow-hidden shrink-0">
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
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-orange-50/50 text-slate-400">
            <Building2 size={36} className="text-orange-300 mb-1" />
            <span className="text-xs font-medium text-slate-400">No photos uploaded</span>
          </div>
        )}

        {/* Top Badges (Status & PG Type) */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border backdrop-blur-md shadow-2xs flex items-center gap-1.5 ${
              pgTypeColorMap[property.pgType] || "bg-slate-100 text-slate-700 border-slate-200"
            }`}
          >
            {pgTypeLabelMap[property.pgType] || property.pgType}
          </span>

          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border backdrop-blur-md shadow-2xs flex items-center gap-1.5 ${
              isActive
                ? "bg-emerald-500/90 text-white border-emerald-400"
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
          {/* Property Name */}
          <div className="flex items-start justify-between gap-2 min-w-0">
            <h3
              onClick={() => onViewDetails(property)}
              className="font-bold text-base text-slate-900 line-clamp-1 group-hover:text-orange-600 transition-colors cursor-pointer truncate leading-tight"
              title={property.name}
            >
              {property.name}
            </h3>
          </div>

          {/* Physical Address */}
          <div className="flex items-start gap-1.5 text-xs text-slate-500 min-w-0">
            <MapPin size={14} className="text-orange-500 shrink-0 mt-0.5" />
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
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 hover:text-orange-600 transition-colors bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200/80 shrink-0"
                  title={`Call ${property.contact.phone}`}
                >
                  <Phone size={12} className="text-slate-400 shrink-0" />
                  <span>{property.contact.phone}</span>
                </a>
              )}
              {property.contact?.email && (
                <a
                  href={`mailto:${property.contact.email}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 hover:text-orange-600 transition-colors bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200/80 max-w-[200px] truncate"
                  title={property.contact.email}
                >
                  <Mail size={12} className="text-slate-400 shrink-0" />
                  <span className="truncate">{property.contact.email}</span>
                </a>
              )}
            </div>
          )}

          {/* Amenities individual chips & expansion control */}
          {amenities.length > 0 && (
            <div className="pt-1 flex flex-wrap items-center gap-1.5">
              {displayedAmenities.map((amenity, idx) => (
                <span
                  key={`${amenity}-${idx}`}
                  className="px-2 py-0.5 text-[10px] font-semibold bg-orange-50 text-orange-700 border border-orange-100 rounded-md truncate max-w-[140px]"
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
                  className="px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 hover:text-orange-700 bg-slate-50 hover:bg-orange-50 rounded-md border border-slate-200 hover:border-orange-200 transition-colors cursor-pointer"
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
        <div className="mt-auto pt-3.5 border-t border-slate-100 flex items-center justify-between gap-1.5 sm:gap-2">
          {/* View Dashboard / Analytics */}
          <button
            onClick={() => onViewDashboard(property)}
            className="flex-1 min-w-[85px] h-9 rounded-xl bg-orange-50 hover:bg-orange-100/80 text-orange-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-2xs"
            title="View Property Analytics & Metrics"
          >
            <BarChart3 size={14} className="shrink-0" />
            <span>Dashboard</span>
          </button>

          {/* View Details */}
          <button
            onClick={() => onViewDetails(property)}
            className="w-9 h-9 shrink-0 rounded-xl border border-slate-200/80 hover:bg-slate-100/70 text-slate-600 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
            title="View Full Details & Photos"
            aria-label="View Full Details"
          >
            <Eye size={15} />
          </button>

          {/* Edit */}
          <button
            onClick={() => onEdit(property)}
            className="w-9 h-9 shrink-0 rounded-xl border border-slate-200/80 hover:bg-slate-100/70 text-slate-600 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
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
                ? "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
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
