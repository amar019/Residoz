import React, { useEffect, useState, useCallback } from "react";
import {
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchEnquiriesThunk,
  fetchEnquiryDetailThunk,
  respondToEnquiryThunk,
  updateEnquiryStatusThunk,
  setFilterPropertyId,
  setFilterStatus,
  setFilterCategory,
  setFilterPriority,
  setFilterSearch,
  setPaginationPage,
  setPaginationLimit,
  resetFilters,
  setSelectedEnquiry,
} from "../enquirySlice";
import { getPropertiesAPI } from "../../properties/propertyAPI";
import type { Property } from "../../../types/property.types";
import type {
  Enquiry,
  EnquiryResponsePayload,
  EnquiryStatusUpdatePayload,
} from "../../../types/enquiry.types";
import {
  showToastSuccess,
  showToastError,
  showToastInfo,
} from "../../../lib/sweetalert";

import EnquirySummaryCards from "../components/EnquirySummaryCards";
import EnquiryFilterBar from "../components/EnquiryFilterBar";
import EnquiryTable from "../components/EnquiryTable";
import EnquiryPaginationBar from "../components/EnquiryPaginationBar";
import EnquiryDetailDrawer from "../components/EnquiryDetailDrawer";

export const EnquiryManagementPage: React.FC = () => {
  const dispatch = useAppDispatch();

  // Redux state
  const {
    enquiries,
    selectedEnquiry,
    summary,
    pagination,
    filters,
    isLoading,
    isDetailLoading,
    isSubmittingResponse,
    isUpdatingStatus,
    error,
  } = useAppSelector((state) => state.enquiry);

  // Properties list for dropdown filter
  const [properties, setProperties] = useState<Property[]>([]);
  const [isPropertiesLoading, setIsPropertiesLoading] = useState(false);

  // Drawer open state and selected enquiry ID
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeEnquiryId, setActiveEnquiryId] = useState<string | null>(null);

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
        console.warn("Could not load properties catalog for filter:", err);
      } finally {
        if (isMounted) setIsPropertiesLoading(false);
      }
    };

    loadProperties();
    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Fetch enquiries list whenever filters or pagination change
  const loadEnquiries = useCallback(async () => {
    await dispatch(
      fetchEnquiriesThunk({
        propertyId: filters.propertyId !== "ALL" ? filters.propertyId : undefined,
        status: filters.status !== "ALL" ? filters.status : undefined,
        category: filters.category !== "ALL" ? filters.category : undefined,
        priority: filters.priority !== "ALL" ? filters.priority : undefined,
        search: filters.search.trim() ? filters.search.trim() : undefined,
        page: filters.page,
        limit: filters.limit,
      }),
    );
  }, [dispatch, filters]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  // Refresh handler
  const handleRefresh = async () => {
    showToastInfo("Refreshing enquiries...");
    const result = await dispatch(
      fetchEnquiriesThunk({
        propertyId: filters.propertyId !== "ALL" ? filters.propertyId : undefined,
        status: filters.status !== "ALL" ? filters.status : undefined,
        category: filters.category !== "ALL" ? filters.category : undefined,
        priority: filters.priority !== "ALL" ? filters.priority : undefined,
        search: filters.search.trim() ? filters.search.trim() : undefined,
        page: filters.page,
        limit: filters.limit,
      }),
    );

    if (fetchEnquiriesThunk.fulfilled.match(result)) {
      showToastSuccess(`Enquiries refreshed (${result.payload.enquiries.length} loaded)`);
    } else {
      showToastError(result.payload || "Failed to refresh enquiries");
    }
  };

  // Open Enquiry Detail
  const handleViewEnquiry = async (enquiry: Enquiry) => {
    setActiveEnquiryId(enquiry._id);
    setIsDrawerOpen(true);
    dispatch(setSelectedEnquiry(enquiry));
    // Fetch fresh detail from backend
    dispatch(fetchEnquiryDetailThunk(enquiry._id));
  };

  // Refresh Single Enquiry Detail
  const handleRefreshDetail = (id: string) => {
    dispatch(fetchEnquiryDetailThunk(id));
  };

  // Close Detail Drawer
  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
    setActiveEnquiryId(null);
    dispatch(setSelectedEnquiry(null));
  };

  // Handle Official Response Submission
  const handleSubmitResponse = async (
    enquiryId: string,
    payload: EnquiryResponsePayload,
  ): Promise<boolean> => {
    const result = await dispatch(
      respondToEnquiryThunk({
        enquiryId,
        payload,
      }),
    );

    if (respondToEnquiryThunk.fulfilled.match(result)) {
      // Refresh list to update status and summary counts
      loadEnquiries();
      return true;
    } else {
      showToastError(result.payload || "Failed to submit response");
      return false;
    }
  };

  // Handle Status Update
  const handleUpdateStatus = async (
    enquiryId: string,
    payload: EnquiryStatusUpdatePayload,
  ): Promise<boolean> => {
    const result = await dispatch(
      updateEnquiryStatusThunk({
        enquiryId,
        payload,
      }),
    );

    if (updateEnquiryStatusThunk.fulfilled.match(result)) {
      // Refresh list to update status and summary counts
      loadEnquiries();
      return true;
    } else {
      showToastError(result.payload || "Failed to update status");
      return false;
    }
  };

  const hasActiveFilters =
    filters.propertyId !== "ALL" ||
    filters.status !== "ALL" ||
    filters.category !== "ALL" ||
    filters.priority !== "ALL" ||
    filters.search.trim().length > 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* A. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Enquiry Management
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8]">
              {summary.total.toLocaleString()} total
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage resident complaints, maintenance requests, and other enquiries.
          </p>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border border-[#E8E0D8] bg-white hover:bg-[#FAF7F2] text-slate-700 text-xs font-bold shadow-2xs transition cursor-pointer disabled:opacity-50"
            title="Refresh list"
          >
            <RefreshCw
              size={14}
              className={isLoading ? "animate-spin text-[#285F49]" : "text-slate-500"}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Network / API Error Alert Banner */}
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

      {/* B. Summary Cards */}
      <EnquirySummaryCards
        summary={summary}
        selectedStatus={filters.status}
        onSelectStatus={(status) => dispatch(setFilterStatus(status))}
        isLoading={isLoading}
      />

      {/* D. Filter & Keyword Search Bar */}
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
      />

      {/* C. Enquiry List Table */}
      <EnquiryTable
        enquiries={enquiries}
        isLoading={isLoading}
        onViewEnquiry={handleViewEnquiry}
        onClearFilters={() => dispatch(resetFilters())}
        hasActiveFilters={hasActiveFilters}
      />

      {/* E. Pagination Controls */}
      <EnquiryPaginationBar
        pagination={pagination}
        onPageChange={(page) => dispatch(setPaginationPage(page))}
        onLimitChange={(limit) => dispatch(setPaginationLimit(limit))}
        isLoading={isLoading}
      />

      {/* 4 & 5 & 6. Enquiry Details Drawer & Action Forms */}
      <EnquiryDetailDrawer
        enquiryId={activeEnquiryId}
        enquiry={selectedEnquiry}
        isOpen={isDrawerOpen}
        isLoading={isDetailLoading}
        isSubmittingResponse={isSubmittingResponse}
        isUpdatingStatus={isUpdatingStatus}
        onClose={handleCloseDrawer}
        onRefreshDetail={handleRefreshDetail}
        onSubmitResponse={handleSubmitResponse}
        onUpdateStatus={handleUpdateStatus}
      />
    </div>
  );
};

export default EnquiryManagementPage;
