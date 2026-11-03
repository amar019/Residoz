import React, { useState, useMemo } from "react";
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

export const ExplorePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Extract query parameters from URL
  const page = parseInt(searchParams.get("page") || "1", 10);
  const locationParam = searchParams.get("location") || "";
  const cityParam = searchParams.get("city") || "";
  const stateParam = searchParams.get("state") || "";
  const pgTypeParam = searchParams.get("pgType") || "";
  const minRentParam = searchParams.get("minRent") || "";
  const maxRentParam = searchParams.get("maxRent") || "";
  const amenitiesParam = searchParams.get("amenities") || "";
  const sortByParam = searchParams.get("sortBy") || "createdAt";
  const sortOrderParam = (searchParams.get("sortOrder") as "asc" | "desc") || "desc";

  // Local search input state (before submit)
  const [searchInputValue, setSearchInputValue] = useState(locationParam);

  // Sync searchInputValue if locationParam changes externally (e.g. browser back/forward)
  React.useEffect(() => {
    setSearchInputValue(locationParam);
  }, [locationParam]);

  // Filter state structure
  const filters: FilterState = useMemo(
    () => ({
      location: locationParam || undefined,
      city: cityParam || undefined,
      state: stateParam || undefined,
      pgType: pgTypeParam || undefined,
      minRent: minRentParam || undefined,
      maxRent: maxRentParam || undefined,
      amenities: amenitiesParam ? amenitiesParam.split(",").filter(Boolean) : undefined,
    }),
    [locationParam, cityParam, stateParam, pgTypeParam, minRentParam, maxRentParam, amenitiesParam]
  );

  // Query payload for RTK Query
  const queryParams = useMemo(
    () => ({
      location: locationParam || undefined,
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
  const total = pagination?.total || 0;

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
    // Reset to page 1 on filter/sort change unless page is specifically passed
    if (!newParams.page) {
      updated.set("page", "1");
    }
    setSearchParams(updated);
  };

  const handleFilterChange = (newFilters: FilterState) => {
    updateUrlParams({
      city: newFilters.city,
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

  const handleSearchSubmit = () => {
    updateUrlParams({
      location: searchInputValue.trim() || undefined,
      page: "1",
    });
  };

  const handleSortChange = (sortBy: string, sortOrder: "asc" | "desc") => {
    updateUrlParams({
      sortBy,
      sortOrder,
    });
  };

  const handlePageChange = (newPage: number) => {
    updateUrlParams({ page: String(newPage) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Helper to remove individual filter tag
  const handleRemoveFilterTag = (type: "location" | "city" | "pgType" | "budget" | "amenity", value?: string) => {
    if (type === "location") {
      setSearchInputValue("");
      updateUrlParams({ location: undefined, page: "1" });
    } else if (type === "city") {
      updateUrlParams({ city: undefined, page: "1" });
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
    (filters.pgType ? 1 : 0) +
    (filters.minRent || filters.maxRent ? 1 : 0) +
    (filters.amenities && filters.amenities.length > 0 ? filters.amenities.length : 0) +
    (locationParam ? 1 : 0);

  return (
    <div className="min-h-screen bg-[#FAFAF8] py-6 sm:py-8">
      <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* 1. BREADCRUMB & HEADER SECTION */}
        <div className="space-y-3">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 text-xs text-gray-500">
            <Link
              to="/"
              className="hover:text-[#285F49] flex items-center gap-1 transition-colors font-medium"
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

            <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
              {/* Dynamic properties count badge */}
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#E7EEE8] text-[#285F49] border border-[#285F49]/20 shadow-2xs">
                <Building2 className="w-3.5 h-3.5" />
                <span>
                  {isLoading
                    ? "Searching..."
                    : `${total} ${total === 1 ? "Property" : "Properties"} Available`}
                </span>
              </span>

              {/* Mobile Filter Trigger Button */}
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#E8E0D8] text-xs font-bold text-gray-800 shadow-2xs hover:bg-[#FAF8F5] transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#285F49]" />
                <span>Filters</span>
                {activeFiltersCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-[#285F49] text-white text-[10px] font-bold flex items-center justify-center ml-0.5">
                    {activeFiltersCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* 2. SEARCH & SORT CONTROLS TOOLBAR */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <PgSearchBar
            locationValue={searchInputValue}
            onLocationChange={setSearchInputValue}
            onSearchSubmit={handleSearchSubmit}
          />
          <PgSortDropdown
            sortBy={sortByParam}
            sortOrder={sortOrderParam}
            onSortChange={handleSortChange}
          />
        </div>

        {/* Active Applied Filter Chips (If any filters applied) */}
        {activeFiltersCount > 0 && (
          <div className="flex items-center gap-2 flex-wrap pt-1">
            <span className="text-xs font-semibold text-gray-500">Active Filters:</span>

            {locationParam && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white border border-[#E8E0D8] text-gray-800 shadow-2xs">
                <span>Keyword: {locationParam}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveFilterTag("location")}
                  className="hover:text-rose-600 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}

            {filters.city && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white border border-[#E8E0D8] text-gray-800 shadow-2xs">
                <span>City: {filters.city}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveFilterTag("city")}
                  className="hover:text-rose-600 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}

            {filters.pgType && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white border border-[#E8E0D8] text-gray-800 shadow-2xs">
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
                  className="hover:text-rose-600 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}

            {(filters.minRent || filters.maxRent) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white border border-[#E8E0D8] text-gray-800 shadow-2xs">
                <span>
                  Budget: ₹{filters.minRent || "0"} - ₹{filters.maxRent || "Any"}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveFilterTag("budget")}
                  className="hover:text-rose-600 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}

            {filters.amenities?.map((amenity) => (
              <span
                key={amenity}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white border border-[#E8E0D8] text-gray-800 shadow-2xs"
              >
                <span>{amenity}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveFilterTag("amenity", amenity)}
                  className="hover:text-rose-600 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}

            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#285F49] hover:underline ml-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear All</span>
            </button>
          </div>
        )}

        {/* 3. MAIN CONTENT LAYOUT (Sidebar + Property Grid) */}
        <div className="flex items-start gap-6 lg:gap-8">
          {/* Desktop Filter Sidebar (220-240px wide) */}
          <PgFilterSidebar
            filters={filters}
            onFilterChange={handleFilterChange}
            onReset={handleResetFilters}
            isMobileOpen={mobileFilterOpen}
            onMobileClose={() => setMobileFilterOpen(false)}
            totalResultsCount={total}
          />

          {/* Listings Results Area */}
          <div className="flex-1 min-w-0 space-y-8">
            {isLoading || isFetching ? (
              /* Loading Skeletons matching exact card structure */
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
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
            ) : isError ? (
              /* Error State */
              <div className="bg-white border border-[#E8E0D8] rounded-2xl p-10 text-center max-w-md mx-auto shadow-xs space-y-4">
                <div className="w-14 h-14 rounded-full bg-amber-50 flex items-center justify-center mx-auto text-amber-600">
                  <AlertCircle className="w-8 h-8" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 font-display">
                    Unable to load listings
                  </h2>
                  <p className="text-xs text-gray-500 mt-1">
                    {(error as any)?.data?.message ||
                      "A temporary network issue occurred while loading properties."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#285F49] hover:bg-[#1F4B39] transition-colors shadow-xs"
                >
                  Clear Filters & Retry
                </button>
              </div>
            ) : pgs.length === 0 ? (
              /* Empty State */
              <div className="bg-white rounded-2xl border border-[#E8E0D8] p-10 sm:p-14 text-center max-w-md mx-auto space-y-4 shadow-xs">
                <div className="w-16 h-16 rounded-full bg-[#FAF5EE] flex items-center justify-center mx-auto text-[#285F49]">
                  <Building2 className="w-8 h-8" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 font-display">
                    No PGs Found
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-1 max-w-xs mx-auto leading-relaxed">
                    We couldn't find any properties matching your current filters. Try relaxing your budget or clearing filters.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-5 py-2.5 rounded-xl bg-[#285F49] hover:bg-[#1F4B39] text-white text-xs sm:text-sm font-bold transition-all shadow-xs"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              /* Property Listing Grid */
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {pgs.map((pg) => (
                    <PgCard key={pg._id} pg={pg} />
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
