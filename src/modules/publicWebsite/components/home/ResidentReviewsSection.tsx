import React, { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  Star,
  MapPin,
  ChevronLeft,
  ChevronRight,
  BadgeCheck,
  Quote,
} from "lucide-react";

export interface ResidentReviewItem {
  id: string;
  residentName: string;
  city: string;
  rating: number;
  comment: string;
  avatarUrl?: string;
  /** Render Verified Resident badge only when confirmed by backend stay/review data */
  isVerifiedResident: boolean;
  /** Marks fallback sample content used until live review API data is available */
  isSample?: boolean;
}

interface ResidentReviewsSectionProps {
  reviews?: ResidentReviewItem[];
  isLoading?: boolean;
}

// Development sample/demo dataset used only when no live review API data is provided.
// Verification is intentionally false so fictional entries are never marked as verified residents.
const DEMO_RESIDENT_REVIEWS: ResidentReviewItem[] = [
  {
    id: "sample-review-1",
    residentName: "Aarav Kulkarni",
    city: "Pune",
    rating: 5.0,
    comment:
      "Searching by locality and comparing room sharing options made shortlisting PGs quick and transparent from day one.",
    isVerifiedResident: false,
    isSample: true,
  },
  {
    id: "sample-review-2",
    residentName: "Sneha Deshmukh",
    city: "Bangalore",
    rating: 5.0,
    comment:
      "Clear rent breakdowns, amenity checklists, and direct property enquiries saved me multiple unnecessary site visits.",
    isVerifiedResident: false,
    isSample: true,
  },
  {
    id: "sample-review-3",
    residentName: "Rohan Mehta",
    city: "Mumbai",
    rating: 5.0,
    comment:
      "Clean layout, easy filtering by city, and straightforward details on single and double occupancy rooms before visiting.",
    isVerifiedResident: false,
    isSample: true,
  },
  {
    id: "sample-review-4",
    residentName: "Neha Verma",
    city: "Hyderabad",
    rating: 5.0,
    comment:
      "Loved being able to review deposit terms, meal inclusions, and room photos clearly in one place before deciding.",
    isVerifiedResident: false,
    isSample: true,
  },
  {
    id: "sample-review-5",
    residentName: "Vikram Nair",
    city: "Delhi NCR",
    rating: 5.0,
    comment:
      "Relocating to a new city felt much easier with structured PG listings and responsive enquiry follow-ups.",
    isVerifiedResident: false,
    isSample: true,
  },
];

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "R";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getVisibleCardCount = (): number => {
  if (typeof window === "undefined") return 3;
  if (window.innerWidth >= 1024) return 3;
  if (window.innerWidth >= 768) return 2;
  return 1;
};

