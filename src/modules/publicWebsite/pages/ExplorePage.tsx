import React, { useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  SlidersHorizontal,
  Building2,
  AlertCircle,
  Home,
  ChevronRight,
  X,
  RotateCcw,
} from "lucide-react";
import { useGetPublicListingsQuery } from "../api/publicPgApi";
import { PgCard } from "../components/explore/PgCard";
import {
  PgFilterSidebar,
  type FilterState,
} from "../components/explore/PgFilterSidebar";
import { PgSearchBar } from "../components/explore/PgSearchBar";
import { PgSortDropdown } from "../components/explore/PgSortDropdown";
import { PgPagination } from "../components/explore/PgPagination";
import { SeoHead } from "../../../components/common/SeoHead";

export const ExplorePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Extract query parameters from URL
  const page = parseInt(searchParams.get("page") || "1", 10);
  const locationParam = searchParams.get("location") || "";
  const searchParam = searchParams.get("search") || locationParam;
  const cityParam = searchParams.get("city") || "";
  const stateParam = searchParams.get("state") || "";
  const pgTypeParam = searchParams.get("pgType") || "";
  const minRentParam = searchParams.get("minRent") || "";
  const maxRentParam = searchParams.get("maxRent") || "";
  const amenitiesParam = searchParams.get("amenities") || "";
  const sortByParam = searchParams.get("sortBy") || "createdAt";
  const sortOrderParam = (searchParams.get("sortOrder") as "asc" | "desc") || "desc";

  // Local search input state (for typing)
  const [searchInputValue, setSearchInputValue] = useState(searchParam);
  const [prevSearchParam, setPrevSearchParam] = useState(searchParam);
  if (prevSearchParam !== searchParam) {
    setPrevSearchParam(searchParam);
    setSearchInputValue(searchParam);
  }
  const isFirstMount = useRef(true);

  // Debounce search input to avoid spamming API on every keystroke
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    const timer = setTimeout(() => {
      const trimmed = searchInputValue.trim();
      if (trimmed !== searchParam) {
        const updated = new URLSearchParams(searchParams);
        if (trimmed) {
          updated.set("search", trimmed);
          updated.set("location", trimmed);
        } else {
          updated.delete("search");
          updated.delete("location");
        }
        updated.set("page", "1");
        setSearchParams(updated);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [searchInputValue, searchParam, searchParams, setSearchParams]);

  // Filter state structure
  const filters: FilterState = useMemo(
    () => ({
      location: locationParam || undefined,
      search: searchParam || undefined,
      city: cityParam || undefined,
      state: stateParam || undefined,
      pgType: pgTypeParam || undefined,
      minRent: minRentParam || undefined,
      maxRent: maxRentParam || undefined,
      amenities: amenitiesParam ? amenitiesParam.split(",").filter(Boolean) : undefined,
    }),
    [locationParam, searchParam, cityParam, stateParam, pgTypeParam, minRentParam, maxRentParam, amenitiesParam]
  );

  // Query payload for unified endpoint GET /api/pg/listings
  const queryParams = useMemo(
    () => ({
      location: locationParam || undefined,
      search: searchParam || undefined,
      city: cityParam || undefined,
      state: stateParam || undefined,
      pgType: pgTypeParam || undefined,
      minRent: minRentParam ? Number(minRentParam) : undefined,
      maxRent: maxRentParam ? Number(maxRentParam) : undefined,
      amenities: amenitiesParam || undefined,
      page,
      limit: 9,
      sortBy: sortByParam,
      sortOrder: sortOrderParam,
    }),
    [
      locationParam,
      searchParam,
      cityParam,
      stateParam,
      pgTypeParam,
      minRentParam,
      maxRentParam,
      amenitiesParam,
      page,
      sortByParam,
      sortOrderParam,
    ]
  );

  const { data, isLoading, isError, error, isFetching } = useGetPublicListingsQuery(queryParams);

  const pgs = data?.data?.pgs || [];
  const pagination = data?.data?.pagination;
  const total = pagination?.total ?? pgs.length;

  // Update URL helper
  const updateUrlParams = (newParams: Record<string, string | undefined>) => {
    const updated = new URLSearchParams(searchParams);
    Object.entries(newParams).forEach(([key, val]) => {
      if (val !== undefined && val !== "") {
        updated.set(key, val);
      } else {
        updated.delete(key);
      }
    });
    // Reset to page 1 on filter/sort change unless page is explicitly specified
    if (!newParams.page) {
      updated.set("page", "1");
    }
    setSearchParams(updated);
  };

  const handleFilterChange = (newFilters: FilterState) => {
    updateUrlParams({
      city: newFilters.city,
      state: newFilters.state,
      pgType: newFilters.pgType,
      minRent: newFilters.minRent,
      maxRent: newFilters.maxRent,
      amenities: newFilters.amenities?.join(","),
      page: "1",
    });
  };

  const handleResetFilters = () => {
    setSearchInputValue("");
    setSearchParams(new URLSearchParams());
  };

  const handleSearchSubmit = (explicitValue?: string) => {
    const val = (explicitValue !== undefined ? explicitValue : searchInputValue).trim();
    updateUrlParams({
      search: val || undefined,
      location: val || undefined,
      page: "1",
    });
  };

  const handleSortChange = (sortBy: string, sortOrder: "asc" | "desc") => {
    updateUrlParams({
      sortBy,
      sortOrder,
      page: "1",
    });
  };

  const handlePageChange = (newPage: number) => {
    updateUrlParams({ page: String(newPage) });
    document.getElementById("public-scroll-container")?.scrollTo({ top: 0, behavior: "smooth" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Helper to remove individual filter tag
  const handleRemoveFilterTag = (
    type: "search" | "city" | "state" | "pgType" | "budget" | "amenity",
    value?: string
  ) => {
    if (type === "search") {
      setSearchInputValue("");
      updateUrlParams({ search: undefined, location: undefined, page: "1" });
    } else if (type === "city") {
      updateUrlParams({ city: undefined, page: "1" });
    } else if (type === "state") {
      updateUrlParams({ state: undefined, page: "1" });
    } else if (type === "pgType") {
      updateUrlParams({ pgType: undefined, page: "1" });
    } else if (type === "budget") {
      updateUrlParams({ minRent: undefined, maxRent: undefined, page: "1" });
    } else if (type === "amenity" && value) {
      const current = filters.amenities || [];
      const updated = current.filter((a) => a !== value);
      updateUrlParams({
        amenities: updated.length > 0 ? updated.join(",") : undefined,
        page: "1",
      });
    }
  };

  const activeFiltersCount =
    (filters.city ? 1 : 0) +
    (filters.state ? 1 : 0) +
    (filters.pgType ? 1 : 0) +
    (filters.minRent || filters.maxRent ? 1 : 0) +
    (filters.amenities && filters.amenities.length > 0 ? filters.amenities.length : 0) +
    (searchParam ? 1 : 0);

  return (
    <div className="min-h-screen bg-[#FDFCF8] py-6 sm:py-8">
      <SeoHead
        title="Explore Verified PGs & Co-Living Spaces | Residoz"
        description="Browse verified Boys, Girls, and Co-Living PGs by city, locality, rent range, and amenities with real-time bed availability on Residoz."
        canonicalPath="/explore"
      />
      <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* 1. BREADCRUMB & HEADER SECTION */}
        <div className="space-y-3">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 text-xs text-gray-500">
            <Link
              to="/"
              className="hover:text-[#28513D] flex items-center gap-1 transition-colors font-medium"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            <span className="font-semibold text-gray-900">Explore PGs</span>
          </nav>

          {/* Heading and Dynamic Count Banner */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 tracking-tight font-display">
                Find Your Perfect PG
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">
                Discover comfortable and verified PG accommodations that feel like home.
              </p>
            </div>

            {/* Dynamic Results Count Pill */}
            {!isLoading && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs self-start md:self-auto">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs sm:text-sm font-bold text-gray-800">
                  {total} {total === 1 ? "Property Available" : "Properties Available"}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 2. SEARCH & SORT BAR */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Main Prominent Search Input with Autocomplete */}
          <PgSearchBar
            locationValue={searchInputValue}
            onLocationChange={setSearchInputValue}
            onSearchSubmit={handleSearchSubmit}
          />

          {/* Controls: Mobile Filter Trigger + Sort Dropdown */}
          <div className="flex items-stretch gap-2 w-full sm:w-auto">
            {/* Mobile Filter Button */}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden flex-1 sm:flex-none flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-2xl bg-white border border-[#D9DED7] text-xs font-bold text-gray-700 shadow-xs hover:bg-[#F5F1E8] transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#28513D]" />
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-[#28513D] text-white text-[11px] font-bold flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {/* Contract-Aligned Sort Dropdown */}
            <PgSortDropdown
              sortBy={sortByParam}
              sortOrder={sortOrderParam}
              onSortChange={handleSortChange}
            />
          </div>
        </div>

        {/* 3. ACTIVE FILTERS TAGS BAR */}
        {activeFiltersCount > 0 && (
          <div className="flex items-center gap-2 flex-wrap bg-[#F5F1E8] p-3 rounded-2xl border border-[#EFE8DF]">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider mr-1">
              Active Filters:
            </span>

            {searchParam && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-[#D9DED7] text-xs font-semibold text-gray-800 shadow-2xs">
                <span>"{searchParam}"</span>
                <button
                  type="button"
                  onClick={() => handleRemoveFilterTag("search")}
                  className="hover:text-rose-600 transition-colors cursor-pointer"
                  aria-label="Remove search filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}

            {filters.city && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-[#D9DED7] text-xs font-semibold text-gray-800 shadow-2xs">
                <span>City: {filters.city}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveFilterTag("city")}
                  className="hover:text-rose-600 transition-colors cursor-pointer"
                  aria-label="Remove city filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}

            {filters.pgType && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-[#D9DED7] text-xs font-semibold text-gray-800 shadow-2xs">
                <span>
                  Type:{" "}
                  {filters.pgType === "BOYS"
                    ? "Boys PG"
                    : filters.pgType === "GIRLS"
                    ? "Girls PG"
                    : "Co-Living"}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveFilterTag("pgType")}
                  className="hover:text-rose-600 transition-colors cursor-pointer"
                  aria-label="Remove PG type filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}

            {(filters.minRent || filters.maxRent) && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-[#D9DED7] text-xs font-semibold text-gray-800 shadow-2xs">
                <span>
                  Budget:{" "}
                  {filters.minRent && filters.maxRent
                    ? `₹${Number(filters.minRent).toLocaleString("en-IN")} - ₹${Number(filters.maxRent).toLocaleString("en-IN")}`
                    : filters.minRent
                    ? `> ₹${Number(filters.minRent).toLocaleString("en-IN")}`
                    : `< ₹${Number(filters.maxRent).toLocaleString("en-IN")}`}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveFilterTag("budget")}
                  className="hover:text-rose-600 transition-colors cursor-pointer"
                  aria-label="Remove budget filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}

            {filters.amenities?.map((amenity) => (
              <span
                key={amenity}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-[#D9DED7] text-xs font-semibold text-gray-800 shadow-2xs"
              >
                <span>{amenity}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveFilterTag("amenity", amenity)}
                  className="hover:text-rose-600 transition-colors cursor-pointer"
                  aria-label={`Remove ${amenity} filter`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}

            <button
              type="button"
              onClick={handleResetFilters}
              className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-[#28513D] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear All</span>
            </button>
          </div>
        )}

        {/* 4. MAIN CONTENT AREA: SIDEBAR (240px) + PROPERTY GRID */}
        <div className="flex gap-8 items-start">
          {/* Filter Sidebar (Desktop 240px Sticky Panel + Mobile Drawer) */}
          <PgFilterSidebar
            filters={filters}
            onFilterChange={handleFilterChange}
            onReset={handleResetFilters}
            isMobileOpen={mobileFilterOpen}
            onMobileClose={() => setMobileFilterOpen(false)}
            totalResultsCount={total}
          />

          {/* Right Area: Property Cards Grid */}
          <div className="flex-1 min-w-0 space-y-6">
            {/* Loading Skeleton */}
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="bg-white rounded-2xl border border-[#D9DED7] overflow-hidden animate-pulse space-y-4 p-4"
                  >
                    <div className="h-48 bg-gray-200 rounded-xl w-full" />
                    <div className="space-y-2">
                      <div className="h-5 bg-gray-200 rounded-md w-3/4" />
                      <div className="h-3 bg-gray-200 rounded-md w-1/2" />
                    </div>
                    <div className="h-10 bg-gray-100 rounded-xl" />
                    <div className="h-4 bg-gray-200 rounded-md w-2/3" />
                  </div>
                ))}
              </div>
            ) : isError ? (
              /* Error State */
              <div className="bg-white rounded-3xl border border-[#D9DED7] p-10 sm:p-12 text-center max-w-lg mx-auto shadow-xs space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center mx-auto text-rose-600">
                  <AlertCircle className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 font-display">
                    Unable to Load PG Listings
                  </h3>
                  <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto leading-relaxed">
                    {(error as any)?.data?.message ||
                      "A temporary error occurred while retrieving properties. Please verify your connection or try again."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset Filters & Retry</span>
                </button>
              </div>
            ) : pgs.length === 0 ? (
              /* Empty State */
              <div className="bg-white rounded-3xl border border-[#D9DED7] p-12 text-center max-w-md mx-auto shadow-xs space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex items-center justify-center mx-auto text-[#28513D]">
                  <Building2 className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 font-display">
                    No Matching PGs Found
                  </h3>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                    We couldn't find any accommodations matching your current search criteria. Try adjusting your filters or search location.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Clear All Filters</span>
                </button>
              </div>
            ) : (
              /* Property Listing Cards (3 per row on desktop) */
              <>
                <div
                  className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6 transition-opacity duration-200 ${
                    isFetching ? "opacity-60 pointer-events-none" : "opacity-100"
                  }`}
                >
                  {pgs.map((pg) => (
                    <PgCard key={pg._id || pg.id} pg={pg} />
                  ))}
                </div>

                {/* Pagination Controls */}
                <PgPagination
                  pagination={pagination}
                  onPageChange={handlePageChange}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExplorePage;
