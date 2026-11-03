import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  User,
  Wifi,
  Car,
  Utensils,
  Wind,
  Bed,
} from "lucide-react";
import type { PublicPgListing } from "../../types/publicPg.types";

interface PgCardProps {
  pg: PublicPgListing;
}

const DEFAULT_SLIDES = [
  "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80",
];

export const PgCard: React.FC<PgCardProps> = ({ pg }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);

  // Compile image list: prioritize real property photos, supplemented with high-res fallbacks
  const photos =
    pg.photos && pg.photos.length > 1
      ? pg.photos
      : pg.photos && pg.photos.length === 1
        ? [pg.photos[0], ...DEFAULT_SLIDES.slice(1, 4)]
        : DEFAULT_SLIDES;

  const nextSlide = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentSlide((prev) => (prev + 1) % photos.length);
  };

  const prevSlide = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentSlide((prev) => (prev - 1 + photos.length) % photos.length);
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

  // Rent and Deposit calculation
  const rent = pg.pricing?.startingRent || 10000;
  // Standard deposit: approx 1.5x - 2x rent rounded to nearest 500
  const deposit = Math.round((rent * 1.5) / 500) * 500;

  // Available spots
  const availableSpots = pg.occupancy?.availableBeds ?? 1;

  // Masked host name like "Pu**", "Al**"
  const getMaskedName = (name?: string) => {
    if (!name) return "Ho**";
    const clean = name.trim();
    if (clean.length <= 2) return clean + "**";
    return clean.slice(0, 2) + "**";
  };

  const hostDisplayName = getMaskedName(pg.tenant?.name);
  const hostInitial = (pg.tenant?.name || "R").charAt(0).toUpperCase();

  // Posted time relative helper
  const getRelativePostedTime = (dateStr?: string) => {
    if (!dateStr) return "Posted recently";
    const date = new Date(dateStr);
    const now = new Date();
    const diffHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    if (isNaN(diffHours) || diffHours < 1) return "Posted 1 hour ago";
    if (diffHours < 24) return `Posted ${diffHours} hours ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return "Posted 1 day ago";
    return `Bumped ${diffDays} days ago`;
  };

  // Gender label
  const getGenderLabel = (type: string) => {
    switch (type) {
      case "BOYS":
        return "Male";
      case "GIRLS":
        return "Female";
      case "CO_LIVING":
      default:
        return "Co-living";
    }
  };

  // Filter amenities for chips
  const hasWifi = pg.amenities?.some((a) => a.toLowerCase().includes("wifi"));
  const hasParking = pg.amenities?.some((a) =>
    a.toLowerCase().includes("parking"),
  );
  const hasFood = pg.amenities?.some(
    (a) =>
      a.toLowerCase().includes("food") || a.toLowerCase().includes("mess"),
  );
  const hasAc = pg.amenities?.some((a) => a.toLowerCase().includes("ac"));

  // Collect display chips
  interface ChipItem {
    label: string;
    icon: React.ReactNode;
    isGreen?: boolean;
  }

  const chips: ChipItem[] = [];

  // Available beds highlighted in green theme
  chips.push({
    label: `${availableSpots} Bed${availableSpots === 1 ? "" : "s"} Available`,
    icon: <Bed className="w-3.5 h-3.5 text-[#285F49]" />,
    isGreen: true,
  });

  chips.push({
    label: getGenderLabel(pg.pgType),
    icon: <User className="w-3.5 h-3.5 text-gray-500" />,
  });

  if (hasWifi) {
    chips.push({
      label: "Wifi",
      icon: <Wifi className="w-3.5 h-3.5 text-gray-500" />,
    });
  }

  if (hasParking) {
    chips.push({
      label: "Parking",
      icon: <Car className="w-3.5 h-3.5 text-gray-500" />,
    });
  } else if (hasAc) {
    chips.push({
      label: "AC",
      icon: <Wind className="w-3.5 h-3.5 text-gray-500" />,
    });
  } else if (hasFood) {
    chips.push({
      label: "Food",
      icon: <Utensils className="w-3.5 h-3.5 text-gray-500" />,
    });
  }

  const maxVisibleChips = 4;
  const visibleChips = chips.slice(0, maxVisibleChips);
  const overflowCount = Math.max(
    0,
    (pg.amenities?.length || 0) + chips.length - maxVisibleChips,
  );

  return (
    <Link
      to={`/pg/${pg._id}`}
      className="group block bg-white rounded-2xl border border-gray-200/90 hover:border-gray-300 hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col h-full"
    >
      {/* 1. TOP IMAGE SLIDER */}
      <div className="relative h-56 w-full overflow-hidden bg-gray-100 select-none">
        {/* Sliding Image Container */}
        <div
          className="flex h-full w-full transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${currentSlide * 100}%)` }}
        >
          {photos.map((src, index) => (
            <div key={index} className="w-full h-full shrink-0 relative">
              <img
                src={src}
                alt={`${pg.name} - Photo ${index + 1}`}
                className="w-full h-full object-cover"
                loading={index === 0 ? "eager" : "lazy"}
              />
            </div>
          ))}
        </div>

        {/* Floating Available Beds Badge (Green Theme) */}
        <div className="absolute top-3 left-3 z-10 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#285F49] text-white shadow-md">
            <Bed className="w-3.5 h-3.5 text-emerald-200" />
            <span>
              {availableSpots > 0 ? `${availableSpots} Beds Available` : "Sold Out"}
            </span>
          </span>
        </div>

        {/* Favorite Heart Button (Top Right) */}
        <button
          type="button"
          onClick={handleFavoriteClick}
          aria-label="Add to favorites"
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/25 hover:bg-black/45 text-white flex items-center justify-center backdrop-blur-xs transition-colors shadow-xs"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${isFavorite
                ? "fill-rose-500 text-rose-500"
                : "text-white hover:text-rose-200"
              }`}
          />
        </button>

        {/* Left Arrow Button */}
        {photos.length > 1 && (
          <button
            type="button"
            onClick={prevSlide}
            aria-label="Previous photo"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-gray-800 shadow-md flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 hover:scale-105 active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        {/* Right Arrow Button */}
        {photos.length > 1 && (
          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next photo"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-gray-800 shadow-md flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 hover:scale-105 active:scale-95"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}

        {/* Bottom Pagination Dots */}
        {photos.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5">
            {photos.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => handleDotClick(e, i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-1.5 rounded-full transition-all duration-200 ${currentSlide === i
                    ? "w-4 bg-white shadow-xs"
                    : "w-1.5 bg-white/60 hover:bg-white/90"
                  }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* 2. CARD CONTENT BODY */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-3">
          {/* Card Title */}
          <h3 className="text-base sm:text-[17px] font-bold text-gray-900 group-hover:text-[#285F49] transition-colors line-clamp-1">
            {pg.name}
            {pg.address?.city ? ` in ${pg.address.city}` : ""}
          </h3>

          {/* Rent & Deposit 2-Column Stats */}
          <div className="flex items-center gap-6">
            <div>
              <span className="text-[11px] font-medium text-gray-400 block leading-tight">
                Rent
              </span>
              <span className="text-base font-bold text-gray-900 tracking-tight font-display">
                ₹{rent.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="h-7 w-px bg-gray-200" />

            <div>
              <span className="text-[11px] font-medium text-gray-400 block leading-tight">
                Deposit
              </span>
              <span className="text-base font-bold text-gray-900 tracking-tight font-display">
                ₹{deposit.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          {/* Feature Pill Tags */}
          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            {visibleChips.map((chip, idx) => (
              <div
                key={idx}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs ${chip.isGreen
                    ? "bg-[#E7EEE8] text-[#285F49] border border-[#285F49]/25 font-bold shadow-2xs"
                    : "bg-[#FAF5EE] text-gray-700 font-medium"
                  }`}
              >
                {chip.icon}
                <span>{chip.label}</span>
              </div>
            ))}

            {overflowCount > 0 && (
              <span className="inline-flex items-center px-2 py-1 rounded-full bg-[#FAF5EE] text-gray-600 text-xs font-medium">
                +{overflowCount}
              </span>
            )}
          </div>
        </div>

        {/* 3. CARD FOOTER */}
        <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-[#E7EEE8] text-[#285F49] font-bold text-[11px] flex items-center justify-center shrink-0">
              {hostInitial}
            </div>
            <span className="font-semibold text-gray-800 text-xs truncate max-w-[120px]">
              {hostDisplayName}
            </span>
          </div>

          <span className="text-gray-400 text-[11px]">
            {getRelativePostedTime(pg.createdAt)}
          </span>
        </div>
      </div>
    </Link>
  );
};

export default PgCard;