export const ResidentReviewsSection: React.FC<ResidentReviewsSectionProps> = ({
  reviews,
  isLoading = false,
}) => {
  const hasLiveReviews = Array.isArray(reviews) && reviews.length > 0;
  const activeReviews = hasLiveReviews ? reviews : DEMO_RESIDENT_REVIEWS;

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [visibleCount, setVisibleCount] = useState<number>(getVisibleCardCount);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const handleResize = () => {
      setVisibleCount(getVisibleCardCount());
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const totalReviews = activeReviews.length;
  const normalizedIndex =
    totalReviews > 0 ? ((activeIndex % totalReviews) + totalReviews) % totalReviews : 0;

  const handlePrev = () => {
    if (totalReviews <= 1) return;
    setActiveIndex((prev) => (prev - 1 + totalReviews) % totalReviews);
  };

  const handleNext = () => {
    if (totalReviews <= 1) return;
    setActiveIndex((prev) => (prev + 1) % totalReviews);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    const touch = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) return;

    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;

    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  };

  // On desktop (3 cards), keep activeIndex centered cleanly; on tablet/mobile start at activeIndex
  const cardsToShowCount = Math.min(visibleCount, totalReviews);
  const visibleReviews = Array.from({ length: cardsToShowCount }, (_, offset) => {
    const itemIndex =
      cardsToShowCount === 3
        ? (normalizedIndex + offset - 1 + totalReviews) % totalReviews
        : (normalizedIndex + offset) % totalReviews;

    return {
      review: activeReviews[itemIndex],
      isCenterHighlighted: cardsToShowCount === 3 && offset === 1,
    };
  });

  return (
    <section
      aria-label="PG Resident Reviews"
      className="relative w-full bg-[#F8FFFB] overflow-x-clip py-14 sm:py-16 lg:py-20"
    >
      {/* Subtle Mint Radial Wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_50%_at_12%_18%,rgba(221,245,234,0.65),transparent_70%),radial-gradient(ellipse_55%_55%_at_88%_82%,rgba(221,245,234,0.6),transparent_70%)]"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-xl mx-auto mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-3 mb-3">
            <span
              aria-hidden="true"
              className="hidden sm:block h-px w-8 bg-gradient-to-r from-transparent to-[#087A50]/30"
            />
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DDF5EA] border border-[#087A50]/15 text-[11px] font-bold text-[#124C38] tracking-[0.14em] uppercase">
              <span className="w-4 h-4 rounded-full bg-[#087A50] text-white inline-flex items-center justify-center shrink-0">
                <Star className="w-2.5 h-2.5 fill-white text-white" />
              </span>
              REAL REVIEWS
            </span>
            <span
              aria-hidden="true"
              className="hidden sm:block h-px w-8 bg-gradient-to-l from-transparent to-[#087A50]/30"
            />
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-black tracking-tight font-display text-[#172923] leading-tight">
            What Our PG Users <span className="text-[#087A50]">Say</span>
          </h2>

          <p className="mt-2.5 text-sm sm:text-[15px] text-[#64748B] font-medium">
            Trusted by PG seekers who found their perfect place through Residoz.
          </p>

          {!hasLiveReviews && !isLoading && (
            <div className="mt-3">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/90 border border-[#D9EAE0] text-[10.5px] font-semibold text-[#64748B]">
                Sample preview content for development
              </span>
            </div>
          )}
        </div>

        {/* Carousel Wrapper */}
        <div
          className="relative lg:px-14"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Desktop Previous Button */}
          {totalReviews > 1 && (
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous review"
              className="hidden lg:flex items-center justify-center absolute left-0 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white border border-[#D9EAE0] text-[#124C38] shadow-[0_6px_18px_rgba(18,76,56,0.08)] hover:border-[#087A50] hover:text-[#087A50] hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4.5 h-4.5" strokeWidth={2.3} />
            </button>
          )}

          {/* Review Cards Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch">
              {Array.from({ length: cardsToShowCount }, (_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-[22px] border border-[#E3F2EA] p-6 sm:p-7 h-56 animate-pulse flex flex-col justify-between"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full bg-[#DDF5EA]" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-32 bg-slate-200 rounded" />
                      <div className="h-3 w-20 bg-slate-100 rounded" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-3.5 w-full bg-slate-100 rounded" />
                    <div className="h-3.5 w-5/6 bg-slate-100 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch">
              {visibleReviews.map(({ review, isCenterHighlighted }) => {
                const clampedRating = Math.min(5, Math.max(0, review.rating));
                const filledStars = Math.round(clampedRating);

                return (
                  <motion.article
                    key={`${review.id}-${normalizedIndex}`}
                    initial={{ opacity: 0.7, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className={`relative bg-white rounded-[22px] p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 ${
                      isCenterHighlighted
                        ? "border-[1.5px] border-[#087A50]/80 shadow-[0_14px_36px_rgba(8,122,80,0.10)] lg:-translate-y-1.5"
                        : "border border-[#E3F2EA] shadow-[0_8px_26px_rgba(18,76,56,0.05)] hover:border-[#087A50]/40"
                    }`}
                  >
                    {/* Subtle Quote Accent on Highlighted Center Card */}
                    {isCenterHighlighted && (
                      <Quote
                        aria-hidden="true"
                        className="absolute top-5 right-5 w-7 h-7 text-[#DDF5EA] fill-[#DDF5EA] pointer-events-none"
                      />
                    )}

                    <div>
                      {/* Resident Avatar, Name, City & Optional Verified Badge */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5 min-w-0">
                          {review.avatarUrl ? (
                            <img
                              src={review.avatarUrl}
                              alt={review.residentName}
                              loading="lazy"
                              decoding="async"
                              className="w-12 h-12 rounded-full object-cover border-2 border-[#DDF5EA] shrink-0"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="w-12 h-12 rounded-full bg-[#DDF5EA] border border-[#087A50]/15 text-[#124C38] font-bold text-sm flex items-center justify-center shrink-0"
                            >
                              {getInitials(review.residentName)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <h3 className="text-[15px] sm:text-base font-bold text-[#172923] truncate leading-snug">
                              {review.residentName}
                            </h3>
                            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#64748B] font-medium">
                              <MapPin className="w-3 h-3 text-[#087A50] shrink-0" />
                              <span className="truncate">{review.city}</span>
                            </p>
                          </div>
                        </div>

                        {review.isVerifiedResident && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DDF5EA] text-[#124C38] border border-[#087A50]/15 text-[10px] font-bold shrink-0">
                            <BadgeCheck className="w-3 h-3 text-[#087A50]" />
                            Verified Resident
                          </span>
                        )}
                      </div>

                      {/* Star Rating Row */}
                      <div
                        className="mt-4 flex items-center gap-1.5"
                        aria-label={`Rated ${clampedRating.toFixed(1)} out of 5`}
                      >
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }, (_, starIdx) => (
                            <Star
                              key={starIdx}
                              className={`w-4 h-4 ${
                                starIdx < filledStars
                                  ? "fill-[#F59E0B] text-[#F59E0B]"
                                  : "fill-slate-200 text-slate-200"
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs font-bold text-[#172923] ml-1">
                          {clampedRating.toFixed(1)}
                        </span>
                      </div>

                      {/* Review Text */}
                      <p className="mt-3 text-sm text-[#64748B] leading-relaxed">
                        &ldquo;{review.comment}&rdquo;
                      </p>
                    </div>

                    {review.isSample && (
                      <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex items-center justify-end">
                        <span className="text-[10.5px] font-medium text-[#64748B]/85">
                          Sample review
                        </span>
                      </div>
                    )}
                  </motion.article>
                );
              })}
            </div>
          )}

          {/* Desktop Next Button */}
          {totalReviews > 1 && (
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next review"
              className="hidden lg:flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white border border-[#D9EAE0] text-[#124C38] shadow-[0_6px_18px_rgba(18,76,56,0.08)] hover:border-[#087A50] hover:text-[#087A50] hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              <ChevronRight className="w-4.5 h-4.5" strokeWidth={2.3} />
            </button>
          )}
        </div>

        {/* Pagination Dots + Mobile/Tablet Prev/Next Controls */}
        {totalReviews > 1 && (
          <div className="mt-7 sm:mt-8 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous review"
              className="lg:hidden flex items-center justify-center w-9 h-9 rounded-full bg-white border border-[#D9EAE0] text-[#124C38] shadow-xs hover:border-[#087A50] hover:text-[#087A50] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2.3} />
            </button>

            <div className="flex items-center gap-2" role="tablist" aria-label="Review pagination">
              {activeReviews.map((item, idx) => {
                const isActive = idx === normalizedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Show review ${idx + 1} of ${totalReviews}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      isActive
                        ? "w-6 bg-[#087A50]"
                        : "w-2 bg-[#087A50]/25 hover:bg-[#087A50]/50"
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next review"
              className="lg:hidden flex items-center justify-center w-9 h-9 rounded-full bg-white border border-[#D9EAE0] text-[#124C38] shadow-xs hover:border-[#087A50] hover:text-[#087A50] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={2.3} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default ResidentReviewsSection;
