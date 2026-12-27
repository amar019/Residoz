import React, { useEffect, useState, useCallback } from "react";
import { AlertCircle } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchEnquiriesThunk,
  fetchEnquiryDetailThunk,
  setFilterPropertyId,
  setFilterStatus,
  setFilterCategory,
  setFilterPriority,
  setFilterSearch,
  setPaginationPage,
  setPaginationLimit,
  resetFilters,
} from "../enquirySlice";
import { getPropertiesAPI } from "../../properties/propertyAPI";
import { useActiveProperty } from "../../../utils/useActiveProperty";
import type { Property } from "../../../types/property.types";
import type { Enquiry } from "../../../types/enquiry.types";
import {
  showToastSuccess,
  showToastError,
  showToastInfo,
} from "../../../lib/sweetalert";

import EnquiryHeader from "../components/EnquiryHeader";
import EnquiryFilterBar from "../components/EnquiryFilterBar";
import EnquiryCardGrid from "../components/EnquiryCardGrid";
import EnquiryTable from "../components/EnquiryTable";
import EnquiryPaginationBar from "../components/EnquiryPaginationBar";
import EnquiryDetailsModal from "../components/EnquiryDetailsModal";
import EnquiryChangeStatusModal from "../components/EnquiryChangeStatusModal";

