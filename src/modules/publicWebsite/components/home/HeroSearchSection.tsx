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
    <section className="relative w-full bg-[#F8FFFB] pt-5 pb-10 sm:pt-7 sm:pb-12 lg:pt-6 lg:pb-10 overflow-x-clip">
      {/* Subtle Abstract Gradient & Curved Backdrop */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#F8FFFB] via-[#F8FFFB] to-[#DDF5EA]/35"
        />
        <svg
          className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
        >
          <path
            d="M -40,120 C 220,10 520,40 680,220 C 820,380 1080,440 1480,260"
            stroke="#087A50"
            strokeOpacity="0.08"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M 160,520 C 440,360 760,460 1040,340 C 1220,260 1360,290 1480,350"
            stroke="#124C38"
            strokeOpacity="0.06"
            strokeWidth="1.25"
            fill="none"
          />
        </svg>
      </div>

      {/* Main Content Container */}
      <div className="relative z-20 w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-6 xl:gap-10 lg:min-h-[480px] xl:min-h-[520px]">

          {/* ================= LEFT CONTENT COLUMN (~46%) ================= */}
          <div className="w-full lg:w-[46%] flex flex-col justify-center text-left">

            {/* A. Pill Badge: VERIFIED PG & CO-LIVING */}
            <div className="inline-flex self-start items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-bold bg-[#DDF5EA] text-[#124C38] border border-[#087A50]/20 shadow-2xs mb-4 sm:mb-5">
              <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#087A50] shrink-0" />
              <span className="tracking-wider uppercase">VERIFIED PG &amp; CO-LIVING</span>
            </div>

            {/* B. Main Heading (Stronger hierarchy, clean without underline) */}
            <h1 className="text-[34px] min-[375px]:text-[38px] min-[414px]:text-[42px] sm:text-5xl lg:text-[54px] xl:text-[62px] font-black tracking-tight font-display text-[#172923] leading-[1.06]">
              Find Your Perfect <br />
              <span className="text-[#087A50]">PG Stay</span>
            </h1>

            {/* C. Supporting Description */}
            <p className="mt-4 sm:mt-5 text-[14.5px] sm:text-base lg:text-[17px] text-[#64748B] leading-[1.6] max-w-md lg:max-w-[460px]">
              Discover verified PGs with modern amenities, comfortable living and transparent pricing.
            </p>

            {/* D. Compact Wide White Search Bar */}
            <form
              onSubmit={handleSearch}
              ref={searchFormRef}
              className="mt-6 sm:mt-7 relative bg-white rounded-full p-1.5 pl-4 sm:pl-5 shadow-[0_10px_28px_rgba(18,76,56,0.08)] border border-[#DDF5EA] hover:border-[#087A50]/35 focus-within:border-[#087A50] focus-within:ring-4 focus-within:ring-[#087A50]/10 transition-all duration-200 flex items-center gap-2.5 w-full max-w-lg lg:max-w-[520px]"
            >
              {/* Green Location Pin Icon */}
              <MapPin className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#087A50] shrink-0" />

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
                aria-label="Search city or locality"
                className="flex-1 bg-transparent text-sm sm:text-[15px] font-medium text-[#172923] placeholder:text-[#64748B] focus:outline-hidden py-1.5 min-w-0"
              />

              {/* Subtle Divider */}
              <div className="w-px h-5 bg-[#E2E8F0] shrink-0 hidden sm:block" />

              {/* Circular Emerald Search Button */}
              <button
                type="submit"
                aria-label="Search PGs"
                className="w-10 h-10 rounded-full bg-[#087A50] hover:bg-[#124C38] text-white flex items-center justify-center shrink-0 shadow-xs active:scale-95 transition-all cursor-pointer"
              >
                <Search className="w-[18px] h-[18px] text-white" />
              </button>

              {/* Autocomplete Suggestions Dropdown (Deduplicated) */}
              {showLocationDropdown && filteredCities.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2.5 bg-white rounded-2xl shadow-[0_20px_50px_rgba(18,76,56,0.14)] border border-[#DDF5EA] py-2 z-50 max-h-60 overflow-y-auto overscroll-contain custom-scrollbar animate-page-enter">
                  <div className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                    Popular Locations
                  </div>
                  {filteredCities.map((item, idx) => (
                    <button
                      key={`${item.city}-${idx}`}
                      type="button"
                      onClick={() => handleCitySelect(item.city)}
                      className="w-full text-left px-4 py-3 min-h-[44px] text-xs sm:text-sm font-bold text-[#172923] hover:bg-[#DDF5EA]/65 hover:text-[#124C38] flex items-center justify-between transition-colors"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-[#087A50] shrink-0" />
                        <span className="truncate">{item.city}</span>
                      </span>
                      {item.count !== undefined && item.count > 0 ? (
                        <span className="text-[10px] font-semibold text-[#124C38] bg-[#DDF5EA] px-2 py-0.5 rounded-full shrink-0 ml-2">
                          {item.count} PGs
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-[#64748B] bg-[#F8FFFB] px-2 py-0.5 rounded-md shrink-0 ml-2">
                          Select
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </form>

            {/* E. Trust Indicators */}
            <div className="mt-6 sm:mt-7 grid grid-cols-3 gap-2 sm:flex sm:items-center sm:gap-5 text-xs font-bold text-[#172923]">
              {/* Item 1: Verified Properties */}
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <ShieldCheck className="w-[18px] h-[18px] text-[#087A50] shrink-0 stroke-[2]" />
                <div className="flex flex-col leading-[1.2] min-w-0">
                  <span className="text-[11px] sm:text-[13px] font-bold text-[#172923] truncate">Verified</span>
                  <span className="text-[11px] sm:text-[13px] font-bold text-[#172923] truncate">Properties</span>
                </div>
              </div>

              {/* Subtle Separator */}
              <div className="h-6 w-px bg-[#CBD5E1]/70 hidden sm:block shrink-0" />

              {/* Item 2: Zero Brokerage */}
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <Zap className="w-[18px] h-[18px] text-[#087A50] shrink-0 stroke-[2]" />
                <div className="flex flex-col leading-[1.2] min-w-0">
                  <span className="text-[11px] sm:text-[13px] font-bold text-[#172923] truncate">Zero</span>
                  <span className="text-[11px] sm:text-[13px] font-bold text-[#172923] truncate">Brokerage</span>
                </div>
              </div>

              {/* Subtle Separator */}
              <div className="h-6 w-px bg-[#CBD5E1]/70 hidden sm:block shrink-0" />

              {/* Item 3: Easy Enquiry */}
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <Home className="w-[18px] h-[18px] text-[#087A50] shrink-0 stroke-[2]" />
                <div className="flex flex-col sm:flex-row leading-[1.2] min-w-0">
                  <span className="text-[11px] sm:text-[13px] font-bold text-[#172923] truncate">Easy</span>
                  <span className="text-[11px] sm:text-[13px] font-bold text-[#172923] sm:ml-1 truncate">Enquiry</span>
                </div>
              </div>
            </div>

          </div>

          {/* ================= RIGHT GROUP VISUAL COLUMN (~54%) ================= */}
          <div className="w-full lg:w-[54%] relative flex items-center justify-center lg:justify-end">
            {/* Large Soft Mint-Green Circular Background Behind the People */}
            <div
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 lg:left-auto lg:right-4 lg:translate-x-0 w-[300px] h-[300px] min-[400px]:w-[350px] min-[400px]:h-[350px] sm:w-[440px] sm:h-[440px] lg:w-[490px] lg:h-[490px] xl:w-[540px] xl:h-[540px] rounded-full bg-gradient-to-br from-[#DDF5EA] via-[#DDF5EA]/85 to-[#E9FAF2] pointer-events-none"
            />

            {/* Large Prominent Borderless Group Image */}
            <div className="relative w-full max-w-[500px] sm:max-w-[580px] lg:max-w-none lg:w-[104%] xl:w-[106%] lg:-mr-2 z-10">
              <img
                src={heroImg}
                alt="Happy Residoz PG residents smiling together"
                fetchPriority="high"
                decoding="async"
                className="w-full h-auto max-h-[380px] sm:max-h-[450px] lg:max-h-[540px] xl:max-h-[580px] object-contain object-bottom mx-auto block select-none"
                style={{
                  maskImage:
                    "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 94%, transparent 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 94%, transparent 100%)",
                }}
              />
            </div>
          </div>

        </div>
      </div>

      {/* Organic Curved Wave Divider at Bottom of Hero */}
      <HeroWaveDivider />
    </section>
  );
};
