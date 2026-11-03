import React from "react";
import { Link } from "react-router-dom";
import { MapPin, ArrowUpRight, Building2 } from "lucide-react";
import { useGetPublicLocationsQuery } from "../../api/publicPgApi";
import { deduplicateCities } from "../../utils/locationUtils";

export const PopularCitiesSection: React.FC = () => {
  const { data, isLoading } = useGetPublicLocationsQuery();

  const locationsData = data?.data;
  const popular = locationsData?.popularLocations || [];
  const cities = locationsData?.cities || [];

  // Transform and strictly deduplicate cities so no duplicate names ever appear
  const displayCities = deduplicateCities(popular, cities);

  return (
    <section className="py-16 lg:py-20 bg-white border-b border-[#E8E0D8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Section Heading & Explore Tag */}
        <div className="text-center space-y-2">
          {/* Small label: EXPLORE */}
          <div className="flex items-center justify-center gap-3">
            <span className="h-0.5 w-12 bg-[#285F49]/30 rounded-full" />
            <span className="text-[11px] font-black tracking-widest text-[#285F49] uppercase">
              EXPLORE
            </span>
            <span className="h-0.5 w-12 bg-[#285F49]/30 rounded-full" />
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-black text-[#111827] tracking-tight font-display">
            Popular Cities
          </h2>
          <p className="text-sm sm:text-base text-[#64748B] max-w-xl mx-auto">
            Find comfortable PG accommodation in your preferred location.
          </p>
        </div>

        {/* Dynamic Cities Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-gray-100 animate-pulse border border-gray-200"
              />
            ))}
          </div>
        ) : displayCities.length === 0 ? (
          <div className="bg-[#FAF5EE] rounded-2xl border border-[#E8E0D8] p-8 text-center max-w-md mx-auto">
            <Building2 className="w-10 h-10 text-gray-400 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-gray-800">Cities loading soon</h3>
            <p className="text-xs text-gray-500 mt-1">
              Active verified properties in metro cities will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {displayCities.map((item, idx) => (
              <Link
                key={`${item.city}-${idx}`}
                to={`/explore?city=${encodeURIComponent(item.city)}`}
                className="group bg-[#FAF5EE]/50 hover:bg-[#FAF5EE] rounded-2xl border border-[#E8E0D8] hover:border-[#285F49]/40 p-5 shadow-2xs hover:shadow-md transition-all duration-200 flex items-center justify-between"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#E8E0D8] flex items-center justify-center text-[#285F49] group-hover:bg-[#285F49] group-hover:text-white transition-colors shadow-2xs shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#111827] group-hover:text-[#285F49] transition-colors truncate">
                      {item.city}
                    </h3>
                    <p className="text-xs text-[#64748B] truncate">
                      {item.count !== undefined && item.count > 0
                        ? `${item.count} Active PGs`
                        : item.state || "Explore Stays"}
                    </p>
                  </div>
                </div>

                <div className="w-8 h-8 rounded-full bg-white border border-[#E8E0D8] flex items-center justify-center text-gray-400 group-hover:text-[#285F49] group-hover:border-[#285F49]/40 transition-colors shrink-0 ml-2">
                  <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="text-center pt-2">
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#285F49] hover:text-[#1F4B39] group"
          >
            <span>Browse all cities & locations</span>
            <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
};
