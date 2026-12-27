import React, { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Plus,
  RefreshCw,
  Search,
  LayoutGrid,
  Table as TableIcon,
  CheckCircle,
  AlertCircle,
  X,
  BarChart3,
  Edit3,
  Trash2,
  Eye,
  Power,
  ChevronDown,
  MoreVertical,
  Layers,
  BedDouble,
  CheckCircle2,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import { useActiveProperty } from "../../../utils/useActiveProperty";
import { getPropertyCode } from "../propertyUtils";
import {
  fetchPropertiesThunk,
  createPropertyThunk,
  updatePropertyStatusThunk,
  deletePropertyThunk,
  setStatusFilter,
  setPgTypeFilter,
  setSearchQuery,
  setViewMode,
  clearPropertyMessages,
} from "../propertySlice";
import type {
  Property,
  CreatePropertyDTO,
  PropertyStatus,
  PGType,
} from "../../../types/property.types";
import {
  showToastSuccess,
  showToastError,
  showToastInfo,
  showErrorAlert,
  showConfirmDialog,
} from "../../../lib/sweetalert";

import PropertyCard from "../components/PropertyCard";
import CreatePropertyModal from "../components/CreatePropertyModal";
import PropertyDashboardModal from "../components/PropertyDashboardModal";
import DeletePropertyModal from "../components/DeletePropertyModal";

const PG_TYPE_TABLE_BADGE: Record<string, string> = {
  BOYS: "bg-sky-50 text-sky-700 border-sky-200",
  GIRLS: "bg-rose-50 text-rose-700 border-rose-200",
  CO_ED: "bg-[#F4F0FA] text-[#5B4578] border-[#DFD6EC]",
};

const PG_TYPE_TABLE_LABEL: Record<string, string> = {
  BOYS: "Boys",
  GIRLS: "Girls",
  CO_ED: "Co-Ed",
};

export const PropertiesPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { activePropertyId, setActivePropertyId } = useActiveProperty();
  const {
    properties,
    statusFilter,
    pgTypeFilter,
    searchQuery,
    viewMode,
    lastFetchedKey,
    lastFetchedAt,
    isLoading,
    isSubmitting,
    error,
    successMessage,
  } = useAppSelector((state) => state.property);

  // Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDashboardModalOpen, setIsDashboardModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Active Selected Property for Modals
  const [activeProperty, setActiveProperty] = useState<Property | null>(null);
  const [togglingStatusId, setTogglingStatusId] = useState<string | null>(null);

  // Table row three-dot menu state
  const [openTableMenuId, setOpenTableMenuId] = useState<string | null>(null);
  const tableMenuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openTableMenuId) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        tableMenuContainerRef.current &&
        !tableMenuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenTableMenuId(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenTableMenuId(null);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openTableMenuId]);

  // Load properties on mount and whenever filters change (skipping if valid cached data exists)
  useEffect(() => {
    const cacheKey = `${statusFilter}::${pgTypeFilter}`;
    const isFresh =
      lastFetchedKey === cacheKey &&
      lastFetchedAt !== null &&
      Date.now() - lastFetchedAt < 60_000;
    if (isFresh) return;

    dispatch(
      fetchPropertiesThunk({
        status: statusFilter,
        pgType: pgTypeFilter,
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, statusFilter, pgTypeFilter]);

  // Auto-dismiss success message after 4s
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        dispatch(clearPropertyMessages());
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [successMessage, dispatch]);

  const handleRefresh = async () => {
    showToastInfo("Refreshing properties catalog...");
    const result = await dispatch(
      fetchPropertiesThunk({
        status: statusFilter,
        pgType: pgTypeFilter,
      }),
    );
    if (fetchPropertiesThunk.fulfilled.match(result)) {
      showToastSuccess(
        `Properties updated (${result.payload.length} properties loaded)`,
      );
    } else {
      showToastError(
        (result.payload as string) || "Failed to refresh properties",
      );
    }
  };

  // Filter properties client-side by text search query
  const filteredProperties = useMemo(() => {
    if (!searchQuery.trim()) return properties;
    const query = searchQuery.toLowerCase();
    return properties.filter((p) => {
      const matchName = p.name.toLowerCase().includes(query);
      const matchCity = p.address?.city?.toLowerCase().includes(query);
      const matchStreet = p.address?.street?.toLowerCase().includes(query);
      const matchPhone = p.contact?.phone?.toLowerCase().includes(query);
      const matchCode = getPropertyCode(p).toLowerCase().includes(query);
      return matchName || matchCity || matchStreet || matchPhone || matchCode;
    });
  }, [properties, searchQuery]);

  // Portfolio summary stats from actual backend responses
  const stats = useMemo(() => {
    const total = properties.length;
    const active = properties.filter((p) => p.status === "ACTIVE").length;
    const inactive = Math.max(0, total - active);
    const boys = properties.filter((p) => p.pgType === "BOYS").length;
    const girls = properties.filter((p) => p.pgType === "GIRLS").length;
    const coed = properties.filter((p) => p.pgType === "CO_ED").length;
    const totalBeds = properties.reduce(
      (acc, curr) => acc + (curr.totalBeds ?? curr.bedsCount ?? 0),
      0,
    );
    const occupiedBeds = properties.reduce(
      (acc, curr) => acc + (curr.occupiedBeds ?? 0),
      0,
    );
    const occupancyPct =
      totalBeds > 0
        ? Math.min(100, Math.round((occupiedBeds / totalBeds) * 100))
        : 0;
    return {
      total,
      active,
      inactive,
      boys,
      girls,
      coed,
      totalBeds,
      occupiedBeds,
      occupancyPct,
    };
  }, [properties]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() || statusFilter !== "ALL" || pgTypeFilter !== "ALL",
  );

  const handleResetFilters = () => {
    dispatch(setSearchQuery(""));
    dispatch(setStatusFilter("ALL"));
    dispatch(setPgTypeFilter("ALL"));
  };

  // Switch active PG globally & open Buildings & Floors scoped to that property
  const handleOpenStructure = (property: Property) => {
    if (String(activePropertyId) !== String(property._id)) {
      setActivePropertyId(property._id);
    }
    navigate(`/buildings-floors?propertyId=${property._id}`);
  };

  // Modal Launchers
  const handleOpenCreateModal = () => {
    setIsCreateModalOpen(true);
  };

  const handleOpenEditModal = (property: Property) => {
    navigate(`/properties/${property._id}/edit`);
  };

  const handleOpenDashboardModal = (property: Property) => {
    setActiveProperty(property);
    setIsDashboardModalOpen(true);
  };

  const handleOpenDetailModal = (property: Property) => {
    navigate(`/properties/${property._id}`);
  };

  const handleOpenDeleteModal = async (property: Property) => {
    const confirmed = await showConfirmDialog({
      title: "Delete Property?",
      text: `Are you sure you want to permanently delete "${property.name}"? This will clean up all associated room allocations and Cloudinary photos.`,
      confirmButtonText: "Yes, Delete Property",
      cancelButtonText: "Cancel",
      isDestructive: true,
    });

    if (!confirmed) return;

    const result = await dispatch(deletePropertyThunk(property._id));
    if (deletePropertyThunk.fulfilled.match(result)) {
      showToastSuccess(`Property "${property.name}" deleted.`);
    } else {
      showErrorAlert(
        "Delete Failed",
        (result.payload as string) ||
          "Could not delete property. Please try again.",
      );
    }
  };

  // Action Handlers
  const handleCreateProperty = async (
    data: CreatePropertyDTO,
  ): Promise<Property | null> => {
    const result = await dispatch(createPropertyThunk(data));
    if (createPropertyThunk.fulfilled.match(result)) {
      const created = result.payload;
      const code = created.code || created.propertyCode || "";
      showToastSuccess(
        `Property "${created.name}" created! ${code ? `Code: ${code}` : ""}`,
      );
      return created;
    } else {
      const payload = result.payload;
      const errorMsg =
        typeof payload === "string"
          ? payload
          : payload?.message || "Failed to create property";
      showErrorAlert("Creation Failed", errorMsg);
      if (
        payload &&
        typeof payload === "object" &&
        payload.fieldErrors &&
        Object.keys(payload.fieldErrors).length > 0
      ) {
        const customErr = new Error(errorMsg) as any;
        customErr.fieldErrors = payload.fieldErrors;
        throw customErr;
      }
      return null;
    }
  };

  const handleToggleStatus = async (property: Property) => {
    const newStatus: PropertyStatus =
      property.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const confirmed = await showConfirmDialog({
      title: `Change Status to ${newStatus}?`,
      text: `Are you sure you want to set "${property.name}" to ${newStatus}?`,
      confirmButtonText: `Yes, Set to ${newStatus}`,
      isDestructive: newStatus === "INACTIVE",
    });

    if (!confirmed) return;

    setTogglingStatusId(property._id);
    try {
      const result = await dispatch(
        updatePropertyStatusThunk({
          propertyId: property._id,
          status: newStatus,
        }),
      );
      if (updatePropertyStatusThunk.fulfilled.match(result)) {
        showToastSuccess(`Status updated to ${newStatus}`);
      } else {
        showToastError((result.payload as string) || "Failed to change status");
      }
    } catch {
      showToastError("An error occurred while updating status");
    } finally {
      setTogglingStatusId(null);
    }
  };

  const handleDeleteProperty = async (propertyId: string): Promise<boolean> => {
    const result = await dispatch(deletePropertyThunk(propertyId));
    if (deletePropertyThunk.fulfilled.match(result)) {
      showToastSuccess("Property deleted successfully.");
      return true;
    } else {
      showErrorAlert(
        "Delete Failed",
        (result.payload as string) || "Could not delete property.",
      );
      return false;
    }
  };

  const typeSummaryParts = [
    stats.boys > 0 ? `${stats.boys} Boys` : null,
    stats.girls > 0 ? `${stats.girls} Girls` : null,
    stats.coed > 0 ? `${stats.coed} Co-Ed` : null,
  ].filter(Boolean) as string[];

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* 1. Compact Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#164E35] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Building2 size={20} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#17251D] tracking-tight leading-tight">
              Properties
            </h1>
            <p className="text-xs text-[#5C6B62]">
              Manage PG properties, codes, and occupancy
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateModal}
          className="h-10 px-4.5 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm shadow-[#164E35]/20 transition cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus size={15} />
          <span>Add Property</span>
        </button>
      </header>

      {/* 2. Notification Banners */}
      {successMessage && (
        <div className="px-4 py-3 rounded-2xl bg-[#EEF4F1] border border-[#C5DCCE] text-[#28513D] text-xs flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle size={15} className="text-[#28513D] shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => dispatch(clearPropertyMessages())}
            className="p-1 text-[#28513D] hover:text-[#19382A] cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {error && (
        <div className="px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle size={15} className="text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => dispatch(clearPropertyMessages())}
            className="p-1 text-rose-600 hover:text-rose-800 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 3. Summary KPI Strip (3 Balanced Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-[#DCE5DF] px-4 py-3.5 flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EEF5F0] text-[#1E6042] border border-[#D8E7DD] flex items-center justify-center shrink-0">
              <Building2 size={18} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6B62]">
                Total Properties
              </p>
              <p className="text-xl font-black text-[#17251D] leading-tight tabular-nums">
                {stats.total}
              </p>
            </div>
          </div>
          {typeSummaryParts.length > 0 && (
            <span className="text-[10.5px] font-semibold text-[#4C5C53] bg-[#F4F7F5] border border-[#DCE5DF] px-2.5 py-0.5 rounded-full whitespace-nowrap">
              {typeSummaryParts.join(" · ")}
            </span>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE5DF] px-4 py-3.5 flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EEF5F0] text-[#1E6042] border border-[#D8E7DD] flex items-center justify-center shrink-0">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6B62]">
                Active
              </p>
              <p className="text-xl font-black text-[#17251D] leading-tight tabular-nums">
                {stats.active}
              </p>
            </div>
          </div>
          {stats.inactive > 0 && (
            <span className="text-[10.5px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full whitespace-nowrap tabular-nums">
              {stats.inactive} Inactive
            </span>
          )}
        </div>

        <div className="bg-[#F2FBF5] rounded-2xl border border-[#CBEAD6] px-4 py-3.5 flex flex-col justify-center gap-2 shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#DAF3E3] text-[#1E6042] border border-[#BCE5CC] flex items-center justify-center shrink-0">
                <BedDouble size={18} />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2F6A4A]">
                  Total Beds
                </p>
                <p className="text-xl font-black text-[#17251D] leading-tight tabular-nums">
                  {stats.totalBeds}
                </p>
              </div>
            </div>
            <span className="text-[10.5px] font-bold text-[#1E6042] bg-white/85 border border-[#BCE5CC] px-2.5 py-0.5 rounded-full whitespace-nowrap tabular-nums">
              {stats.occupiedBeds} occ · {stats.occupancyPct}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#DCEFE3] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#28513D] transition-all duration-300"
              style={{ width: `${stats.occupancyPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 4. Compact Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-[#DCE5DF] p-3 shadow-[0_1px_2px_rgba(23,37,29,0.03)] flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="relative flex-1">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C8A81] pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search by name, code, city, or phone..."
            value={searchQuery}
            onChange={(e) => dispatch(setSearchQuery(e.target.value))}
            className="w-full h-9 pl-8.5 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] focus:bg-white text-xs text-[#17251D] placeholder:text-[#7C8A81] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => dispatch(setSearchQuery(""))}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Status Select */}
          <div className="relative w-36">
            <select
              aria-label="Filter by Status"
              value={statusFilter}
              onChange={(e) =>
                dispatch(setStatusFilter(e.target.value as PropertyStatus | "ALL"))
              }
              className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            <ChevronDown
              size={14}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
            />
          </div>

          {/* PG Type Select */}
          <div className="relative w-36">
            <select
              aria-label="Filter by PG Type"
              value={pgTypeFilter}
              onChange={(e) =>
                dispatch(setPgTypeFilter(e.target.value as PGType | "ALL"))
              }
              className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
            >
              <option value="ALL">All Types</option>
              <option value="BOYS">Boys</option>
              <option value="GIRLS">Girls</option>
              <option value="CO_ED">Co-Ed</option>
            </select>
            <ChevronDown
              size={14}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
            />
          </div>

          {/* Grid vs Table Toggle */}
          <div className="flex items-center gap-0.5 bg-[#F4F7F5] p-0.5 rounded-xl border border-[#DCE5DF] h-9">
            <button
              type="button"
              onClick={() => dispatch(setViewMode("grid"))}
              className={`h-full px-2.5 rounded-lg transition cursor-pointer flex items-center justify-center ${
                viewMode === "grid"
                  ? "bg-white text-[#164E35] shadow-2xs border border-[#DCE5DF]"
                  : "text-[#6B7A71] hover:text-[#17251D]"
              }`}
              title="Grid View"
              aria-label="Grid View"
            >
              <LayoutGrid size={14} />
            </button>
            <button
              type="button"
              onClick={() => dispatch(setViewMode("table"))}
              className={`h-full px-2.5 rounded-lg transition cursor-pointer flex items-center justify-center ${
                viewMode === "table"
                  ? "bg-white text-[#164E35] shadow-2xs border border-[#DCE5DF]"
                  : "text-[#6B7A71] hover:text-[#17251D]"
              }`}
              title="Table View"
              aria-label="Table View"
            >
              <TableIcon size={14} />
            </button>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="h-9 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer transition"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* 5. Main Content: Grid or Table View */}
      {isLoading && properties.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-white rounded-2xl border border-[#DCE5DF] p-4 space-y-3 animate-pulse"
            >
              <div className="h-14 bg-[#F2F6F3] rounded-xl" />
              <div className="h-4 bg-[#F2F6F3] rounded w-2/3" />
              <div className="h-3 bg-[#F2F6F3] rounded w-1/2" />
              <div className="h-14 bg-[#F2F6F3] rounded-xl" />
              <div className="h-9 bg-[#F2F6F3] rounded-xl" />
            </div>
          ))}
        </div>
      ) : error && properties.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-2xl border border-rose-200/80 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle size={24} />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#17251D]">
              Failed to load properties
            </h3>
            <p className="text-xs text-rose-700 max-w-md mx-auto">{error}</p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold transition cursor-pointer"
          >
            <RefreshCw size={14} />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredProperties.length > 0 ? (
        viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
            {filteredProperties.map((property) => (
              <PropertyCard
                key={property._id}
                property={property}
                isActiveWorkspace={
                  String(activePropertyId) === String(property._id)
                }
                onOpenStructure={handleOpenStructure}
                onViewDetails={handleOpenDetailModal}
                onViewDashboard={handleOpenDashboardModal}
                onEdit={handleOpenEditModal}
                onToggleStatus={handleToggleStatus}
                onDelete={handleOpenDeleteModal}
                isStatusChanging={togglingStatusId === property._id}
              />
            ))}
          </div>
        ) : (
          <div
            ref={tableMenuContainerRef}
            className="bg-white rounded-2xl border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)]"
          >
            <div className="overflow-x-auto lg:overflow-visible custom-scrollbar">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F4F7F5] border-b border-[#DCE5DF] text-[10.5px] font-bold text-[#5C6B62] uppercase tracking-wider">
                    <th className="py-3 px-4 rounded-tl-2xl">Property</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Beds &amp; Occupancy</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right rounded-tr-2xl">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1EE] font-sans">
                  {filteredProperties.map((property, index) => {
                    const coverPhoto =
                      property.photos && property.photos.length > 0
                        ? property.photos[0]
                        : null;
                    const isActive = property.status === "ACTIVE";
                    const isActiveWorkspace =
                      String(activePropertyId) === String(property._id);
                    const propertyCode = getPropertyCode(property);
                    const roomsCount =
                      property.totalRooms ?? property.roomsCount ?? 0;
                    const totalBedsCount =
                      property.totalBeds ?? property.bedsCount ?? 0;
                    const occupiedBedsCount = property.occupiedBeds ?? 0;
                    const occupancyPct =
                      totalBedsCount > 0
                        ? Math.min(
                            100,
                            Math.round(
                              (occupiedBedsCount / totalBedsCount) * 100,
                            ),
                          )
                        : 0;
                    const isMenuOpen = openTableMenuId === property._id;
                    const openUpward =
                      filteredProperties.length > 1 &&
                      index >= filteredProperties.length - 1;

                    return (
                      <tr
                        key={property._id}
                        className={`transition-colors ${
                          isActiveWorkspace
                            ? "bg-[#F4FAF9] border-l-4 border-l-[#0F766E] shadow-[inset_0_0_0_1px_rgba(15,118,110,0.22)]"
                            : "hover:bg-[#F8FAF8]"
                        }`}
                      >
                        {/* Property Name & Code */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-[#F4F7F5] overflow-hidden shrink-0 border border-[#DCE5DF]">
                              {coverPhoto ? (
                                <img
                                  src={coverPhoto}
                                  alt={property.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[#28513D]">
                                  <Building2 size={15} />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => handleOpenDetailModal(property)}
                                  className="font-bold text-[#17251D] hover:text-[#164E35] transition-colors cursor-pointer truncate max-w-[200px] text-left"
                                >
                                  {property.name}
                                </button>
                                {isActiveWorkspace && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0F766E] text-white text-[9.5px] font-bold border border-[#0B5B55]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#99E0D6]" />
                                    Active PG
                                  </span>
                                )}
                              </div>
                              {propertyCode ? (
                                <span className="text-[10.5px] text-[#5C6B62] font-mono font-semibold">
                                  {propertyCode}
                                </span>
                              ) : (
                                <span className="text-[10px] text-[#8A968F]">
                                  No code
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* PG Type */}
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border ${
                              PG_TYPE_TABLE_BADGE[property.pgType] ||
                              "bg-[#F8FAF8] text-[#4C5C53] border-[#DCE5DF]"
                            }`}
                          >
                            {PG_TYPE_TABLE_LABEL[property.pgType] ||
                              property.pgType}
                          </span>
                        </td>

                        {/* Beds & Occupancy */}
                        <td className="py-3 px-4 min-w-[155px]">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-bold text-[#17251D] tabular-nums">
                                {occupiedBedsCount}/{totalBedsCount} beds
                              </span>
                              <span className="text-[10px] font-semibold text-[#28513D] tabular-nums">
                                {occupancyPct}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#E3EAE5] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#28513D]"
                                style={{ width: `${occupancyPct}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-[#6B7A71] tabular-nums block">
                              {roomsCount} {roomsCount === 1 ? "room" : "rooms"}
                            </span>
                          </div>
                        </td>

                        {/* Location */}
                        <td className="py-3 px-4 text-[#5C6B62]">
                          <span className="truncate block max-w-[180px]">
                            {[property.address?.city, property.address?.state]
                              .filter(Boolean)
                              .join(", ") || "—"}
                          </span>
                        </td>

                        {/* Contact */}
                        <td className="py-3 px-4 text-[#5C6B62] whitespace-nowrap">
                          {formatPhoneDisplay(property.contact?.phone) || "—"}
                        </td>

                        {/* Status */}
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(property)}
                            disabled={togglingStatusId === property._id}
                            className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border inline-flex items-center gap-1 cursor-pointer transition ${
                              isActive
                                ? "bg-[#EEF5F0] text-[#1E6042] border-[#CBEAD6] hover:bg-[#E2EFE7]"
                                : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                            }`}
                            title="Click to toggle status"
                          >
                            {isActive ? "Active" : "Inactive"}
                          </button>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenStructure(property)}
                              className="h-8 px-2.5 rounded-lg bg-[#164E35] hover:bg-[#103A27] text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                            >
                              <Layers size={13} />
                              <span>Setup &amp; Structure</span>
                            </button>

                            <div className="relative">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenTableMenuId(
                                    isMenuOpen ? null : property._id,
                                  )
                                }
                                aria-haspopup="menu"
                                aria-expanded={isMenuOpen}
                                aria-label={`More actions for ${property.name}`}
                                className={`w-8 h-8 rounded-lg flex items-center justify-center border transition cursor-pointer ${
                                  isMenuOpen
                                    ? "bg-[#EEF5F0] border-[#CFE1D6] text-[#164E35]"
                                    : "border-[#DCE5DF] text-[#6B7A71] hover:text-[#17251D] hover:bg-[#F2F6F3]"
                                }`}
                              >
                                <MoreVertical size={14} />
                              </button>

                              {isMenuOpen && (
                                <div
                                  role="menu"
                                  className={`absolute right-0 z-30 w-44 rounded-xl bg-white border border-[#DCE5DF] shadow-lg shadow-[#17251D]/10 py-1 text-xs text-left ${
                                    openUpward ? "bottom-9" : "top-9"
                                  }`}
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenTableMenuId(null);
                                      handleOpenDashboardModal(property);
                                    }}
                                    className="w-full px-3 py-2 flex items-center gap-2 text-[#17251D] hover:bg-[#F4F7F5] transition cursor-pointer font-medium"
                                  >
                                    <BarChart3
                                      size={14}
                                      className="text-[#28513D]"
                                    />
                                    <span>Dashboard</span>
                                  </button>

                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenTableMenuId(null);
                                      handleOpenDetailModal(property);
                                    }}
                                    className="w-full px-3 py-2 flex items-center gap-2 text-[#17251D] hover:bg-[#F4F7F5] transition cursor-pointer font-medium"
                                  >
                                    <Eye
                                      size={14}
                                      className="text-[#5C6B62]"
                                    />
                                    <span>View Details</span>
                                  </button>

                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenTableMenuId(null);
                                      handleOpenEditModal(property);
                                    }}
                                    className="w-full px-3 py-2 flex items-center gap-2 text-[#17251D] hover:bg-[#F4F7F5] transition cursor-pointer font-medium"
                                  >
                                    <Edit3
                                      size={14}
                                      className="text-[#5C6B62]"
                                    />
                                    <span>Edit Property</span>
                                  </button>

                                  <button
                                    type="button"
                                    role="menuitem"
                                    disabled={togglingStatusId === property._id}
                                    onClick={() => {
                                      setOpenTableMenuId(null);
                                      handleToggleStatus(property);
                                    }}
                                    className="w-full px-3 py-2 flex items-center gap-2 text-[#17251D] hover:bg-[#F4F7F5] disabled:opacity-50 transition cursor-pointer font-medium"
                                  >
                                    <Power
                                      size={14}
                                      className={
                                        isActive
                                          ? "text-amber-600"
                                          : "text-[#164E35]"
                                      }
                                    />
                                    <span>
                                      {isActive ? "Deactivate" : "Activate"}
                                    </span>
                                  </button>

                                  <div className="my-1 border-t border-[#EDF1EE]" />

                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenTableMenuId(null);
                                      handleOpenDeleteModal(property);
                                    }}
                                    className="w-full px-3 py-2 flex items-center gap-2 text-rose-600 hover:bg-rose-50 transition cursor-pointer font-medium"
                                  >
                                    <Trash2 size={14} />
                                    <span>Delete Property</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        <div className="p-10 text-center bg-white rounded-2xl border border-[#DCE5DF] space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#EEF5F0] text-[#1E6042] flex items-center justify-center mx-auto">
            <Building2 size={24} />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#17251D]">
              {hasActiveFilters
                ? "No matching properties"
                : "No PG properties added yet"}
            </h3>
            <p className="text-xs text-[#5C6B62] max-w-sm mx-auto">
              {hasActiveFilters
                ? "Try clearing your search or selected filters."
                : "Create your first PG property to start organizing buildings, rooms, and beds."}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2.5 pt-1">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-9 px-4 rounded-xl border border-[#DCE5DF] text-[#17251D] text-xs font-semibold hover:bg-[#F4F7F5] transition cursor-pointer"
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold transition cursor-pointer"
              >
                <Plus size={14} />
                <span>Add First Property</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 6. Active Modals */}
      <CreatePropertyModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateProperty}
        isSubmitting={isSubmitting}
      />

      <PropertyDashboardModal
        isOpen={isDashboardModalOpen}
        property={activeProperty}
        onClose={() => setIsDashboardModalOpen(false)}
      />

      <DeletePropertyModal
        isOpen={isDeleteModalOpen}
        property={activeProperty}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirmDelete={handleDeleteProperty}
        isSubmitting={isSubmitting}
      />
    </div>
  );
};

export default PropertiesPage;
