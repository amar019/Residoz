import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2 } from "lucide-react";
import { useGetPublicListingsQuery } from "../../api/publicPgApi";
import type { PublicPgDetail } from "../../types/publicPg.types";
import { PgCard } from "./PgCard";

interface SimilarPgsSectionProps {
  currentPg: PublicPgDetail;
}

export const SimilarPgsSection: React.FC<SimilarPgsSectionProps> = ({ currentPg }) => {
  const city = currentPg.address?.city;

  // Fetch real listings in the same city from the existing backend API
  const { data, isLoading, isError } = useGetPublicListingsQuery(
    {
      city: city || undefined,
      limit: 12,
    },
    { skip: !currentPg }
  );

  const rawPgs = data?.data?.pgs;

  // Dynamic similarity prioritization
  const similarPgs = useMemo(() => {
    const allPgs = rawPgs || [];
    // 1. Exclude the currently viewed property
    const candidates = allPgs.filter((p) => p._id !== currentPg._id);

    if (candidates.length === 0) return [];

    // 2. Score similarity based on:
    // - Same locality/street
    // - Same PG Type (Boys/Girls/Co-living)
    // - Available beds > 0
    // - Closeness of rent
    return [...candidates]
      .sort((a, b) => {
        let scoreA = 0;
        let scoreB = 0;

        // Same PG Type
        if (a.pgType === currentPg.pgType) scoreA += 5;
        if (b.pgType === currentPg.pgType) scoreB += 5;

        // Locality / Street similarity
        const currentStreet = currentPg.address?.street?.toLowerCase() || "";
        if (currentStreet && a.address?.street?.toLowerCase().includes(currentStreet)) {
          scoreA += 4;
        }
        if (currentStreet && b.address?.street?.toLowerCase().includes(currentStreet)) {
          scoreB += 4;
        }

        // Available beds
        if ((a.occupancy?.availableBeds ?? 0) > 0) scoreA += 3;
        if ((b.occupancy?.availableBeds ?? 0) > 0) scoreB += 3;

        // Rent range closeness
        const targetRent = currentPg.pricing?.startingRent || 0;
        if (targetRent > 0) {
          const diffA = Math.abs((a.pricing?.startingRent || 0) - targetRent);
          const diffB = Math.abs((b.pricing?.startingRent || 0) - targetRent);
          if (diffA < diffB) scoreA += 2;
          if (diffB < diffA) scoreB += 2;
        }

        return scoreB - scoreA;
      })
      .slice(0, 3);
  }, [rawPgs, currentPg]);

  // Construct exploration URL with preselected city
  const exploreUrl = city
    ? `/explore?city=${encodeURIComponent(city)}`
    : "/explore";

  return (
    <section className="pt-10 border-t border-[#E8E0D8] space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight font-display">
            Similar PGs Nearby
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Explore other PG accommodations around this location.
          </p>
        </div>

        <Link
          to={exploreUrl}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#285F49] hover:text-[#1F4B39] transition-colors self-start sm:self-auto group"
        >
          <span>View All PGs {city ? `in ${city}` : ""}</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Content: Loading Skeleton, Empty State, or 3-Card Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-[#E8E0D8] overflow-hidden flex flex-col justify-between animate-pulse shadow-xs"
            >
              <div className="w-full h-48 bg-gray-200" />
              <div className="p-4 sm:p-5 space-y-4">
                <div className="space-y-2">
                  <div className="h-5 bg-gray-200 rounded-md w-3/4" />
                  <div className="h-4 bg-gray-200 rounded-md w-1/2" />
                </div>
                <div className="h-14 bg-gray-100 rounded-xl" />
                <div className="flex gap-2">
                  <div className="h-6 bg-gray-200 rounded-lg w-16" />
                  <div className="h-6 bg-gray-200 rounded-lg w-20" />
                </div>
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                  <div className="h-6 bg-gray-200 rounded-full w-24" />
                  <div className="h-4 bg-gray-200 rounded w-16" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : isError || similarPgs.length === 0 ? (
        /* Empty State */
        <div className="p-8 sm:p-10 rounded-3xl bg-white border border-[#E8E0D8] text-center max-w-lg mx-auto shadow-2xs space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FAF5EE] text-[#285F49] flex items-center justify-center mx-auto shadow-2xs">
            <Building2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-gray-900 font-display">
            No similar PGs found nearby
          </h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto leading-relaxed">
            There are currently no other verified listings matching this area. You can explore all available listings across cities.
          </p>
          <div className="pt-2">
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#285F49] hover:bg-[#1F4B39] text-white text-xs font-bold transition-colors shadow-2xs"
            >
              <span>Explore All PGs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        /* Similar PGs 3-Card Responsive Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {similarPgs.map((similarPg) => (
            <PgCard key={similarPg._id} pg={similarPg} />
          ))}
        </div>
      )}
    </section>
  );
};

export default SimilarPgsSection;