export const EnquiryManagementPage: React.FC = () => {
  const dispatch = useAppDispatch();

  // Redux enquiry state
  const {
    enquiries,
    summary,
    pagination,
    filters,
    lastFetchedKey,
    lastFetchedAt,
    isLoading,
    error,
  } = useAppSelector((state) => state.enquiry);

  const { activePropertyId: globalActivePropertyId } = useActiveProperty();

  // Sync global top-navbar PG switcher into enquiries filter
  useEffect(() => {
    const desired = globalActivePropertyId || "ALL";
    if (filters.propertyId !== desired) {
      dispatch(setFilterPropertyId(desired));
    }
  }, [globalActivePropertyId, filters.propertyId, dispatch]);

  // View mode toggle: default is "cards" (Individual Compact Cards view), persisted in sessionStorage
  const [viewMode, setViewMode] = useState<"cards" | "list">(() => {
    return (
      (sessionStorage.getItem("residoz_enquiry_view_mode") as "cards" | "list") ||
      "cards"
    );
  });

  const handleViewModeChange = (mode: "cards" | "list") => {
    setViewMode(mode);
    sessionStorage.setItem("residoz_enquiry_view_mode", mode);
  };

  // Details Modal state (keeps admin on Enquiry Management page)
  const [selectedEnquiryId, setSelectedEnquiryId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Separate Change Status Modal state
  const [statusModalEnquiry, setStatusModalEnquiry] = useState<Enquiry | null>(null);

  // Properties list for dropdown filter
  const [properties, setProperties] = useState<Property[]>([]);
  const [isPropertiesLoading, setIsPropertiesLoading] = useState(false);

  // 1. Fetch properties catalog once on mount
  useEffect(() => {
    let isMounted = true;
    const loadProperties = async () => {
      setIsPropertiesLoading(true);
      try {
        const res = await getPropertiesAPI();
        if (isMounted && res.success && Array.isArray(res.data)) {
          setProperties(res.data);
        }
      } catch (err) {
        console.warn("Could not load properties catalog:", err);
      } finally {
        if (isMounted) setIsPropertiesLoading(false);
      }
    };

    loadProperties();
    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Fetch enquiries list whenever filters or pagination change (skipping if valid cache exists)
  const buildEnquiryQueryParams = useCallback(
    () => ({
      propertyId:
        filters.propertyId !== "ALL" ? filters.propertyId : undefined,
      status: filters.status !== "ALL" ? filters.status : undefined,
      category: filters.category !== "ALL" ? filters.category : undefined,
      priority: filters.priority !== "ALL" ? filters.priority : undefined,
      search: filters.search.trim() ? filters.search.trim() : undefined,
      page: filters.page,
      limit: filters.limit,
    }),
    [filters],
  );

  const loadEnquiries = useCallback(async () => {
    await dispatch(fetchEnquiriesThunk(buildEnquiryQueryParams()));
  }, [dispatch, buildEnquiryQueryParams]);

  useEffect(() => {
    const cacheKey = JSON.stringify(buildEnquiryQueryParams());
    const isFresh =
      lastFetchedKey === cacheKey &&
      lastFetchedAt !== null &&
      Date.now() - lastFetchedAt < 60_000;
    if (isFresh) return;

    loadEnquiries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadEnquiries]);

  // Refresh handler
  const handleRefresh = async () => {
    showToastInfo("Refreshing enquiries...");
    const result = await dispatch(
      fetchEnquiriesThunk({
        propertyId:
          filters.propertyId !== "ALL" ? filters.propertyId : undefined,
        status: filters.status !== "ALL" ? filters.status : undefined,
        category: filters.category !== "ALL" ? filters.category : undefined,
        priority: filters.priority !== "ALL" ? filters.priority : undefined,
        search: filters.search.trim() ? filters.search.trim() : undefined,
        page: filters.page,
        limit: filters.limit,
      }),
    );

    if (fetchEnquiriesThunk.fulfilled.match(result)) {
      showToastSuccess(
        `Enquiries refreshed (${result.payload.enquiries.length} loaded)`,
      );
    } else {
      showToastError(result.payload || "Failed to refresh enquiries");
    }
  };

  // Open Enquiry Details Modal directly on the current page
  const handleSelectEnquiry = (enquiry: Enquiry) => {
    setSelectedEnquiryId(enquiry._id);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedEnquiryId(null);
  };

  const hasActiveFilters =
    filters.propertyId !== "ALL" ||
    filters.status !== "ALL" ||
    filters.category !== "ALL" ||
    filters.priority !== "ALL" ||
    filters.search.trim().length > 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto min-h-screen">
      {/* 1. Page Header */}
      <EnquiryHeader
        totalCount={summary.total}
        properties={properties}
        selectedPropertyId={filters.propertyId}
        onPropertyChange={(pId) => dispatch(setFilterPropertyId(pId))}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
      />

      {/* API / Network Error Alert */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3 text-xs">
          <AlertCircle size={18} className="text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold">Error loading enquiries</p>
            <p className="mt-0.5 text-rose-700">{error}</p>
          </div>
          <button
            onClick={handleRefresh}
            className="px-3 py-1 bg-white border border-rose-300 rounded-lg text-rose-800 font-bold hover:bg-rose-100 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* 2. Search & Filter Bar */}
      <EnquiryFilterBar
        properties={properties}
        isPropertiesLoading={isPropertiesLoading}
        selectedPropertyId={filters.propertyId}
        selectedStatus={filters.status}
        selectedCategory={filters.category}
        selectedPriority={filters.priority}
        searchQuery={filters.search}
        onPropertyChange={(pId) => dispatch(setFilterPropertyId(pId))}
        onStatusChange={(st) => dispatch(setFilterStatus(st))}
        onCategoryChange={(cat) => dispatch(setFilterCategory(cat))}
        onPriorityChange={(pri) => dispatch(setFilterPriority(pri))}
        onSearchChange={(q) => dispatch(setFilterSearch(q))}
        onResetFilters={() => dispatch(resetFilters())}
        totalResults={pagination.total}
        hidePropertyFilter
      />

      {/* 4. Main View Content: Individual Compact Cards vs List Table */}
      {viewMode === "cards" ? (
        <EnquiryCardGrid
          enquiries={enquiries}
          isLoading={isLoading}
          onViewEnquiry={handleSelectEnquiry}
          onOpenChangeStatus={(enquiry) => setStatusModalEnquiry(enquiry)}
          onClearFilters={() => dispatch(resetFilters())}
          hasActiveFilters={hasActiveFilters}
        />
      ) : (
        <EnquiryTable
          enquiries={enquiries}
          isLoading={isLoading}
          onViewEnquiry={handleSelectEnquiry}
          onOpenChangeStatus={(enquiry) => setStatusModalEnquiry(enquiry)}
          onClearFilters={() => dispatch(resetFilters())}
          hasActiveFilters={hasActiveFilters}
        />
      )}

      {/* 5. Pagination Bar (consistent across both views) */}
      <EnquiryPaginationBar
        pagination={pagination}
        onPageChange={(page) => dispatch(setPaginationPage(page))}
        onLimitChange={(limit) => dispatch(setPaginationLimit(limit))}
        isLoading={isLoading}
      />

      {/* 6. Premium Enquiry Details Modal (Keeps admin on Enquiry Management Page) */}
      <EnquiryDetailsModal
        isOpen={isModalOpen}
        enquiryId={selectedEnquiryId}
        onClose={handleCloseModal}
        onEnquiryUpdated={loadEnquiries}
        onOpenChangeStatus={(enquiry) => setStatusModalEnquiry(enquiry)}
      />

      {/* 7. Dedicated Change Status Modal (Separate from Details) */}
      <EnquiryChangeStatusModal
        isOpen={!!statusModalEnquiry}
        enquiry={statusModalEnquiry}
        onClose={() => setStatusModalEnquiry(null)}
        onStatusUpdated={() => {
          loadEnquiries();
          // Also refresh detail modal if open
          if (selectedEnquiryId) {
            dispatch(fetchEnquiryDetailThunk(selectedEnquiryId));
          }
        }}
      />
    </div>
  );
};

export default EnquiryManagementPage;
