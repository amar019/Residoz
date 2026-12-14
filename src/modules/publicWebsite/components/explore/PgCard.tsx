import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  CheckCircle2,
  ArrowRight,
  User,
  Users,
  Wifi,
  Car,
  Utensils,
  Wind,
  Zap,
  Tv,
  Sparkles,
  Building2,
  Building,
} from "lucide-react";
import type { PublicPgListing } from "../../types/publicPg.types";
import { RealTimeBedBadge } from "../common/RealTimeBedBadge";
import { WhatsAppIcon } from "../../../../components/common/WhatsAppIcon";
import { getWhatsAppInquiryUrl } from "../../utils/whatsappUtils";

interface PgCardProps {
  pg: PublicPgListing;
}

// Module-level relative date helper
const getRelativePostedTime = (dateStr?: string) => {
  if (!dateStr) return "Recently listed";
  const date = new Date(dateStr);
  const now = Date.now();
  const diffHours = Math.floor((now - date.getTime()) / (1000 * 60 * 60));
  if (isNaN(diffHours) || diffHours < 1) return "Listed just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "1 day ago";
  if (diffDays < 30) return `${diffDays} days ago`;
  return "Recently listed";
};

export const PgCard: React.FC<PgCardProps> = ({ pg }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const touchStartX = React.useRef<number | null>(null);

  // Property ID for linking
  const propertyId = pg._id || pg.id;

  // Property Name fallback
  const propertyName = pg.name || pg.pgName || "PG Accommodation";

  // Real photos from backend (no hardcoded Unsplash fallback)
  const rawPhotos =
    pg.photos && Array.isArray(pg.photos) && pg.photos.length > 0
      ? pg.photos
      : (pg as any).images && Array.isArray((pg as any).images)
      ? (pg as any).images
      : [];
  const photos: string[] = rawPhotos.filter(
    (p: any): p is string => typeof p === "string" && p.trim().length > 0
  );
  const hasPhotos = photos.length > 0;

  const nextSlide = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (photos.length > 1) {
      setCurrentSlide((prev) => (prev + 1) % photos.length);
    }
  };

  const prevSlide = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (photos.length > 1) {
      setCurrentSlide((prev) => (prev - 1 + photos.length) % photos.length);
    }
  };

  const handleDotClick = (e: React.MouseEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentSlide(index);
  };

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsFavorite(!isFavorite);
  };

  // Real pricing from backend
  const rent =
    pg.pricing?.startingRent ??
    (pg as any).startingRent ??
    (pg as any).rent;
  const maxRent = pg.pricing?.maxRent ?? (pg as any).maxRent;
  const depositAmount =
    pg.pricing?.deposit ??
    pg.pricing?.securityDeposit ??
    (pg as any).deposit ??
    (pg as any).securityDeposit;

  // Contact phone & WhatsApp link
  const phone =
    pg.contactMobile ||
    pg.contact?.contactMobile ||
    pg.contact?.phone ||
    pg.contact?.mobile ||
    pg.tenant?.contactMobile ||
    pg.mobile ||
    pg.mobileNumber ||
    (pg as any).phone;

  const whatsappUrl = React.useMemo(
    () =>
      getWhatsAppInquiryUrl({
        phone,
        propertyName,
        propertyCode: pg.tenant?.code,
        city: pg.address?.city || (pg as any).city,
        startingRent: typeof rent === "number" ? rent : undefined,
      }),
    [phone, propertyName, pg.tenant?.code, pg.address?.city, (pg as any).city, rent]
  );

  // Host name resolution
  const rawHostName =
    pg.tenant?.name ||
    pg.ownerName ||
    pg.contact?.ownerName ||
    (pg as any).ownerName;

  const getMaskedName = (name?: string) => {
    if (!name) return "Verified Host";
    const clean = name.trim();
    if (clean.length <= 2) return clean + "**";
    return clean.slice(0, 2) + "**";
  };

  const hostDisplayName = getMaskedName(rawHostName);
  const hostInitial = (rawHostName || "R").charAt(0).toUpperCase();

  // PG type label & icon
  const getPgTypeInfo = (type?: string) => {
    switch (type) {
      case "BOYS":
        return { label: "Boys PG", icon: <User className="w-3 h-3 text-blue-600" /> };
      case "GIRLS":
        return { label: "Girls PG", icon: <User className="w-3 h-3 text-pink-600" /> };
      case "CO_LIVING":
      default:
        return { label: "Co-Living", icon: <Users className="w-3 h-3 text-teal-600" /> };
    }
  };

  const pgTypeInfo = getPgTypeInfo(pg.pgType);

  // Source & Verification handling strictly following backend data
  const source = pg.source || ((pg as any).claimedTenant ? "VERIFIED_PARTNER" : "FREE_LISTING");
  const isVerified = Boolean((pg as any).isVerified || (pg as any).verified);
  const isPartner = source === "VERIFIED_PARTNER";
  const isCommunity = source === "FREE_LISTING";

  // Address string dynamically from backend data
  const locality =
    pg.address?.landmark ||
    (pg.address as any)?.location ||
    (pg as any)?.landmark ||
    (pg as any)?.locality;

  const locationString = [
    locality,
    pg.address?.city || (pg as any).city,
    pg.address?.state || (pg as any).state,
  ]
    .filter(Boolean)
    .join(", ") || pg.address?.city || "Location on request";

  // Amenity icon helper - ONLY for real backend amenities
  const getAmenityBadge = (amenity: string) => {
    const lower = amenity.toLowerCase();
    if (lower.includes("wifi")) return { label: "WiFi", icon: <Wifi className="w-3 h-3" /> };
    if (lower.includes("ac")) return { label: "AC", icon: <Wind className="w-3 h-3" /> };
    if (lower.includes("food") || lower.includes("mess")) return { label: "Food", icon: <Utensils className="w-3 h-3" /> };
    if (lower.includes("parking")) return { label: "Parking", icon: <Car className="w-3 h-3" /> };
    if (lower.includes("power") || lower.includes("backup")) return { label: "Power Backup", icon: <Zap className="w-3 h-3" /> };
    if (lower.includes("tv")) return { label: "TV", icon: <Tv className="w-3 h-3" /> };
    return { label: amenity, icon: <Sparkles className="w-3 h-3" /> };
  };

  const displayedAmenities = (pg.amenities || []).slice(0, 3).map(getAmenityBadge);
  const extraAmenitiesCount = Math.max(0, (pg.amenities?.length || 0) - 3);

  return (
    <Link
      to={`/pg/${propertyId}`}
      className="group block bg-white rounded-2xl border border-[#D9DED7] hover:border-[#28513D]/40 hover:shadow-[0_10px_25px_rgba(40,95,73,0.08)] transition-all duration-300 overflow-hidden flex flex-col h-full"
    >
      {/* 1. PROPERTY IMAGE (180-200px desktop height) */}
      <div
        className="relative h-48 sm:h-48 w-full overflow-hidden bg-[#F5F1E8] select-none touch-pan-y"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || photos.length <= 1) return;
          const diff = touchStartX.current - e.changedTouches[0].clientX;
          if (Math.abs(diff) > 40) {
            if (diff > 0) {
              setCurrentSlide((prev) => (prev + 1) % photos.length);
            } else {
              setCurrentSlide((prev) => (prev - 1 + photos.length) % photos.length);
            }
          }
          touchStartX.current = null;
        }}
      >
        {hasPhotos ? (
          <>
            {/* Sliding Images Container */}
            <div
              className="flex h-full w-full transition-transform duration-300 ease-out"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {photos.map((src, index) => (
                <div key={index} className="w-full h-full shrink-0 relative overflow-hidden">
                  <img
                    src={src}
                    alt={`${propertyName} - Photo ${index + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    loading={index === 0 ? "eager" : "lazy"}
                  />
                </div>
              ))}
            </div>

            {/* Navigation Arrows for multi-photo */}
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Previous photo"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-7 sm:h-7 rounded-full bg-white/90 hover:bg-white text-gray-800 shadow-md flex items-center justify-center transition-all opacity-85 sm:opacity-0 sm:group-hover:opacity-100 hover:scale-105 active:scale-95"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next photo"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-7 sm:h-7 rounded-full bg-white/90 hover:bg-white text-gray-800 shadow-md flex items-center justify-center transition-all opacity-85 sm:opacity-0 sm:group-hover:opacity-100 hover:scale-105 active:scale-95"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            {/* Carousel Dots */}
            {photos.length > 1 && (
              <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 pointer-events-auto">
                {photos.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={(e) => handleDotClick(e, i)}
                    aria-label={`Go to slide ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      currentSlide === i
                        ? "w-4 bg-white shadow-xs"
                        : "w-1.5 bg-white/60 hover:bg-white/90"
                    }`}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          /* Graceful Missing Image State (No hardcoded photos) */
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#F5F1E8] text-gray-400 p-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-white/80 border border-[#D9DED7] flex items-center justify-center text-[#28513D] mb-2 shadow-2xs">
              <Building2 className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-gray-600">Photos Coming Soon</span>
            <span className="text-[10px] text-gray-400 mt-0.5">
              {isPartner ? "Partner PG Listing" : "Direct Owner PG"}
            </span>
          </div>
        )}

        {/* Top Badges Overlay */}
        <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 pointer-events-none flex-wrap max-w-[85%]">
          {/* Real-Time Bed Availability Badge with live urgency indicator */}
          <RealTimeBedBadge pg={pg} size="sm" />

          {/* Genuine Verified Partner Badge (Only if verified and registered partner) */}
          {isPartner && isVerified && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/95 text-emerald-800 shadow-xs backdrop-blur-xs border border-emerald-200">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>Verified Partner</span>
            </span>
          )}

          {/* Transparent Source Indicator: Free Community Listing (No fake verified badge) */}
          {isCommunity && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/95 text-gray-700 shadow-xs backdrop-blur-xs border border-gray-200">
              <Building className="w-3 h-3 text-[#28513D]" />
              <span>Community Listing</span>
            </span>
          )}

          {/* Fallback Verified Badge for other verified properties */}
          {!isPartner && !isCommunity && isVerified && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/95 text-emerald-800 shadow-xs backdrop-blur-xs border border-emerald-200">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>Verified</span>
            </span>
          )}
        </div>

        {/* Favorite Heart Button */}
        <button
          type="button"
          onClick={handleFavoriteClick}
          aria-label={isFavorite ? "Remove from favorites" : "Save to favorites"}
          className="absolute top-3 right-3 z-10 w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-white/85 hover:bg-white text-gray-700 flex items-center justify-center backdrop-blur-xs shadow-xs transition-transform hover:scale-110 active:scale-95"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isFavorite
                ? "fill-rose-500 text-rose-500"
                : "text-gray-600 hover:text-rose-500"
            }`}
          />
        </button>
      </div>

      {/* 2. PROPERTY INFORMATION BODY */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3.5">
        <div className="space-y-2.5">
          {/* Header Row: Property Name & Gender Badge */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="text-base sm:text-[17px] font-bold text-gray-900 group-hover:text-[#28513D] transition-colors line-clamp-1 font-display">
                {propertyName}
              </h3>
              {/* Location with map pin */}
              <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-1 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-[#28513D] shrink-0" />
                <span className="truncate">{locationString}</span>
              </div>
            </div>

            {/* Gender / PG Type Pill */}
            {pg.pgType && (
              <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F5F1E8] text-gray-700 border border-[#D9DED7]">
                {pgTypeInfo.icon}
                <span>{pgTypeInfo.label}</span>
              </span>
            )}
          </div>

          {/* Pricing Section: Monthly Rent prominent, Maximum Rent when available, Security Deposit secondary */}
          <div className="pt-2.5 pb-2 px-3 rounded-xl bg-[#F5F1E8] border border-[#EFE8DF] flex items-baseline justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-600 block leading-tight">
                Monthly Rent
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                {typeof rent === "number" ? (
                  <>
                    <span className="text-xl sm:text-2xl font-black text-gray-900 font-display tracking-tight">
                      ₹{rent.toLocaleString("en-IN")}
                    </span>
                    {typeof maxRent === "number" && maxRent > rent && (
                      <span className="text-xs font-bold text-gray-500">
                        - ₹{maxRent.toLocaleString("en-IN")}
                      </span>
                    )}
                    <span className="text-xs font-semibold text-gray-600">/ mo</span>
                  </>
                ) : (
                  <span className="text-sm font-bold text-gray-800">Contact for Pricing</span>
                )}
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-600 block leading-tight">
                Deposit
              </span>
              <span className="text-xs font-bold text-gray-800 mt-0.5 inline-block">
                {typeof depositAmount === "number" && depositAmount > 0
                  ? `₹${depositAmount.toLocaleString("en-IN")}`
                  : "As per host"}
              </span>
            </div>
          </div>

          {/* Key Amenities from backend only */}
          {displayedAmenities.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              {displayedAmenities.map((amenity, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white text-gray-700 border border-[#D9DED7]"
                >
                  <span className="text-[#28513D]">{amenity.icon}</span>
                  <span>{amenity.label}</span>
                </span>
              ))}

              {extraAmenitiesCount > 0 && (
                <span className="inline-flex items-center px-2 py-1 rounded-lg bg-gray-50 text-gray-500 text-[11px] font-medium border border-gray-200">
                  +{extraAmenitiesCount} more
                </span>
              )}
            </div>
          )}
        </div>

        {/* 3. CARD FOOTER: Host Details & View Details CTA */}
        <div className="pt-3 border-t border-[#F0F2EE] flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-full bg-[#E7EEE8] text-[#28513D] font-bold text-[11px] flex items-center justify-center shrink-0">
              {hostInitial}
            </div>
            <div className="truncate text-[11px]">
              <span className="font-semibold text-gray-700">{hostDisplayName}</span>
              <span className="mx-1 text-gray-300">•</span>
              <span className="text-gray-400">{getRelativePostedTime(pg.createdAt)}</span>
            </div>
          </div>

          {/* Actions: Direct WhatsApp Chat + View Details */}
          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            {whatsappUrl && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
                }}
                title="Chat with host on WhatsApp"
                className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] sm:min-h-0 sm:px-2.5 sm:py-1 rounded-lg bg-[#25D366] hover:bg-[#20ba59] text-white text-[11px] font-bold transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer"
              >
                <WhatsAppIcon className="w-3.5 h-3.5" />
                <span>Chat</span>
              </button>
            )}

            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#28513D] group-hover:text-[#19382A] group-hover:translate-x-0.5 transition-transform">
              <span>Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default PgCard;
