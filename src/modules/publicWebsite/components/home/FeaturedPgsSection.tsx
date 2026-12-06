import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, AlertCircle } from "lucide-react";
import { useGetPublicListingsQuery } from "../../api/publicPgApi";
import { PgCard } from "../explore/PgCard";

export const FeaturedPgsSection: React.FC = () => {
  const { data, isLoading, isError } = useGetPublicListingsQuery({
    limit: 3,
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  const pgs = (data?.data?.pgs || []).slice(0, 3);
  const total = data?.data?.pagination?.total || 0;

  return (
    <section className="py-12 sm:py-16 bg-white border-b border-[#D9DED7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-7 sm:mb-10">
          <div>

            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight font-display">
              Featured PG Accommodations
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Explore freshly listed active paying guest rooms ready for immediate occupancy.
            </p>
          </div>

          <Link
            to="/explore"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#28513D] hover:text-[#19382A] group self-start md:self-auto"
          >
            <span>View All Properties ({total})</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* Content State */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-gray-200 h-96 animate-pulse p-4 flex flex-col justify-between"
              >
                <div className="w-full h-48 bg-gray-200 rounded-xl mb-4" />
                <div className="space-y-2 flex-1">
                  <div className="h-5 bg-gray-200 rounded-md w-3/4" />
                  <div className="h-4 bg-gray-200 rounded-md w-1/2" />
                  <div className="h-3 bg-gray-200 rounded-md w-full" />
                </div>
                <div className="h-10 bg-gray-100 rounded-xl mt-4" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-8 text-center max-w-lg mx-auto">
            <AlertCircle className="w-8 h-8 text-amber-600 mx-auto mb-2" />
            <h3 className="text-base font-bold text-amber-900">
              Unable to load listings right now
            </h3>
            <p className="text-xs text-amber-700 mt-1">
              Please check your network connection or try browsing directly in our search screen.
            </p>
            <Link
              to="/explore"
              className="mt-4 inline-flex items-center px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#28513D]"
            >
              Go to Explore
            </Link>
          </div>
        ) : pgs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#D9DED7] p-12 text-center max-w-md mx-auto">
            <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-900">No PGs listed yet</h3>
            <p className="text-xs text-gray-500 mt-1">
              Active paying guest listings will appear here once verified by hosts.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {pgs.map((pg) => (
              <PgCard key={pg._id} pg={pg} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

