import React from "react";
import { Link } from "react-router-dom";
import { MapPin, Flame } from "lucide-react";
import { useGetPublicLocationsQuery } from "../../api/publicPgApi";
import { deduplicateCities } from "../../utils/locationUtils";

export const PopularCitiesChips: React.FC = () => {
  const { data, isLoading } = useGetPublicLocationsQuery();

  const locationsData = data?.data;
  const popular = locationsData?.popularLocations || [];
  const cities = locationsData?.cities || [];

  // Strictly deduplicated cities
  const uniqueCities = deduplicateCities(popular, cities);

  return (
    <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs">
      <div className="flex items-center gap-1 font-semibold text-gray-500 mr-1">
        <Flame className="w-3.5 h-3.5 text-amber-500" />
        <span>Popular Cities:</span>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-gray-400">
          <span className="animate-pulse">Loading top cities...</span>
        </div>
      ) : uniqueCities.length > 0 ? (
        uniqueCities.map((item, idx) => (
          <Link
            key={`${item.city}-${idx}`}
            to={`/explore?city=${encodeURIComponent(item.city)}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 hover:bg-white text-gray-700 hover:text-[#28513D] border border-[#D9DED7] hover:border-[#28513D] shadow-2xs hover:shadow-xs transition-all"
          >
            <MapPin className="w-3 h-3 text-[#28513D]" />
            <span className="font-semibold">{item.city}</span>
            {item.count !== undefined && item.count > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#28513D]/10 text-[#28513D]">
                {item.count} PGs
              </span>
            )}
          </Link>
        ))
      ) : (
        <div className="flex items-center gap-2 text-gray-400">
          <span>Bangalore, Pune, Mumbai, Delhi NCR</span>
        </div>
      )}
    </div>
  );
};
