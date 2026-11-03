import React, { useState, useMemo } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  SlidersHorizontal,
  Building2,
  AlertCircle,
  Home,
  ChevronRight,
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

  // Filter state structure
  const filters: FilterState = useMemo(
    () => ({
      location: locationParam || undefined,
      city: cityParam || undefined,
      state: stateParam || undefined,
      pgType: pgTypeParam || undefined,
      minRent: minRentParam || undefined,
      maxRent: maxRentParam || undefined,
      amenities: amenitiesParam ? amenitiesParam.split(",") : undefined,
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

  return (
    <div className="min-h-screen bg-[#FAFAF8] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Breadcrumb & Title */}
        <div className="space-y-2">
          <nav className="flex items-center gap-2 text-xs text-gray-500">
            <Link to="/" className="hover:text-[#285F49] flex items-center gap-1">
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            <span className="font-semibold text-gray-800">Explore PGs</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight font-display">
                Paying Guest Accommodations
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                {isLoading ? "Searching properties..." : `${total} active properties available`}
              </p>
            </div>

            {/* Mobile Filter Trigger */}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E8E0D8] text-xs font-bold text-gray-800 shadow-2xs self-start"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#285F49]" />
              <span>Filters</span>
            </button>
          </div>
        </div>

        {/* Search & Sort Controls Bar */}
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

        {/* Main Content Layout (Sidebar + Results) */}
        <div className="flex items-start gap-8">
          {/* Filter Sidebar */}
          <PgFilterSidebar
            filters={filters}
            onFilterChange={handleFilterChange}
            onReset={handleResetFilters}
            isMobileOpen={mobileFilterOpen}
            onMobileClose={() => setMobileFilterOpen(false)}
          />

          {/* Listings Grid */}
          <div className="flex-1 w-full space-y-8">
            {isLoading || isFetching ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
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
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-10 text-center max-w-md mx-auto">
                <AlertCircle className="w-10 h-10 text-amber-600 mx-auto mb-3" />
                <h3 className="text-base font-bold text-amber-900">
                  Unable to load listings
                </h3>
                <p className="text-xs text-amber-700 mt-1">
                  {(error as any)?.data?.message || "Server temporarily unavailable."}
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#285F49]"
                >
                  Clear Filters & Retry
                </button>
              </div>
            ) : pgs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E8E0D8] p-12 text-center max-w-md mx-auto space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#F7EEE5] flex items-center justify-center mx-auto text-[#285F49]">
                  <Building2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">No PGs Matched</h3>
                  <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
                    We couldn't find any active listings matching your current filter criteria.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-5 py-2.5 rounded-xl bg-[#285F49] text-white text-xs font-bold hover:bg-[#1F4B39] transition-all shadow-xs"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {pgs.map((pg) => (
                    <PgCard key={pg._id} pg={pg} />
                  ))}
                </div>

                {/* Pagination */}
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
