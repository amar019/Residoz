import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  Bed,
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
} from "lucide-react";
import type { PublicPgListing } from "../../types/publicPg.types";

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

  // Use STRICTLY only real photos from the backend. No hardcoded Unsplash fallbacks.
  const photos = pg.photos && Array.isArray(pg.photos) ? pg.photos.filter(Boolean) : [];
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
  const rent = pg.pricing?.startingRent;
  const depositAmount =
    (pg.pricing as any)?.deposit ??
    (pg.pricing as any)?.securityDeposit ??
    (pg as any)?.deposit ??
    (pg as any)?.securityDeposit;

  // Real available beds from backend
  const availableBeds = pg.occupancy?.availableBeds;
  const isAvailable = typeof availableBeds === "number" && availableBeds > 0;

  // Masked host name from backend
  const getMaskedName = (name?: string) => {
    if (!name) return "Host";
    const clean = name.trim();
    if (clean.length <= 2) return clean + "**";
    return clean.slice(0, 2) + "**";
  };

  const hostDisplayName = getMaskedName(pg.tenant?.name);
  const hostInitial = (pg.tenant?.name || "R").charAt(0).toUpperCase();


  // PG type label & icon
  const getPgTypeInfo = (type: string) => {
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

  // Verification status strictly from backend
  const isVerified = Boolean((pg as any).isVerified || (pg as any).verified);

  // Address string dynamically from backend data
  const locationString = [
    pg.address?.street,
    pg.address?.city,
    pg.address?.state,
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
      to={`/pg/${pg._id}`}
      className="group block bg-white rounded-2xl border border-[#E8E0D8] hover:border-[#285F49]/40 hover:shadow-[0_10px_25px_rgba(40,95,73,0.08)] transition-all duration-300 overflow-hidden flex flex-col h-full"
    >
      {/* 1. PROPERTY IMAGE (180-200px desktop height) */}
      <div className="relative h-48 w-full overflow-hidden bg-[#FAF5EE] select-none">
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
                    alt={`${pg.name} - Photo ${index + 1}`}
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
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-gray-800 shadow-md flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 hover:scale-105 active:scale-95"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next photo"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-gray-800 shadow-md flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 hover:scale-105 active:scale-95"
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
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#FAF5EE] text-gray-400 p-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-white/80 border border-[#E8E0D8] flex items-center justify-center text-[#285F49] mb-2 shadow-2xs">
              <Building2 className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-gray-600">Photos Coming Soon</span>
            <span className="text-[10px] text-gray-400 mt-0.5">Verified Property Listing</span>
          </div>
        )}

        {/* Top Badges Overlay */}
        <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 pointer-events-none">
          {/* Available Beds Badge from real backend data */}
          {typeof availableBeds === "number" && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-xs backdrop-blur-xs ${
                isAvailable
                  ? "bg-[#285F49] text-white"
                  : "bg-gray-800/85 text-gray-200"
              }`}
            >
              <Bed className="w-3 h-3 text-emerald-200" />
              <span>{isAvailable ? `${availableBeds} Bed${availableBeds === 1 ? "" : "s"} Available` : "Sold Out"}</span>
            </span>
          )}

          {/* Genuine Verified Badge (Only if verified by backend) */}
          {isVerified && (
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
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-gray-700 flex items-center justify-center backdrop-blur-xs shadow-xs transition-transform hover:scale-110 active:scale-95"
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
              <h3 className="text-base sm:text-[17px] font-bold text-gray-900 group-hover:text-[#285F49] transition-colors line-clamp-1 font-display">
                {pg.name}
              </h3>
              {/* Location with map pin */}
              <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-1 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-[#285F49] shrink-0" />
                <span className="truncate">{locationString}</span>
              </div>
            </div>

            {/* Gender / PG Type Pill */}
            {pg.pgType && (
              <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FAF5EE] text-gray-700 border border-[#E8E0D8]">
                {pgTypeInfo.icon}
                <span>{pgTypeInfo.label}</span>
              </span>
            )}
          </div>

          {/* Pricing Section: Monthly Rent prominent, Security Deposit secondary */}
          <div className="pt-2.5 pb-2 px-3 rounded-xl bg-[#FAF8F5] border border-[#EFE8DF] flex items-baseline justify-between">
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white text-gray-700 border border-[#E8E0D8]"
                >
                  <span className="text-[#285F49]">{amenity.icon}</span>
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
        <div className="pt-3 border-t border-[#F2ECE5] flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-full bg-[#E7EEE8] text-[#285F49] font-bold text-[11px] flex items-center justify-center shrink-0">
              {hostInitial}
            </div>
            <div className="truncate text-[11px]">
              <span className="font-semibold text-gray-700">{hostDisplayName}</span>
              <span className="mx-1 text-gray-300">•</span>
              <span className="text-gray-400">{getRelativePostedTime(pg.createdAt)}</span>
            </div>
          </div>

          {/* Clear View Details Interaction */}
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#285F49] group-hover:text-[#1F4B39] shrink-0 ml-2 group-hover:translate-x-0.5 transition-transform">
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
};

export default PgCard;
