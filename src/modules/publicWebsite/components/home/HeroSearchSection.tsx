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
import heroImg from "../../../../assets/Boys.png";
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
    <section className="relative w-full bg-[#F7EEE5] pt-5 pb-12 sm:pt-7 sm:pb-14 lg:pt-4 lg:pb-12 overflow-x-clip">
      {/* Background Decorative Layer */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">

        <svg
          className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
        >
          {/* Subtle Delicate Curved Loops */}
          <path
            d="M 120,40 C 380,-30 620,10 580,180 C 540,320 320,260 380,140 C 440,20 680,60 780,240"
            stroke="#28513D"
            strokeOpacity="0.09"
            strokeWidth="1.5"
            fill="none"
          />
          <line
            x1="-80"
            y1="140"
            x2="680"
            y2="520"
            stroke="#28513D"
            strokeOpacity="0.06"
            strokeWidth="1.5"
          />
          <circle
            cx="140"
            cy="160"
            r="240"
            fill="#E7EEE8"
            fillOpacity="0.4"
            className="blur-3xl"
          />
        </svg>

        {/* Decorative Sage Blob Behind the Arch (Desktop) */}
        <div className="hidden lg:block absolute top-2 right-0 lg:right-6 w-[540px] h-[540px] bg-[#D7E4D9]/80 rounded-full blur-2xl pointer-events-none" />
        <div className="hidden lg:block absolute top-8 right-10 w-[260px] h-[260px] rounded-full border border-[#28513D]/10 pointer-events-none" />
      </div>

      {/* Main Content Container */}
      <div className="relative z-20 w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 sm:gap-8 lg:gap-10 xl:gap-14 lg:min-h-[580px]">

          {/* ================= LEFT CONTENT COLUMN (~54%) ================= */}
          <div className="w-full lg:w-[54%] space-y-3.5 sm:space-y-4 lg:space-y-5 xl:space-y-6 text-left">

            {/* A. Pill Badge: VERIFIED PG & CO-LIVING */}
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-full text-[10.5px] min-[375px]:text-[11px] sm:text-xs font-bold bg-[#EAF2EC]/85 lg:bg-[#E7EEE8] text-[#245640] lg:text-[#19382A] border border-[#245640]/20 lg:border-[#28513D]/15 shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#245640] lg:text-[#28513D] shrink-0" />
              <span className="tracking-wider">VERIFIED PG &amp; CO-LIVING</span>
            </div>

            {/* B. Main Heading */}
            <h1 className="text-[31px] min-[375px]:text-[35px] min-[414px]:text-[38px] sm:text-5xl md:text-6xl lg:text-[58px] xl:text-[66px] font-black tracking-tight font-display text-[#172B25] lg:text-[#17251D] leading-[1.08]">
              Find Your Perfect <br />
              <span className="text-[#245640] lg:text-[#28513D]">PG Stay</span>
            </h1>

            {/* C. Supporting Description */}
            <p className="text-[14px] min-[375px]:text-[15px] sm:text-base text-[#718096] lg:text-[#64748B] leading-[1.6] max-w-md lg:max-w-lg">
              Discover verified PGs with modern amenities, comfortable living and transparent pricing.
            </p>

            {/* D. Clean Minimal Search Bar (Only Location Input & Green Search Button) */}
            <form
              onSubmit={handleSearch}
              ref={searchFormRef}
              className="relative bg-white rounded-2xl lg:rounded-full p-1.5 pl-3.5 sm:pl-5 shadow-[0_8px_24px_rgba(23,43,37,0.06)] lg:shadow-lg lg:shadow-black/5 border border-[#DDE6DF] lg:border-[#D9DED7] hover:border-[#245640]/35 lg:hover:border-[#28513D]/30 focus-within:border-[#245640] focus-within:ring-4 focus-within:ring-[#245640]/10 transition-all duration-200 flex items-center gap-2 sm:gap-3 w-full max-w-lg lg:max-w-xl"
            >
              {/* Location Pin Icon */}
              <MapPin className="w-5 h-5 text-[#245640] lg:text-[#28513D] shrink-0" />

              {/* Location Search Input (16px prevents iOS focus zoom) */}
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
                className="flex-1 bg-transparent text-base font-medium text-[#172B25] lg:text-[#17251D] placeholder:text-[#718096] lg:placeholder:text-[#64748B] focus:outline-hidden py-2.5 lg:py-2 min-w-0"
              />

              {/* Faint Hairline Divider */}
              <div className="w-px h-6 bg-[#D9DED7] shrink-0 hidden sm:block mr-0.5" />

              {/* Right Dark Green Search Icon Button */}
              <button
                type="submit"
                aria-label="Search PGs"
                className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl lg:rounded-full bg-[#245640] hover:bg-[#17452F] lg:bg-[#28513D] lg:hover:bg-[#19382A] text-white flex items-center justify-center shrink-0 shadow-sm lg:shadow-md active:scale-95 transition-all cursor-pointer"
              >
                <Search className="w-5 h-5 text-white" />
              </button>

              {/* Autocomplete Suggestions Dropdown (Deduplicated) */}
              {showLocationDropdown && filteredCities.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2.5 bg-white rounded-2xl shadow-[0_20px_50px_rgba(23,43,37,0.16)] border border-[#DDE6DF] lg:border-[#D9DED7] py-2 z-50 max-h-60 overflow-y-auto overscroll-contain custom-scrollbar animate-page-enter">
                  <div className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#718096]">
                    Popular Locations
                  </div>
                  {filteredCities.map((item, idx) => (
                    <button
                      key={`${item.city}-${idx}`}
                      type="button"
                      onClick={() => handleCitySelect(item.city)}
                      className="w-full text-left px-4 py-3 min-h-[44px] text-xs sm:text-sm font-bold text-[#172B25] hover:bg-[#EAF2EC]/70 lg:hover:bg-[#F5F1E8] hover:text-[#245640] lg:hover:text-[#28513D] flex items-center justify-between transition-colors"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-[#245640] lg:text-[#28513D] shrink-0" />
                        <span className="truncate">{item.city}</span>
                      </span>
                      {item.count !== undefined && item.count > 0 ? (
                        <span className="text-[10px] font-semibold text-[#245640] lg:text-[#28513D] bg-[#EAF2EC] lg:bg-[#E7EEE8] px-2 py-0.5 rounded-full shrink-0 ml-2">
                          {item.count} PGs
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-gray-400 bg-gray-50 px-2 py-0.5 rounded-md shrink-0 ml-2">
                          Select
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </form>

            {/* E. Trust Indicators */}
            <div className="grid grid-cols-3 gap-1.5 min-[375px]:gap-2.5 sm:flex sm:items-center sm:gap-7 pt-1 text-xs font-bold text-[#172B25] lg:text-[#17251D]">
              {/* Item 1: Verified Properties */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
                <ShieldCheck className="w-4 h-4 min-[375px]:w-[18px] min-[375px]:h-[18px] sm:w-6 sm:h-6 text-[#17452F] lg:text-[#28513D] shrink-0 stroke-[2] lg:stroke-[1.75]" />
                <div className="flex flex-col leading-[1.2] min-w-0">
                  <span className="text-[10.5px] min-[375px]:text-[11.5px] sm:text-[13px] font-bold text-[#172B25] lg:text-[#17251D] truncate">Verified</span>
                  <span className="text-[10.5px] min-[375px]:text-[11.5px] sm:text-[13px] font-bold text-[#172B25] lg:text-[#17251D] truncate">Properties</span>
                </div>
              </div>

              {/* Vertical Divider */}
              <div className="h-6 w-px bg-[#D9DED7] hidden sm:block" />

              {/* Item 2: Zero Brokerage */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
                <Zap className="w-4 h-4 min-[375px]:w-[18px] min-[375px]:h-[18px] sm:w-6 sm:h-6 text-[#17452F] lg:text-[#28513D] shrink-0 stroke-[2] lg:stroke-[1.75]" />
                <div className="flex flex-col leading-[1.2] min-w-0">
                  <span className="text-[10.5px] min-[375px]:text-[11.5px] sm:text-[13px] font-bold text-[#172B25] lg:text-[#17251D] truncate">Zero</span>
                  <span className="text-[10.5px] min-[375px]:text-[11.5px] sm:text-[13px] font-bold text-[#172B25] lg:text-[#17251D] truncate">Brokerage</span>
                </div>
              </div>

              {/* Vertical Divider */}
              <div className="h-6 w-px bg-[#D9DED7] hidden sm:block" />

              {/* Item 3: Easy Enquiry */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
                <Home className="w-4 h-4 min-[375px]:w-[18px] min-[375px]:h-[18px] sm:w-6 sm:h-6 text-[#17452F] lg:text-[#28513D] shrink-0 stroke-[2] lg:stroke-[1.75]" />
                <div className="flex flex-col sm:flex-row leading-[1.2] min-w-0">
                  <span className="text-[10.5px] min-[375px]:text-[11.5px] sm:text-[13px] font-bold text-[#172B25] lg:text-[#17251D] truncate">Easy</span>
                  <span className="text-[10.5px] min-[375px]:text-[11.5px] sm:text-[13px] font-bold text-[#172B25] lg:text-[#17251D] sm:ml-1 truncate">Enquiry</span>
                </div>
              </div>
            </div>

          </div>

          {/* ================= RIGHT INTEGRATED BEDROOM ARCH COLUMN (~46%) ================= */}
          <div className="w-full lg:w-[46%] relative flex items-center justify-center lg:justify-end">
            {/* Soft Organic Halo Behind Mobile Hero Image */}
            <div
              aria-hidden="true"
              className="lg:hidden absolute -inset-2 sm:inset-x-8 bg-gradient-to-tr from-[#EAF2EC] via-[#DCEAE0]/80 to-[#EAF2EC]/40 rounded-tl-[88px] rounded-tr-[32px] rounded-br-[88px] rounded-bl-[32px] blur-md opacity-90 pointer-events-none"
            />

            {/* Hero Image Container: Asymmetric Organic Shape on Mobile, Preserved Arch on Desktop */}
            <div className="relative w-full max-w-[400px] sm:max-w-[460px] lg:max-w-[450px] xl:max-w-[500px] aspect-[4/3] sm:aspect-[16/11] lg:aspect-auto lg:h-[480px] xl:h-[520px] rounded-tl-[84px] rounded-tr-[28px] rounded-br-[84px] rounded-bl-[28px] lg:rounded-t-[270px] lg:rounded-b-[48px] overflow-hidden border border-[#E2ECE5] lg:border-0 shadow-[0_18px_40px_rgba(23,69,47,0.12)] lg:shadow-2xl lg:shadow-emerald-950/15 z-10 group bg-[#EAF2EC]">
              <img
                src={heroImg}
                alt="Happy residents in a modern Residoz PG stay"
                className="w-full h-full object-cover object-[50%_18%] lg:object-center group-hover:scale-102 transition-transform duration-700 ease-out"
              />
              {/* Subtle Bottom Scrim for Polish */}
              <div className="lg:hidden absolute inset-0 bg-gradient-to-t from-[#17452F]/12 via-transparent to-transparent pointer-events-none" />
            </div>
          </div>

        </div>
      </div>

      {/* Organic Curved Wave Divider at Bottom of Hero */}
      <HeroWaveDivider />
    </section>
  );
};
