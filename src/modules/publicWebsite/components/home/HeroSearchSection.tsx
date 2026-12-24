import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  MapPin,
  Search,
  ShieldCheck,
  Zap,
  Home,

} from "lucide-react";
import { useGetPublicLocationsQuery } from "../../api/publicPgApi";
import { deduplicateCities } from "../../utils/locationUtils";
import heroImg from "../../../../assets/Boys2.png";
import { HeroWaveDivider } from "./HeroWaveDivider";

export const HeroSearchSection: React.FC = () => {
  const navigate = useNavigate();
  const [location, setLocation] = useState("");
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const searchFormRef = useRef<HTMLFormElement>(null);

  // Fetch available cities dynamically
  const { data: locationsData } = useGetPublicLocationsQuery();
  const popularCities = locationsData?.data?.popularLocations || [];
  const allCities = locationsData?.data?.cities || [];

  // Deduplicate cities strictly so no city appears twice
  const uniqueCitiesList = deduplicateCities(popularCities, allCities);

  // Filter deduplicated cities based on user input
  const filteredCities = (
    uniqueCitiesList.length > 0
      ? uniqueCitiesList
      : [
        { city: "Pune", count: undefined },
        { city: "Bangalore", count: undefined },
        { city: "Mumbai", count: undefined },
        { city: "Delhi NCR", count: undefined },
        { city: "Hyderabad", count: undefined },
      ]
  ).filter((item) => item.city.toLowerCase().includes(location.toLowerCase()));

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        searchFormRef.current &&
        !searchFormRef.current.contains(target)
      ) {
        setShowLocationDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (location.trim()) {
      params.append("location", location.trim());
    }
    navigate(`/explore?${params.toString()}`);
  };

  const handleCitySelect = (selectedCity: string) => {
    setLocation(selectedCity);
    setShowLocationDropdown(false);
    navigate(`/explore?location=${encodeURIComponent(selectedCity)}`);
  };

  return (
    <section className="relative w-full bg-[#F5F1E8] pt-10 sm:pt-14 lg:pt-12 xl:pt-14 overflow-x-clip">
      {/* One ultra-subtle connecting curve behind the text/image seam (desktop only) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 520"
        fill="none"
        preserveAspectRatio="none"
        className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none z-0"
      >
        <path
          d="M -60,28 C 260,12 460,180 420,250 C 375,330 290,260 350,150 C 420,20 760,-10 1040,210 C 1220,350 1380,390 1500,360"
          stroke="#087A50"
          strokeOpacity="0.07"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>

      <div className="relative z-10 w-full max-w-[1340px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,48fr)_minmax(0,52fr)] items-center lg:items-end gap-6 sm:gap-8 lg:gap-12 xl:gap-16 lg:min-h-[500px] xl:min-h-[540px]">

          {/* Left Content Column (48%) */}
          <div className="w-full flex flex-col justify-center text-left min-w-0 lg:self-center pb-2 lg:pb-16 xl:pb-20">

            {/* Heading (kept strictly on two lines) */}
            <h1 className="text-[36px] min-[375px]:text-[40px] min-[414px]:text-[44px] sm:text-5xl lg:text-[56px] xl:text-[62px] font-black tracking-tight font-display text-[#1E2E42] leading-[1.06]">
              <span className="block sm:whitespace-nowrap">Find Your Perfect</span>
              <span className="block text-[#087A50] sm:whitespace-nowrap">PG Stay</span>
            </h1>

            {/* Single-line clean description (removed duplicate badge above) */}
            <p className="mt-4 lg:mt-5 text-[14.5px] sm:text-base lg:text-[17px] text-[#52635A] leading-relaxed max-w-[480px]">
              Verified PGs with transparent pricing and zero brokerage.
            </p>

            {/* Primary Search Bar (66px height on desktop) */}
            <form
              onSubmit={handleSearch}
              ref={searchFormRef}
              className="mt-6 lg:mt-8 relative bg-white rounded-full p-1.5 pl-4 sm:pl-5 lg:p-2 lg:pl-6 h-[54px] sm:h-[58px] lg:h-[66px] border border-[#E2DCCE] hover:border-[#087A50]/45 focus-within:border-[#087A50] focus-within:ring-4 focus-within:ring-[#087A50]/10 shadow-[0_10px_28px_rgba(30,46,66,0.06)] transition-all duration-200 flex items-center gap-3 w-full max-w-[540px]"
            >
              <MapPin className="w-[18px] h-[18px] lg:w-5 lg:h-5 text-[#087A50] shrink-0" />

              <input
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setShowLocationDropdown(true);
                }}
                onFocus={() => setShowLocationDropdown(true)}
                placeholder="Search city or locality"
                aria-label="Search city or locality"
                className="flex-1 bg-transparent text-sm sm:text-[15px] lg:text-base font-medium text-[#1E2E42] placeholder:text-[#7A8899] focus:outline-hidden py-1.5 min-w-0"
              />

              <button
                type="submit"
                aria-label="Search PGs"
                className="w-10 h-10 sm:w-11 sm:h-11 lg:w-[50px] lg:h-[50px] rounded-full bg-[#087A50] hover:bg-[#0D5F40] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <Search className="w-[18px] h-[18px] lg:w-5 lg:h-5" />
              </button>

              {/* Autocomplete Suggestions Dropdown (Deduplicated) */}
              {showLocationDropdown && filteredCities.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2.5 bg-white rounded-2xl shadow-[0_16px_40px_rgba(30,46,66,0.12)] border border-[#D5E3DB] py-1.5 z-50 max-h-60 overflow-y-auto overscroll-contain custom-scrollbar">
                  <div className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                    Popular Locations
                  </div>
                  {filteredCities.map((item, idx) => (
                    <button
                      key={`${item.city}-${idx}`}
                      type="button"
                      onClick={() => handleCitySelect(item.city)}
                      className="w-full text-left px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold text-[#1E2E42] hover:bg-[#EAF7F1] hover:text-[#0F5D40] flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-[#087A50] shrink-0" />
                        <span className="truncate">{item.city}</span>
                      </span>
                      {item.count !== undefined && item.count > 0 ? (
                        <span className="text-[10px] font-semibold text-[#0F5D40] bg-[#EAF7F1] px-2 py-0.5 rounded-full shrink-0 ml-2">
                          {item.count} PGs
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-[#64748B] shrink-0 ml-2">
                          Select
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </form>

            {/* Benefits Row (Perfectly aligned on desktop & mobile) */}
            <div className="mt-6 lg:mt-7 grid grid-cols-3 gap-2 sm:flex sm:items-center sm:gap-5 lg:gap-6">
              <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-2 min-w-0">
                <ShieldCheck className="w-[18px] h-[18px] text-[#087A50] shrink-0" strokeWidth={2} />
                <span className="text-[11px] sm:text-[13px] lg:text-[13.5px] font-semibold text-[#1E2E42] leading-tight sm:whitespace-nowrap">
                  Verified<br className="sm:hidden" />{" "}Properties
                </span>
              </div>

              <div className="h-4 w-px bg-[#D7D1C3] hidden sm:block shrink-0" aria-hidden="true" />

              <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-2 min-w-0">
                <Zap className="w-[18px] h-[18px] text-[#087A50] shrink-0" strokeWidth={2} />
                <span className="text-[11px] sm:text-[13px] lg:text-[13.5px] font-semibold text-[#1E2E42] leading-tight sm:whitespace-nowrap">
                  Zero<br className="sm:hidden" />{" "}Brokerage
                </span>
              </div>

              <div className="h-4 w-px bg-[#D7D1C3] hidden sm:block shrink-0" aria-hidden="true" />

              <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-2 min-w-0">
                <Home className="w-[18px] h-[18px] text-[#087A50] shrink-0" strokeWidth={2} />
                <span className="text-[11px] sm:text-[13px] lg:text-[13.5px] font-semibold text-[#1E2E42] leading-tight sm:whitespace-nowrap">
                  Easy<br className="sm:hidden" />{" "}Enquiry
                </span>
              </div>
            </div>

          </div>

          {/* Right Visual Column (52%) — Anchored flush onto the bottom wave divider */}
          <div className="w-full flex items-end justify-center lg:justify-end lg:self-end min-w-0 leading-none">
            <div className="w-full max-w-[420px] sm:max-w-[540px] lg:max-w-[680px] aspect-[3/2]">
              <img
                src={heroImg}
                alt="Happy Residoz PG residents smiling together"
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-contain object-bottom block select-none"
              />
            </div>
          </div>

        </div>
      </div>

      {/* Organic wave transition anchored right across the bottom edge */}
      <HeroWaveDivider className="z-20" />
    </section>
  );
};