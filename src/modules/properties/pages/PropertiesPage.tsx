import React, { useEffect, useState, useMemo } from "react";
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
  Edit,
  Trash2,
  Eye,
  Image as ImageIcon,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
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

export const PropertiesPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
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
      showToastSuccess(`Properties updated (${result.payload.length} properties loaded)`);
    } else {
      showToastError((result.payload as string) || "Failed to refresh properties");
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
      const matchCode = (p.code || p.propertyCode || "").toLowerCase().includes(query);
      return matchName || matchCity || matchStreet || matchPhone || matchCode;
    });
  }, [properties, searchQuery]);

  // Quick stats calculation from actual backend responses
  const stats = useMemo(() => {
    const total = properties.length;
    const active = properties.filter((p) => p.status === "ACTIVE").length;
    const boys = properties.filter((p) => p.pgType === "BOYS").length;
    const girls = properties.filter((p) => p.pgType === "GIRLS").length;
    const coed = properties.filter((p) => p.pgType === "CO_ED").length;
    const totalPhotos = properties.reduce(
      (acc, curr) => acc + (curr.photos?.length || 0),
      0,
    );
    const totalRooms = properties.reduce(
      (acc, curr) => acc + (curr.totalRooms ?? curr.roomsCount ?? 0),
      0,
    );
    const totalBeds = properties.reduce(
      (acc, curr) => acc + (curr.totalBeds ?? curr.bedsCount ?? 0),
      0,
    );
    return { total, active, boys, girls, coed, totalPhotos, totalRooms, totalBeds };
  }, [properties]);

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
        (result.payload as string) || "Could not delete property. Please try again.",
      );
    }
  };

  // Action Handlers
  const handleCreateProperty = async (data: CreatePropertyDTO): Promise<Property | null> => {
    const result = await dispatch(createPropertyThunk(data));
    if (createPropertyThunk.fulfilled.match(result)) {
      const created = result.payload;
      const code = created.code || created.propertyCode || "";
      showToastSuccess(`Property "${created.name}" created! ${code ? `Code: ${code}` : ""}`);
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
    const newStatus: PropertyStatus = property.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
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
        updatePropertyStatusThunk({ propertyId: property._id, status: newStatus }),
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
      showErrorAlert("Delete Failed", (result.payload as string) || "Could not delete property.");
      return false;
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* 1. Header Banner & Actions */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 bg-white rounded-3xl border border-[#D9DED7] shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#28513D] flex items-center justify-center text-white shadow-md shadow-[#28513D]/20 shrink-0">
            <Building2 size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-[#17251D] tracking-tight leading-none">
                Property Management & Hostels
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#F0D8C0]/50 text-[#28513D] border border-[#D9DED7]">
                PG_ADMIN
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7]">
                Tenant Isolated
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Manage hostel properties, upload photo galleries, inspect live occupancy metrics, and manage room allocations.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="h-10 px-3.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8]/50 text-[#17251D] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            title="Refresh Property Catalog"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={handleOpenCreateModal}
            className="h-10 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] active:bg-[#19382A] text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-[#28513D]/20 transition cursor-pointer"
          >
            <Plus size={16} />
            <span>Add Property</span>
          </button>
        </div>
      </header>

      {/* 2. Notification Banners */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-[#EEF4F1] border border-[#C5DCCE] text-[#28513D] text-xs flex items-center justify-between shadow-2xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle size={16} className="text-[#28513D] shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => dispatch(clearPropertyMessages())}
            className="p-1 text-[#28513D] hover:text-[#19382A] cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs flex items-center justify-between shadow-2xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle size={16} className="text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => dispatch(clearPropertyMessages())}
            className="p-1 text-rose-600 hover:text-rose-800 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 3. Portfolio KPI Statistics Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Properties
          </span>
          <span className="text-xl font-extrabold text-[#17251D] mt-1 block">{stats.total}</span>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs">
          <span className="text-[10px] font-bold text-[#28513D] uppercase tracking-wider block">
            Active Properties
          </span>
          <span className="text-xl font-extrabold text-[#28513D] mt-1 block">
            {stats.active}
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs">
          <span className="text-[10px] font-bold text-sky-700 uppercase tracking-wider block">
            Boys Hostels
          </span>
          <span className="text-xl font-extrabold text-sky-800 mt-1 block">{stats.boys}</span>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs">
          <span className="text-[10px] font-bold text-rose-600 uppercase tracking-wider block">
            Girls Hostels
          </span>
          <span className="text-xl font-extrabold text-rose-700 mt-1 block">{stats.girls}</span>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs">
          <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider block">
            Co-Ed / Unisex
          </span>
          <span className="text-xl font-extrabold text-purple-800 mt-1 block">{stats.coed}</span>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs">
          <span className="text-[10px] font-bold text-[#28513D] uppercase tracking-wider block">
            Tracked Photos
          </span>
          <span className="text-xl font-extrabold text-[#28513D] mt-1 block flex items-center gap-1.5">
            <ImageIcon size={16} />
            {stats.totalPhotos}
          </span>
        </div>
      </div>

      {/* 4. Filter Toolbar & Search Bar */}
      <div className="p-4 bg-white rounded-3xl border border-[#D9DED7] shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search properties by name, city, address, phone..."
            value={searchQuery}
            onChange={(e) => dispatch(setSearchQuery(e.target.value))}
            className="w-full h-10 pl-9 pr-8 rounded-xl bg-[#F5F1E8]/30 border border-[#D9DED7] text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 focus:bg-white transition"
          />
          {searchQuery && (
            <button
              onClick={() => dispatch(setSearchQuery(""))}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filters Group (Status & PG Type & View Mode) */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-[#F5F1E8]/50 p-1 rounded-xl border border-[#D9DED7] text-xs">
            {(["ALL", "ACTIVE", "INACTIVE"] as (PropertyStatus | "ALL")[]).map((status) => (
              <button
                key={status}
                onClick={() => dispatch(setStatusFilter(status))}
                className={`px-2.5 py-1 rounded-lg font-semibold text-[11px] transition cursor-pointer ${statusFilter === status
                    ? "bg-white text-[#28513D] shadow-2xs font-bold border border-[#D9DED7]"
                    : "text-slate-600 hover:text-[#17251D]"
                  }`}
              >
                {status === "ALL" ? "All Status" : status}
              </button>
            ))}
          </div>

          {/* PG Type Filter */}
          <div className="flex items-center gap-1 bg-[#F5F1E8]/50 p-1 rounded-xl border border-[#D9DED7] text-xs">
            {(["ALL", "BOYS", "GIRLS", "CO_ED"] as (PGType | "ALL")[]).map((type) => (
              <button
                key={type}
                onClick={() => dispatch(setPgTypeFilter(type))}
                className={`px-2.5 py-1 rounded-lg font-semibold text-[11px] transition cursor-pointer ${pgTypeFilter === type
                    ? "bg-white text-[#28513D] shadow-2xs font-bold border border-[#D9DED7]"
                    : "text-slate-600 hover:text-[#17251D]"
                  }`}
              >
                {type === "ALL" ? "All Types" : type === "CO_ED" ? "Co-Ed" : type}
              </button>
            ))}
          </div>

          {/* Grid vs Table View Switcher */}
          <div className="flex items-center gap-1 bg-[#F5F1E8]/50 p-1 rounded-xl border border-[#D9DED7]">
            <button
              onClick={() => dispatch(setViewMode("grid"))}
              className={`p-1.5 rounded-lg transition cursor-pointer ${viewMode === "grid"
                  ? "bg-white text-[#28513D] shadow-2xs border border-[#D9DED7]"
                  : "text-slate-400 hover:text-slate-700"
                }`}
              title="Grid Card View"
            >
              <LayoutGrid size={15} />
            </button>
            <button
              onClick={() => dispatch(setViewMode("table"))}
              className={`p-1.5 rounded-lg transition cursor-pointer ${viewMode === "table"
                  ? "bg-white text-[#28513D] shadow-2xs border border-[#D9DED7]"
                  : "text-slate-400 hover:text-slate-700"
                }`}
              title="Data Table View"
            >
              <TableIcon size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* 5. Main Content: Grid or Table View */}
      {isLoading && properties.length === 0 ? (
        // Loading Skeleton
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-white rounded-3xl border border-[#D9DED7] p-5 space-y-4 animate-pulse shadow-2xs"
            >
              <div className="h-44 bg-slate-100 rounded-2xl" />
              <div className="h-4 bg-slate-100 rounded w-2/3" />
              <div className="h-3 bg-slate-100 rounded w-1/2" />
              <div className="h-9 bg-slate-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : error && properties.length === 0 ? (
        // Error State
        <div className="p-12 text-center bg-white rounded-3xl border border-rose-200/80 shadow-2xs space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-2xs">
            <AlertCircle size={32} />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#17251D]">Failed to load properties</h3>
            <p className="text-xs text-rose-700 max-w-md mx-auto">{error}</p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={handleRefresh}
              className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 transition flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw size={15} />
              <span>Retry Request</span>
            </button>
          </div>
        </div>
      ) : filteredProperties.length > 0 ? (
        viewMode === "grid" ? (
          // Grid View
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProperties.map((property) => (
              <PropertyCard
                key={property._id}
                property={property}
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
          // Table View
          <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-2xs overflow-hidden">
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F1E8] border-b border-[#D9DED7] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Property</th>
                    <th className="py-3.5 px-4">Type</th>
                    <th className="py-3.5 px-4">Capacity</th>
                    <th className="py-3.5 px-4">Location</th>
                    <th className="py-3.5 px-4">Contact</th>
                    <th className="py-3.5 px-4">Photos</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DED7] font-sans">
                  {filteredProperties.map((property) => {
                    const coverPhoto =
                      property.photos && property.photos.length > 0
                        ? property.photos[0]
                        : null;
                    const isActive = property.status === "ACTIVE";

                    return (
                      <tr
                        key={property._id}
                        className="hover:bg-[#F5F1E8]/60 transition-colors group"
                      >
                        {/* Property Name & Thumbnail */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-[#D9DED7]">
                              {coverPhoto ? (
                                <img
                                  src={coverPhoto}
                                  alt={property.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[#28513D] bg-[#F5F1E8]">
                                  <Building2 size={16} />
                                </div>
                              )}
                            </div>
                            <div>
                              <p
                                onClick={() => handleOpenDetailModal(property)}
                                className="font-bold text-[#17251D] group-hover:text-[#28513D] transition-colors cursor-pointer truncate max-w-xs"
                              >
                                {property.name}
                              </p>
                              <span className="text-[10px] text-slate-400 font-mono">
                                ID: {property._id}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* PG Type */}
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${property.pgType === "BOYS"
                                ? "bg-blue-50 text-blue-700 border-blue-200"
                                : property.pgType === "GIRLS"
                                  ? "bg-pink-50 text-pink-700 border-pink-200"
                                  : "bg-[#F0D8C0]/50 text-[#28513D] border-[#D9DED7]"
                              }`}
                          >
                            {property.pgType}
                          </span>
                        </td>

                        {/* Capacity */}
                        <td className="py-3 px-4">
                          <div className="flex flex-col gap-0.5 text-[11px]">
                            <span className="font-bold text-[#17251D]">
                              {property.totalRooms ?? property.roomsCount ?? 0} Rms • {property.totalBeds ?? property.bedsCount ?? 0} Beds
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {property.totalBuildings ?? property.buildingsCount ?? 0} Bld • {property.totalFloors ?? property.floorsCount ?? 0} Flr
                            </span>
                          </div>
                        </td>

                        {/* Location */}
                        <td className="py-3 px-4 text-slate-600">
                          <span className="truncate block max-w-xs">
                            {[property.address?.city, property.address?.state].filter(Boolean).join(", ")}
                          </span>
                        </td>

                        {/* Contact */}
                        <td className="py-3 px-4 text-slate-600">
                          <span>{property.contact?.phone || "—"}</span>
                        </td>

                        {/* Photo Count */}
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-[#F5F1E8] border border-[#D9DED7] px-2 py-0.5 rounded-md">
                            <ImageIcon size={12} className="text-[#28513D]" />
                            {property.photos?.length || 0}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3 px-4">
                          <button
                            onClick={() => handleToggleStatus(property)}
                            disabled={togglingStatusId === property._id}
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center gap-1 cursor-pointer transition ${isActive
                                ? "bg-[#EEF4F1] text-[#28513D] border-[#C5DCCE] hover:bg-[#E2EDE8]"
                                : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
                              }`}
                            title="Click to toggle status"
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-[#28513D]" : "bg-slate-400"
                                }`}
                            />
                            {property.status}
                          </button>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenDashboardModal(property)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#28513D] hover:bg-[#F5F1E8] transition cursor-pointer"
                              title="View Property Analytics"
                            >
                              <BarChart3 size={15} />
                            </button>
                            <button
                              onClick={() => handleOpenDetailModal(property)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#17251D] hover:bg-[#F5F1E8] transition cursor-pointer"
                              title="View Details"
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              onClick={() => handleOpenEditModal(property)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#17251D] hover:bg-[#F5F1E8] transition cursor-pointer"
                              title="Edit Property & Photos"
                            >
                              <Edit size={15} />
                            </button>
                            <button
                              onClick={() => handleOpenDeleteModal(property)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                              title="Delete Property"
                            >
                              <Trash2 size={15} />
                            </button>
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
        // Empty State
        <div className="p-12 text-center bg-white rounded-3xl border border-[#D9DED7] shadow-2xs space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-[#F5F1E8] border border-[#D9DED7] text-[#28513D] flex items-center justify-center mx-auto shadow-2xs">
            <Building2 size={32} />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#17251D]">
              {searchQuery ? "No matching properties found" : "No PG Properties Added Yet"}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {searchQuery
                ? `No properties matched "${searchQuery}". Try adjusting your search query or clear active filters.`
                : "Create your first PG property to begin managing room allocations, uploading photo galleries, and tracking resident occupancy."}
            </p>
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            {searchQuery ? (
              <button
                onClick={() => dispatch(setSearchQuery(""))}
                className="px-4 py-2 rounded-xl border border-[#D9DED7] text-slate-700 text-xs font-semibold hover:bg-[#F5F1E8]/50 transition cursor-pointer"
              >
                Clear Search
              </button>
            ) : (
              <button
                onClick={handleOpenCreateModal}
                className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 transition flex items-center gap-2 cursor-pointer"
              >
                <Plus size={15} />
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
