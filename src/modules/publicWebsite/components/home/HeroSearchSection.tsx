import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  MapPin,
  Search,
  ShieldCheck,
  Zap,
  Home,
  Bed,
  Gem,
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
    <section className="relative w-full bg-[#FAF5EE] pt-1 pb-3 lg:pt-2 lg:pb-5">
      {/* Background Decorative Layer */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
        >
          {/* Subtle Delicate Curved Loops */}
          <path
            d="M 120,40 C 380,-30 620,10 580,180 C 540,320 320,260 380,140 C 440,20 680,60 780,240"
            stroke="#285F49"
            strokeOpacity="0.09"
            strokeWidth="1.5"
            fill="none"
          />
          <line
            x1="-80"
            y1="140"
            x2="680"
            y2="520"
            stroke="#285F49"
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

        {/* Decorative Sage Blob Behind the Arch */}
        <div className="absolute top-2 right-0 lg:right-6 w-[360px] sm:w-[460px] lg:w-[540px] h-[360px] sm:h-[460px] lg:h-[540px] bg-[#D7E4D9]/80 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute top-8 right-10 w-[260px] h-[260px] rounded-full border border-[#285F49]/10 pointer-events-none" />
      </div>

      {/* Main Content Container */}
      <div className="relative z-20 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-10 xl:gap-14 min-h-[520px] lg:min-h-[580px]">

          {/* ================= LEFT CONTENT COLUMN (~54%) ================= */}
          <div className="w-full lg:w-[54%] space-y-4 lg:space-y-5 xl:space-y-6 text-left">

            {/* A. Pill Badge: VERIFIED PG & CO-LIVING */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#E7EEE8] text-[#17372A] border border-[#285F49]/15 shadow-2xs">
              <ShieldCheck className="w-4 h-4 text-[#285F49]" />
              <span className="tracking-wide">VERIFIED PG & CO-LIVING</span>
            </div>

            {/* B. Main Heading */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-[58px] xl:text-[66px] font-black tracking-tight font-display text-[#111827] leading-[1.08]">
              Find Your Perfect <br />
              <span className="text-[#285F49]">PG Stay</span>
            </h1>

            {/* C. Supporting Description */}
            <p className="text-sm sm:text-base text-[#64748B] leading-relaxed max-w-md lg:max-w-lg">
              Discover verified PGs with modern amenities, comfortable living and transparent pricing.
            </p>

            {/* D. Clean Minimal Search Bar (Only Location Input & Green Search Button) */}
            <form
              onSubmit={handleSearch}
              ref={searchFormRef}
              className="relative bg-white rounded-2xl sm:rounded-full p-1.5 pl-4 sm:pl-5 shadow-lg shadow-black/5 border border-[#E8E0D8] hover:border-[#285F49]/30 transition-all duration-200 flex items-center gap-3 w-full max-w-lg lg:max-w-xl"
            >
              {/* Location Pin Icon */}
              <MapPin className="w-5 h-5 text-[#285F49] shrink-0" />

              {/* Location Search Input */}
              <input
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setShowLocationDropdown(true);
                }}
                onFocus={() => setShowLocationDropdown(true)}
                placeholder="Search city or locality"
                className="flex-1 bg-transparent text-sm sm:text-base font-medium text-[#111827] placeholder:text-[#64748B] focus:outline-hidden py-2 min-w-0"
              />

              {/* Faint Hairline Divider */}
              <div className="w-px h-6 bg-[#E8E0D8] shrink-0 hidden sm:block mr-0.5" />

              {/* Right Forest Green Search Icon Button */}
              <button
                type="submit"
                aria-label="Search PGs"
                className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-[#285F49] hover:bg-[#1F4B39] text-white flex items-center justify-center shrink-0 shadow-md active:scale-95 transition-all"
              >
                <Search className="w-5 h-5 text-white" />
              </button>

              {/* Autocomplete Suggestions Dropdown (Deduplicated) */}
              {showLocationDropdown && filteredCities.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-3 bg-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.18)] border border-[#E8E0D8] py-2 z-50 max-h-56 overflow-y-auto custom-scrollbar animate-page-enter">
                  <div className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Popular Locations
                  </div>
                  {filteredCities.map((item, idx) => (
                    <button
                      key={`${item.city}-${idx}`}
                      type="button"
                      onClick={() => handleCitySelect(item.city)}
                      className="w-full text-left px-4 py-2.5 text-xs font-bold text-gray-700 hover:bg-[#FAF5EE] hover:text-[#285F49] flex items-center justify-between transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <MapPin className="w-3.5 h-3.5 text-[#285F49]" />
                        <span>{item.city}</span>
                      </span>
                      {item.count !== undefined && item.count > 0 ? (
                        <span className="text-[10px] font-semibold text-[#285F49] bg-[#E7EEE8] px-2 py-0.5 rounded-full">
                          {item.count} PGs
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-gray-400 bg-gray-50 px-2 py-0.5 rounded-md">
                          Select
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </form>

            {/* E. Trust Indicators */}
            <div className="flex items-center gap-5 sm:gap-7 pt-1 flex-wrap text-xs font-bold text-[#111827]">
              {/* Item 1: Verified Properties */}
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-6 h-6 text-[#285F49] shrink-0 stroke-[1.75]" />
                <div className="flex flex-col leading-tight">
                  <span className="text-xs sm:text-[13px] font-bold text-[#111827]">Verified</span>
                  <span className="text-xs sm:text-[13px] font-bold text-[#111827]">Properties</span>
                </div>
              </div>

              {/* Vertical Divider */}
              <div className="h-6 w-px bg-[#E8E0D8] hidden sm:block" />

              {/* Item 2: Zero Brokerage */}
              <div className="flex items-center gap-2.5">
                <Zap className="w-6 h-6 text-[#285F49] shrink-0 stroke-[1.75]" />
                <div className="flex flex-col leading-tight">
                  <span className="text-xs sm:text-[13px] font-bold text-[#111827]">Zero</span>
                  <span className="text-xs sm:text-[13px] font-bold text-[#111827]">Brokerage</span>
                </div>
              </div>

              {/* Vertical Divider */}
              <div className="h-6 w-px bg-[#E8E0D8] hidden sm:block" />

              {/* Item 3: Easy Enquiry */}
              <div className="flex items-center gap-2.5">
                <Home className="w-6 h-6 text-[#285F49] shrink-0 stroke-[1.75]" />
                <span className="text-xs sm:text-[13px] font-bold text-[#111827] whitespace-nowrap">
                  Easy Enquiry
                </span>
              </div>
            </div>

          </div>

          {/* ================= RIGHT INTEGRATED BEDROOM ARCH COLUMN (~46%) ================= */}
          <div className="w-full lg:w-[46%] relative flex items-center justify-center lg:justify-end">

            {/* The Integrated Organic Arched Bedroom Photograph Container */}
            <div className="relative w-full max-w-[360px] sm:max-w-[420px] lg:max-w-[450px] xl:max-w-[500px] h-[380px] sm:h-[440px] lg:h-[480px] xl:h-[520px] rounded-t-[220px] lg:rounded-t-[270px] rounded-b-[36px] lg:rounded-b-[48px] overflow-hidden shadow-2xl shadow-emerald-950/15 z-10 group">
              <img
                src={heroImg}
                alt="Modern Residoz PG Stay"
                className="w-full h-full object-cover object-center group-hover:scale-102 transition-transform duration-700 ease-out"
              />
            </div>

            {/* Floating Card 1: Comfortable Rooms (Top-Right Overlap) */}
            <div className="absolute top-6 sm:top-8 right-1 sm:right-4 lg:right-2 xl:right-4 z-20 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl shadow-lg shadow-gray-950/10 border border-[#E8E0D8]/90 flex items-center gap-2 transition-transform hover:-translate-y-0.5">
              <div className="w-7 h-7 rounded-lg bg-[#E7EEE8] flex items-center justify-center shrink-0">
                <Bed className="w-3.5 h-3.5 text-[#285F49]" />
              </div>
              <span className="text-xs font-black text-[#111827] tracking-tight whitespace-nowrap">
                Comfortable Rooms
              </span>
            </div>

            {/* Floating Card 2: Modern Amenities (Middle-Left Overlap) */}
            <div className="absolute top-[32%] -left-2 sm:-left-4 lg:-left-6 xl:-left-8 z-20 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl shadow-lg shadow-gray-950/10 border border-[#E8E0D8]/90 flex items-center gap-2 transition-transform hover:-translate-y-0.5">
              <div className="w-7 h-7 rounded-lg bg-[#E7EEE8] flex items-center justify-center shrink-0">
                <Gem className="w-3.5 h-3.5 text-[#285F49]" />
              </div>
              <span className="text-xs font-black text-[#111827] tracking-tight whitespace-nowrap">
                Modern Amenities
              </span>
            </div>

            {/* Floating Card 3: Prime Locations (Bottom-Right Overlap) */}
            <div className="absolute bottom-10 sm:bottom-14 right-2 sm:right-6 lg:right-3 xl:right-6 z-20 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl shadow-lg shadow-gray-950/10 border border-[#E8E0D8]/90 flex items-center gap-2 transition-transform hover:-translate-y-0.5">
              <div className="w-7 h-7 rounded-lg bg-[#E7EEE8] flex items-center justify-center shrink-0">
                <MapPin className="w-3.5 h-3.5 text-[#285F49]" />
              </div>
              <span className="text-xs font-black text-[#111827] tracking-tight whitespace-nowrap">
                Prime Locations
              </span>
            </div>






          </div>

        </div>
      </div>

      {/* Organic Curved Wave Divider at Bottom of Hero */}
      <HeroWaveDivider />
    </section>
  );
};
