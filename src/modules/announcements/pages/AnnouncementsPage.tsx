import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  Megaphone,
  Plus,
  RefreshCw,
  AlertTriangle,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchPgAnnouncementsThunk,
  createAnnouncementThunk,
  updateAnnouncementThunk,
  deleteAnnouncementThunk,
  setFilters,
  setPage,
  resetFilters,
} from "../announcementSlice";
import { getPropertiesAPI } from "../../properties/propertyAPI";
import type { Property } from "../../../types/property.types";
import type {
  Announcement,
  AnnouncementQueryParams,
} from "../../../types/announcement.types";
import { AnnouncementCard } from "../components/AnnouncementCard";
import { AnnouncementFilterBar } from "../components/AnnouncementFilterBar";
import { CreateAnnouncementModal } from "../components/CreateAnnouncementModal";
import { EditAnnouncementModal } from "../components/EditAnnouncementModal";
import { AnnouncementDetailModal } from "../components/AnnouncementDetailModal";
import {
  showToastSuccess,
  showErrorAlert,
  showConfirmDialog,
} from "../../../lib/sweetalert";

export const AnnouncementsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const {
    announcements,
    pagination,
    filters,
    lastFetchedKey,
    lastFetchedAt,
    isLoading,
    isActionLoading,
  } = useAppSelector((state) => state.announcements);
  const { statusData: subscriptionStatus } = useAppSelector((state) => state.subscription);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [viewingAnnouncement, setViewingAnnouncement] = useState<Announcement | null>(null);

  // Available PG Properties for selector
  const [properties, setProperties] = useState<Property[]>([]);

  // Load properties for filtering
  useEffect(() => {
    let isMounted = true;
    getPropertiesAPI({ status: "ACTIVE" })
      .then((res) => {
        if (isMounted && res.success && Array.isArray(res.data)) {
          setProperties(res.data);
        }
      })
      .catch((err) => {
        console.error("Failed to load properties for announcement filters", err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch announcements whenever filters or pagination changes (skipping if valid cached data exists)
  const loadAnnouncements = useCallback(() => {
    dispatch(fetchPgAnnouncementsThunk(filters));
  }, [dispatch, filters]);

  useEffect(() => {
    const cacheKey = JSON.stringify(filters);
    const isFresh =
      lastFetchedKey === cacheKey &&
      lastFetchedAt !== null &&
      Date.now() - lastFetchedAt < 60_000;
    if (isFresh) return;

    loadAnnouncements();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadAnnouncements]);

  // Statistics calculation for KPI cards
  const stats = useMemo(() => {
    const total = pagination.total || announcements.length;
    let active = 0;
    let pinned = 0;
    let broadcast = 0;

    announcements.forEach((a) => {
      if (a.isActive) active += 1;
      if (a.isPinned) pinned += 1;
      if (!a.propertyId) broadcast += 1;
    });

    return { total, active, pinned, broadcast };
  }, [announcements, pagination.total]);

  // Filter change handlers
  const handleFilterChange = (newFilters: Partial<AnnouncementQueryParams>) => {
    dispatch(setFilters(newFilters));
  };

  const handleResetFilters = () => {
    dispatch(resetFilters());
  };

  // Quick Action: Toggle Pin Status
  const handleTogglePin = async (announcement: Announcement) => {
    try {
      const nextPinned = !announcement.isPinned;
      await dispatch(
        updateAnnouncementThunk({
          id: announcement._id,
          payload: { isPinned: nextPinned },
        })
      ).unwrap();

      showToastSuccess(
        nextPinned ? "Notice pinned to top" : "Notice unpinned"
      );
    } catch (err: any) {
      showErrorAlert(
        "Failed to update pin",
        typeof err === "string" ? err : "Could not toggle pin status."
      );
    }
  };

  // Quick Action: Toggle Active Status
  const handleToggleActive = async (announcement: Announcement) => {
    try {
      const nextActive = !announcement.isActive;
      await dispatch(
        updateAnnouncementThunk({
          id: announcement._id,
          payload: { isActive: nextActive },
        })
      ).unwrap();

      showToastSuccess(
        nextActive ? "Notice is now Active" : "Notice hidden (Inactive)"
      );
    } catch (err: any) {
      showErrorAlert(
        "Failed to update status",
        typeof err === "string" ? err : "Could not change visibility status."
      );
    }
  };

  // Action: Delete Announcement
  const handleDelete = async (id: string, title: string) => {
    const confirmed = await showConfirmDialog({
      title: "Delete Notice?",
      text: `Are you sure you want to permanently delete "${title}"? Active resident push notifications and in-app notice records will also be removed.`,
      confirmButtonText: "Yes, Delete Notice",
      cancelButtonText: "Keep Notice",
      isDestructive: true,
    });

    if (!confirmed) return;

    try {
      await dispatch(deleteAnnouncementThunk(id)).unwrap();
      showToastSuccess("Notice deleted successfully");
    } catch (err: any) {
      showErrorAlert(
        "Delete Failed",
        typeof err === "string" ? err : "Failed to delete announcement."
      );
    }
  };

  // Action: Duplicate Announcement
  const handleDuplicate = async (announcement: Announcement) => {
    const confirmed = await showConfirmDialog({
      title: "Duplicate Notice?",
      text: `Create a copy of "${announcement.title}"?`,
      confirmButtonText: "Yes, Duplicate",
      cancelButtonText: "Cancel",
      isDestructive: false,
    });

    if (!confirmed) return;

    try {
      await dispatch(
        createAnnouncementThunk({
          title: `${announcement.title} (Copy)`,
          message: announcement.message,
          category: announcement.category,
          propertyId: announcement.propertyId?._id || null,
          isPinned: false,
          sendPush: false,
        })
      ).unwrap();

      showToastSuccess("Notice duplicated successfully!");
      loadAnnouncements();
    } catch (err: any) {
      showErrorAlert(
        "Duplication Failed",
        typeof err === "string" ? err : "Failed to duplicate announcement."
      );
    }
  };

  const isSubscriptionExpired = subscriptionStatus?.status === "EXPIRED";

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* 1. Header with Title & CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#17251D] flex items-center gap-2.5">
            <Megaphone size={26} className="text-[#28513D]" />
            <span>Notice Board & Announcements</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Publish notices, maintenance updates, and FCM push notifications across all properties or targeted branches.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={loadAnnouncements}
            disabled={isLoading}
            title="Refresh Notice Board"
            className="h-10 px-3.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-600 hover:text-[#17251D] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
          >
            <RefreshCw
              size={14}
              className={isLoading ? "animate-spin text-[#28513D]" : ""}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="h-10 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-[#28513D]/20 transition cursor-pointer"
          >
            <Plus size={16} />
            <span>New Announcement</span>
          </button>
        </div>
      </div>

      {/* Subscription Expired Advisory Banner */}
      {isSubscriptionExpired && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-3 shadow-2xs">
          <AlertTriangle size={20} className="text-amber-700 shrink-0" />
          <div className="flex-1">
            <strong className="block font-bold">Subscription Expired (Read-Only Mode)</strong>
            <span>
              Your account retains full read access to past announcements, but creating, editing, or deleting notices requires an active plan.
            </span>
          </div>
        </div>
      )}

      {/* 2. KPI Summary Ribbon (4 Crisp Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Card 1: Total Notices */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-[#28513D] uppercase tracking-wider block">
            Total Notices
          </span>
          <span className="text-2xl font-black text-[#17251D] mt-1 block">
            {stats.total}
          </span>
          <span className="text-[11px] text-slate-500 block">
            Across all properties
          </span>
        </div>

        {/* Card 2: Active Notices */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
            Active / Visible
          </span>
          <span className="text-2xl font-black text-emerald-800 mt-1 block">
            {stats.active}
          </span>
          <span className="text-[11px] text-slate-500 block">
            Visible to residents
          </span>
        </div>

        {/* Card 3: Pinned Notices */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">
            Pinned to Top
          </span>
          <span className="text-2xl font-black text-indigo-800 mt-1 block">
            {stats.pinned}
          </span>
          <span className="text-[11px] text-slate-500 block">
            High priority notices
          </span>
        </div>

        {/* Card 4: Organization Broadcasts */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">
            Org-Wide Broadcasts
          </span>
          <span className="text-2xl font-black text-amber-800 mt-1 block">
            {stats.broadcast}
          </span>
          <span className="text-[11px] text-slate-500 block">
            Sent to all branches
          </span>
        </div>
      </div>

      {/* 3. Filter Bar */}
      <AnnouncementFilterBar
        filters={filters}
        onFilterChange={handleFilterChange}
        onReset={handleResetFilters}
        properties={properties}
        isLoading={isLoading}
      />

      {/* 4. Announcements Grid or Empty State */}
      {isLoading && announcements.length === 0 ? (
        <div className="p-16 rounded-3xl bg-white border border-[#D9DED7] text-center space-y-3">
          <Loader2 size={32} className="animate-spin text-[#28513D] mx-auto" />
          <p className="text-xs font-semibold text-slate-500">
            Loading announcements and notices...
          </p>
        </div>
      ) : announcements.length === 0 ? (
        <div className="p-12 sm:p-16 rounded-3xl bg-white border border-[#D9DED7] text-center space-y-4 max-w-xl mx-auto shadow-2xs">
          <div className="w-16 h-16 rounded-3xl bg-[#28513D]/10 text-[#28513D] flex items-center justify-center mx-auto">
            <Megaphone size={30} />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#17251D]">
              No Announcements Found
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              {filters.search || filters.propertyId !== "ALL" || filters.category !== "ALL"
                ? "No notices match your current filters. Try resetting the search or category filters."
                : "You haven't published any notices yet. Create your first announcement to notify your residents!"}
            </p>
          </div>
          <div className="pt-2 flex items-center justify-center gap-3">
            {filters.search || filters.propertyId !== "ALL" || filters.category !== "ALL" ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-10 px-4 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-xs font-semibold text-slate-700 transition cursor-pointer"
              >
                Clear Filters
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="h-10 px-5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-2"
            >
              <Plus size={15} />
              <span>Publish First Notice</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {announcements.map((announcement) => (
              <AnnouncementCard
                key={announcement._id}
                announcement={announcement}
                onView={(item) => setViewingAnnouncement(item)}
                onEdit={(item) => setEditingAnnouncement(item)}
                onDelete={handleDelete}
                onTogglePin={handleTogglePin}
                onToggleActive={handleToggleActive}
                onDuplicate={handleDuplicate}
                isActionLoading={isActionLoading}
              />
            ))}
          </div>

          {/* 5. Pagination Bar */}
          {pagination.totalPages > 1 && (
            <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs flex items-center justify-between gap-4 flex-wrap">
              <span className="text-xs text-slate-500">
                Showing page <strong>{pagination.page}</strong> of{" "}
                <strong>{pagination.totalPages}</strong> (
                <strong>{pagination.total}</strong> notices total)
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1 || isLoading}
                  onClick={() => dispatch(setPage(pagination.page - 1))}
                  className="h-9 px-3 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] disabled:opacity-40 text-xs font-semibold text-slate-700 flex items-center gap-1 transition cursor-pointer"
                >
                  <ChevronLeft size={14} />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages || isLoading}
                  onClick={() => dispatch(setPage(pagination.page + 1))}
                  className="h-9 px-3 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] disabled:opacity-40 text-xs font-semibold text-slate-700 flex items-center gap-1 transition cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <CreateAnnouncementModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        defaultPropertyId={filters.propertyId !== "ALL" ? filters.propertyId : null}
      />

      <EditAnnouncementModal
        isOpen={!!editingAnnouncement}
        onClose={() => setEditingAnnouncement(null)}
        announcement={editingAnnouncement}
      />

      <AnnouncementDetailModal
        isOpen={!!viewingAnnouncement}
        onClose={() => setViewingAnnouncement(null)}
        announcement={viewingAnnouncement}
        onEdit={(item) => {
          setViewingAnnouncement(null);
          setEditingAnnouncement(item);
        }}
      />
    </div>
  );
};

export default AnnouncementsPage;
