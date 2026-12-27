import React, { useEffect, useState, useCallback, useMemo } from "react";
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
import EnquirySummaryCards from "../components/EnquirySummaryCards";
import EnquiryFilterBar from "../components/EnquiryFilterBar";
import EnquiryCardGrid from "../components/EnquiryCardGrid";
import EnquiryTable from "../components/EnquiryTable";
import EnquiryPaginationBar from "../components/EnquiryPaginationBar";
import EnquiryDetailsModal from "../components/EnquiryDetailsModal";
import EnquiryChangeStatusModal from "../components/EnquiryChangeStatusModal";

export const EnquiryManagementPage: React.FC = () => {
  const dispatch = useAppDispatch();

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

  const {
    activePropertyId: globalActivePropertyId,
    isAllProperties,
  } = useActiveProperty();

  // Sync global top-navbar PG switcher into enquiries filter
  useEffect(() => {
    const desired = globalActivePropertyId || "ALL";
    if (filters.propertyId !== desired) {
      dispatch(setFilterPropertyId(desired));
    }
  }, [globalActivePropertyId, filters.propertyId, dispatch]);

  // View mode toggle: default "cards", persisted in sessionStorage
  const [viewMode, setViewMode] = useState<"cards" | "list">(() => {
    return (
      (sessionStorage.getItem("residoz_enquiry_view_mode") as
        | "cards"
        | "list") || "cards"
    );
  });

  const handleViewModeChange = (mode: "cards" | "list") => {
    setViewMode(mode);
    sessionStorage.setItem("residoz_enquiry_view_mode", mode);
  };

  // Details & Status modals
  const [selectedEnquiryId, setSelectedEnquiryId] = useState<string | null>(
    null,
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusModalEnquiry, setStatusModalEnquiry] = useState<Enquiry | null>(
    null,
  );

  // Properties catalog for safe property name lookup (never show raw ObjectIds)
  const [properties, setProperties] = useState<Property[]>([]);

  useEffect(() => {
    let isMounted = true;
    const loadProperties = async () => {
      try {
        const res = await getPropertiesAPI();
        if (isMounted && res.success && Array.isArray(res.data)) {
          setProperties(res.data);
        }
      } catch (err) {
        console.warn("Could not load properties catalog:", err);
      }
    };

    loadProperties();
    return () => {
      isMounted = false;
    };
  }, []);

  const propertyNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of properties) {
      if (p._id && p.name) {
        map.set(String(p._id), p.name);
      }
    }
    return map;
  }, [properties]);

  // Build query params for backend request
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

  const handleRefresh = async () => {
    showToastInfo("Refreshing enquiries...");
    const result = await dispatch(
      fetchEnquiriesThunk(buildEnquiryQueryParams()),
    );

    if (fetchEnquiriesThunk.fulfilled.match(result)) {
      showToastSuccess(
        `Enquiries refreshed (${result.payload.enquiries.length} loaded)`,
      );
    } else {
      showToastError(result.payload || "Failed to refresh enquiries");
    }
  };

  const handleSelectEnquiry = (enquiry: Enquiry) => {
    setSelectedEnquiryId(enquiry._id);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedEnquiryId(null);
  };

  // Global PG selection is excluded from local filter checks & reset
  const hasActiveFilters =
    filters.status !== "ALL" ||
    filters.category !== "ALL" ||
    filters.priority !== "ALL" ||
    filters.search.trim().length > 0;

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* 1. Compact Header */}
      <EnquiryHeader
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
      />

      {/* API / Network Error Banner */}
      {error && (
        <div className="px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle size={16} className="text-rose-600 shrink-0" />
            <span className="font-medium truncate">
              Error loading enquiries: {error}
            </span>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="px-3 py-1 bg-white border border-rose-300 rounded-lg text-rose-800 font-bold hover:bg-rose-100 transition cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* 2. Clickable KPI Summary Strip */}
      <EnquirySummaryCards
        summary={summary}
        selectedStatus={filters.status}
        onSelectStatus={(st) => dispatch(setFilterStatus(st))}
        isLoading={isLoading && enquiries.length === 0}
      />

      {/* 3. Compact Search & Filter Bar */}
      <EnquiryFilterBar
        selectedStatus={filters.status}
        selectedCategory={filters.category}
        selectedPriority={filters.priority}
        searchQuery={filters.search}
        onStatusChange={(st) => dispatch(setFilterStatus(st))}
        onCategoryChange={(cat) => dispatch(setFilterCategory(cat))}
        onPriorityChange={(pri) => dispatch(setFilterPriority(pri))}
        onSearchChange={(q) => dispatch(setFilterSearch(q))}
        onResetFilters={() => dispatch(resetFilters())}
      />

      {/* 4. Main Content: 3-Column Cards Grid or Clean 6-Column Table */}
      {viewMode === "cards" ? (
        <EnquiryCardGrid
          enquiries={enquiries}
          propertyNameMap={propertyNameMap}
          showPropertyName={isAllProperties}
          isLoading={isLoading}
          onViewEnquiry={handleSelectEnquiry}
          onOpenChangeStatus={(enquiry) => setStatusModalEnquiry(enquiry)}
          onClearFilters={() => dispatch(resetFilters())}
          hasActiveFilters={hasActiveFilters}
        />
      ) : (
        <EnquiryTable
          enquiries={enquiries}
          propertyNameMap={propertyNameMap}
          showPropertyName={isAllProperties}
          isLoading={isLoading}
          onViewEnquiry={handleSelectEnquiry}
          onOpenChangeStatus={(enquiry) => setStatusModalEnquiry(enquiry)}
          onClearFilters={() => dispatch(resetFilters())}
          hasActiveFilters={hasActiveFilters}
        />
      )}

      {/* 5. Pagination Bar */}
      <EnquiryPaginationBar
        pagination={pagination}
        onPageChange={(page) => dispatch(setPaginationPage(page))}
        onLimitChange={(limit) => dispatch(setPaginationLimit(limit))}
        isLoading={isLoading}
      />

      {/* 6. Enquiry Details Modal */}
      <EnquiryDetailsModal
        isOpen={isModalOpen}
        enquiryId={selectedEnquiryId}
        onClose={handleCloseModal}
        onEnquiryUpdated={loadEnquiries}
        onOpenChangeStatus={(enquiry) => setStatusModalEnquiry(enquiry)}
      />

      {/* 7. Change Status Modal */}
      <EnquiryChangeStatusModal
        isOpen={!!statusModalEnquiry}
        enquiry={statusModalEnquiry}
        onClose={() => setStatusModalEnquiry(null)}
        onStatusUpdated={() => {
          loadEnquiries();
          if (selectedEnquiryId) {
            dispatch(fetchEnquiryDetailThunk(selectedEnquiryId));
          }
        }}
      />
    </div>
  );
};

export default EnquiryManagementPage;
