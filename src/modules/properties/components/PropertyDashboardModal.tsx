import React, { useEffect } from "react";
import {
  X,
  BarChart3,
  Building2,
  Users,
  BedDouble,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Receipt,
  Wrench,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import { fetchPropertyDashboardThunk, resetCurrentDashboard } from "../propertySlice";
import type { Property } from "../../../types/property.types";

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
  const dispatch = useAppDispatch();
  const { currentDashboard, isDashboardLoading, dashboardError } = useAppSelector(
    (state) => state.property,
  );

  useEffect(() => {
    if (isOpen && property?._id) {
      dispatch(fetchPropertyDashboardThunk(property._id));
    }
    return () => {
      dispatch(resetCurrentDashboard());
    };
  }, [isOpen, property?._id, dispatch]);

  if (!isOpen || !property) return null;

  const handleRefresh = () => {
    if (property._id) {
      dispatch(fetchPropertyDashboardThunk(property._id));
    }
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl border border-[#E8E0D8] shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#F7EEE5]/70 via-white to-[#F7EEE5]/30 border-b border-[#E8E0D8] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F0D8C0]/50 border border-[#E8E0D8] text-[#285F49] flex items-center justify-center">
              <BarChart3 size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#111827]">{property.name}</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F0D8C0]/60 text-[#285F49] border border-[#E8E0D8]">
                  {property.pgType}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EEF4F1] text-[#285F49] border border-[#C5DCCE]">
                  {property.status}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Live occupancy overview, bed allocations, and operational health metrics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              disabled={isDashboardLoading}
              className="p-2 rounded-xl text-slate-500 hover:text-[#111827] hover:bg-[#FAF7F2] transition cursor-pointer"
              title="Refresh Analytics"
            >
              <RefreshCw size={16} className={isDashboardLoading ? "animate-spin" : ""} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-[#FAF7F2] transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto custom-scrollbar">
          {/* Loading Indicator */}
          {isDashboardLoading && (
            <div className="p-4 rounded-2xl bg-[#EEF4F1] border border-[#C5DCCE] text-[#285F49] text-xs flex items-center gap-2 animate-pulse">
              <RefreshCw size={15} className="animate-spin text-[#285F49]" />
              <span>Fetching live real-time statistics from backend...</span>
            </div>
          )}

          {/* Error Message */}
          {dashboardError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle size={15} className="text-rose-600 shrink-0" />
                <span>{dashboardError}</span>
              </div>
              <button
                onClick={handleRefresh}
                className="px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 font-semibold text-[11px] transition cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* Top 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Occupancy Rate */}
            <div className="p-4 rounded-2xl bg-[#285F49] text-white shadow-md shadow-[#285F49]/20">
              <div className="flex items-center justify-between opacity-90 text-xs font-medium">
                <span>Occupancy Rate</span>
                <TrendingUp size={16} />
              </div>
              <div className="mt-2 text-2xl font-black">{occupancyRate}%</div>
              <div className="mt-1 text-[11px] opacity-80">
                {occupiedBeds} of {totalBeds} beds occupied
              </div>
            </div>

            {/* Total Residents */}
            <div className="p-4 rounded-2xl bg-[#111827] text-white shadow-md shadow-slate-900/10">
              <div className="flex items-center justify-between opacity-80 text-xs font-medium">
                <span>Active Residents</span>
                <Users size={16} className="text-[#F0D8C0]" />
              </div>
              <div className="mt-2 text-2xl font-black">{totalResidents}</div>
              <div className="mt-1 text-[11px] text-slate-400">
                Across {totalRooms} rooms in property
              </div>
            </div>

            {/* Monthly Revenue */}
            <div className="p-4 rounded-2xl bg-white border border-[#E8E0D8] shadow-2xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Monthly Rent Roll</span>
                <Receipt size={16} className="text-[#285F49]" />
              </div>
              <div className="mt-2 text-2xl font-black text-[#111827]">
                {monthlyRevenue !== undefined && monthlyRevenue !== null
                  ? `₹${monthlyRevenue.toLocaleString("en-IN")}`
                  : "—"}
              </div>
              <div className="mt-1 text-[11px] text-[#285F49] font-semibold flex items-center gap-1">
                <CheckCircle2 size={12} />
                <span>
                  {monthlyRevenue !== undefined && monthlyRevenue !== null
                    ? monthlyRevenue > 0
                      ? "Active billed revenue"
                      : "No active revenue recorded"
                    : "Revenue data not available"}
                </span>
              </div>
            </div>

            {/* Pending Dues */}
            <div className="p-4 rounded-2xl bg-white border border-[#E8E0D8] shadow-2xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Pending Rent Dues</span>
                <AlertTriangle size={16} className="text-amber-500" />
              </div>
              <div className="mt-2 text-2xl font-black text-[#111827]">
                {pendingDues !== undefined && pendingDues !== null
                  ? `₹${pendingDues.toLocaleString("en-IN")}`
                  : "—"}
              </div>
              <div className="mt-1 text-[11px] text-amber-600 font-semibold">
                {pendingDues !== undefined && pendingDues !== null
                  ? pendingDues > 0
                    ? "Needs collection followup"
                    : "All dues cleared"
                  : "Dues data not available"}
              </div>
            </div>
          </div>

          {/* Bed & Capacity Breakdown Progress */}
          <div className="p-5 rounded-3xl bg-[#FAF7F2] border border-[#E8E0D8] space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider">
                  Bed Capacity Distribution
                </h3>
                <p className="text-[11px] text-slate-500">
                  {occupiedBeds} Occupied • {availableBeds} Available
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-[#285F49] bg-[#F0D8C0]/50 border border-[#E8E0D8] px-2 py-0.5 rounded-lg">
                {occupancyRate}% Full
              </span>
            </div>

            {/* Multi-segment Progress Bar */}
            <div className="h-3.5 w-full bg-[#E8E0D8] rounded-full overflow-hidden flex">
              <div
                style={{ width: `${occupancyRate}%` }}
                className="bg-[#285F49] transition-all duration-500"
                title={`Occupied: ${occupiedBeds} beds`}
              />
              <div
                style={{ width: `${100 - occupancyRate}%` }}
                className="bg-[#F0D8C0] transition-all duration-500"
                title={`Available: ${availableBeds} beds`}
              />
            </div>

            <div className="flex items-center gap-6 pt-1 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#285F49]" />
                <span>Occupied Beds ({occupiedBeds})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F0D8C0]" />
                <span>Available Beds ({availableBeds})</span>
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <BedDouble size={14} className="text-slate-400" />
                <span className="font-semibold text-[#111827]">Total: {totalBeds} Beds</span>
              </div>
            </div>
          </div>

          {/* Operational Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Facility Operations */}
            <div className="p-5 rounded-2xl bg-white border border-[#E8E0D8] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider flex items-center gap-2">
                  <Wrench size={15} className="text-[#285F49]" />
                  Facility & Maintenance Desk
                </h3>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF7F2] text-xs">
                  <span className="text-slate-600">Open Maintenance Requests</span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded-full ${
                      openMaintenanceTickets && openMaintenanceTickets > 0
                        ? "bg-amber-100 text-amber-700"
                        : "bg-[#EEF4F1] text-[#285F49]"
                    }`}
                  >
                    {openMaintenanceTickets !== undefined && openMaintenanceTickets !== null
                      ? `${openMaintenanceTickets} Active`
                      : "0 Active"}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF7F2] text-xs">
                  <span className="text-slate-600">Check-ins Logged This Month</span>
                  <span className="font-bold text-[#111827] bg-white px-2 py-0.5 rounded-lg border border-[#E8E0D8]">
                    {checkInsThisMonth !== undefined && checkInsThisMonth !== null
                      ? `+${checkInsThisMonth} Residents`
                      : "0 Residents"}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF7F2] text-xs">
                  <span className="text-slate-600">Buildings In Property</span>
                  <span className="font-semibold text-slate-700">
                    {property.totalBuildings ?? property.buildingsCount ?? 0} Buildings
                  </span>
                </div>
              </div>
            </div>

            {/* Property Quick Summary */}
            <div className="p-5 rounded-2xl bg-white border border-[#E8E0D8] space-y-4">
              <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider flex items-center gap-2">
                <Building2 size={15} className="text-[#285F49]" />
                Property Configuration
              </h3>

              <div className="space-y-2.5 text-xs text-slate-600">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-400">Total Rooms</span>
                  <span className="font-bold text-slate-800">{totalRooms} Rooms</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-400">Total Floors</span>
                  <span className="font-bold text-slate-800">
                    {property.totalFloors ?? property.floorsCount ?? 0} Floors
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-400">PG Classification</span>
                  <span className="font-bold text-slate-800">{property.pgType}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-400">Operational Status</span>
                  <span className="font-bold text-emerald-600">{property.status}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">Total Amenities Offered</span>
                  <span className="font-bold text-slate-800">
                    {property.amenities?.length || 0} Amenities
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 font-medium">
            Location: {[property.address?.city, property.address?.state].filter(Boolean).join(", ") || "Active branch"}
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
          >
            Close Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default PropertyDashboardModal;
