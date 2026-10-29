import React, { useEffect, useState, useCallback } from "react";
import {
  X,
  BarChart3,
  Building2,
  DoorOpen,
  BedDouble,
  TrendingUp,
  Users,
  RefreshCw,
  IndianRupee,
  Layers,
  Wrench,
  Calendar,
  AlertCircle,
} from "lucide-react";
import type { Property, PropertyDashboardStats } from "../../../types/property.types";
import { getPropertyDashboardAPI } from "../propertyAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { Modal } from "../../../components/common/Modal";

interface PropertyDashboardModalProps {
  isOpen: boolean;
  property: Property | null;
  onClose: () => void;
}

export const PropertyDashboardModal: React.FC<PropertyDashboardModalProps> = ({
  isOpen,
  property,
  onClose,
}) => {
  const [dashboard, setDashboard] = useState<PropertyDashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardMetrics = useCallback(async () => {
    if (!property?._id) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await getPropertyDashboardAPI(property._id);
      if (res.success && res.data) {
        setDashboard(res.data);
      } else {
        setError(res.message || "Failed to load dashboard metrics");
      }
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, "Failed to load property dashboard"));
    } finally {
      setIsLoading(false);
    }
  }, [property?._id]);

  useEffect(() => {
    if (isOpen && property?._id) {
      fetchDashboardMetrics();
    } else {
      setDashboard(null);
      setError(null);
    }
  }, [isOpen, property?._id, fetchDashboardMetrics]);

  if (!isOpen || !property) return null;

  const currentDashboard = dashboard || property.dashboard;
  const isDashboardLoading = isLoading;

  const handleRefresh = (e: React.MouseEvent) => {
    e.stopPropagation();
    fetchDashboardMetrics();
  };

  // Real backend metrics with zero/dash fallbacks, never fabricated data
  const totalRooms =
    currentDashboard?.totalRooms ?? property.totalRooms ?? property.roomsCount ?? 0;
  const totalBeds =
    currentDashboard?.totalBeds ?? property.totalBeds ?? property.bedsCount ?? 0;
  const occupiedBeds = currentDashboard?.occupiedBeds ?? property.occupiedBeds ?? 0;
  const availableBeds =
    currentDashboard?.availableBeds ??
    property.availableBeds ??
    Math.max(0, totalBeds - occupiedBeds);
  const occupancyRate =
    currentDashboard?.occupancyRate ??
    (totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0);
  const totalResidents = currentDashboard?.totalResidents ?? occupiedBeds;
  const monthlyRevenue = currentDashboard?.monthlyRevenue;
  const pendingDues = currentDashboard?.pendingDues;
  const openMaintenanceTickets = currentDashboard?.openMaintenanceTickets;
  const checkInsThisMonth = currentDashboard?.checkInsThisMonth;

  const headerTitle = (
    <div className="flex items-center gap-2">
      <span className="truncate">{property.name}</span>
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F0D8C0]/60 text-[#285F49] border border-[#E8E0D8]">
        {property.pgType}
      </span>
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EEF4F1] text-[#285F49] border border-[#C5DCCE]">
        {property.status}
      </span>
    </div>
  );

  const headerActions = (
    <button
      onClick={handleRefresh}
      disabled={isDashboardLoading}
      className="p-1.5 rounded-lg border border-[#E8E0D8] bg-white hover:bg-[#FAF7F2] text-slate-500 hover:text-[#111827] transition cursor-pointer"
      title="Refresh Analytics"
    >
      <RefreshCw size={15} className={isDashboardLoading ? "animate-spin text-[#285F49]" : ""} />
    </button>
  );

  const modalFooter = (
    <div className="w-full flex items-center justify-between">
      <span className="text-[11px] text-slate-500 font-medium truncate">
        Location: {[property.address?.city, property.address?.state].filter(Boolean).join(", ") || "Active branch"}
      </span>
      <button
        onClick={onClose}
        className="px-5 py-2.5 rounded-xl bg-[#285F49] hover:bg-[#1e4837] text-white text-xs font-bold transition cursor-pointer shadow-xs"
      >
        Close Dashboard
      </button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={headerTitle}
      subtitle="Live occupancy overview, bed allocations, and operational health metrics"
      icon={BarChart3}
      maxWidth="max-w-4xl"
      headerExtra={headerActions}
      footer={modalFooter}
    >
      <div className="p-6 space-y-6">
        {error && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-amber-600" />
            <span>Could not refresh live statistics. Displaying cached baseline metrics.</span>
          </div>
        )}

        {/* 1. Core Occupancy KPI Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {/* Total Capacity */}
          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Beds
              </span>
              <BedDouble size={16} className="text-slate-400" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-[#111827]">{totalBeds}</span>
              <span className="text-xs text-slate-400">capacity</span>
            </div>
          </div>

          {/* Occupied */}
          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/60 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                Occupied
              </span>
              <Users size={16} className="text-emerald-600" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-emerald-800">{occupiedBeds}</span>
              <span className="text-xs text-emerald-700">active</span>
            </div>
          </div>

          {/* Available */}
          <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/60 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                Available
              </span>
              <DoorOpen size={16} className="text-amber-600" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-amber-800">{availableBeds}</span>
              <span className="text-xs text-amber-700">vacant</span>
            </div>
          </div>

          {/* Occupancy Rate */}
          <div className="p-4 rounded-2xl bg-[#EEF4F1] border border-[#C5DCCE] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#285F49]">
                Occupancy
              </span>
              <TrendingUp size={16} className="text-[#285F49]" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-[#285F49]">{occupancyRate}%</span>
              <span className="text-xs text-[#285F49]/80">full</span>
            </div>
          </div>
        </div>

        {/* 2. Visual Capacity Progress Bar */}
        <div className="p-4 rounded-2xl bg-white border border-[#E8E0D8] space-y-2.5">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-slate-700">Occupancy Capacity Progress</span>
            <span className="font-mono font-bold text-[#285F49]">
              {occupiedBeds} of {totalBeds} beds occupied ({occupancyRate}%)
            </span>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-[#E8E0D8]/60 p-0.5">
            <div
              className="h-full bg-gradient-to-r from-[#285F49] to-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, occupancyRate))}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-slate-500 pt-1">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#285F49]" />
              Occupied: <strong>{occupiedBeds}</strong>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              Available: <strong>{availableBeds}</strong>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-300" />
              Total: <strong>{totalBeds}</strong>
            </span>
          </div>
        </div>

        {/* 3. Financial & Operational Highlights (If available from backend) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Financial Overview */}
          <div className="p-4 rounded-2xl bg-white border border-[#E8E0D8] space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
              <IndianRupee size={15} className="text-[#285F49]" />
              <span>Financial Overview</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Monthly Revenue</span>
                <span className="font-bold text-[#111827]">
                  {monthlyRevenue !== undefined ? `₹${monthlyRevenue.toLocaleString()}` : "—"}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Pending Dues</span>
                <span className="font-bold text-amber-700">
                  {pendingDues !== undefined ? `₹${pendingDues.toLocaleString()}` : "—"}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Active Paying Residents</span>
                <span className="font-bold text-slate-800">{totalResidents}</span>
              </div>
            </div>
          </div>

          {/* Operational Metrics */}
          <div className="p-4 rounded-2xl bg-white border border-[#E8E0D8] space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
              <Building2 size={15} className="text-[#285F49]" />
              <span>Property Composition</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Total Rooms</span>
                <span className="font-bold text-slate-800">{totalRooms} Rooms</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Total Floors</span>
                <span className="font-bold text-slate-800">
                  {property.totalFloors ?? property.floorsCount ?? 0} Floors
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">PG Classification</span>
                <span className="font-bold text-slate-800">{property.pgType}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Total Amenities Offered</span>
                <span className="font-bold text-slate-800">
                  {property.amenities?.length || 0} Amenities
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default PropertyDashboardModal;
