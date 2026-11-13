import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  BedDouble,
  DoorOpen,
  Building2,
  Calendar,
  CreditCard,
  Phone,
  Mail,
  MapPin,
  RefreshCw,
  AlertCircle,
  Receipt,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  Copy,
  Check,
  FileCheck2,
  Download,
  AlertTriangle,
  Eye,
  Layers,
  Megaphone,
  Pin,
} from "lucide-react";
import type { ResidentDashboardData } from "../../../types/resident.types";
import type { RentBill, RentBillStatus } from "../../../types/rent.types";
import type { Announcement } from "../../../types/announcement.types";
import { getResidentDashboardAPI, getResidentRentRecordsAPI } from "../residentAPI";
import {
  getResidentAnnouncementsAPI,
  markResidentAnnouncementAsReadAPI,
} from "../../announcements/announcementsAPI";
import { AnnouncementCategoryBadge } from "../../announcements/components/AnnouncementCategoryBadge";
import { Modal } from "../../../components/common/Modal";
import { downloadReceiptPdfAPI } from "../../rents/rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

import { BillDetailsModal } from "../../rents/components/BillDetailsModal";
import { ReceiptModal } from "../../rents/components/ReceiptModal";

export const ResidentDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  // State
  const [dashboardData, setDashboardData] = useState<ResidentDashboardData | null>(null);
  const [bills, setBills] = useState<RentBill[]>([]);
  const [statusFilter, setStatusFilter] = useState<RentBillStatus | "ALL">("ALL");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Copy code indicator
  const [hasCopiedCode, setHasCopiedCode] = useState<boolean>(false);

  // PDF downloading indicator
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Modals state
  const [selectedBillIdForDetails, setSelectedBillIdForDetails] = useState<string | null>(null);
  const [selectedBillForDetails, setSelectedBillForDetails] = useState<RentBill | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState<boolean>(false);

  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState<boolean>(false);

  // Resident Announcements state
  const [residentAnnouncements, setResidentAnnouncements] = useState<Announcement[]>([]);
  const [selectedNoticeForModal, setSelectedNoticeForModal] = useState<Announcement | null>(null);

  // Fetch dashboard details & rent records & notices
  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [dashRes, billsRes, noticesRes] = await Promise.allSettled([
        getResidentDashboardAPI(),
        getResidentRentRecordsAPI(),
        getResidentAnnouncementsAPI({ limit: 10 }),
      ]);

      if (dashRes.status === "fulfilled" && dashRes.value.success && dashRes.value.data) {
        setDashboardData(dashRes.value.data);
      } else if (dashRes.status === "rejected") {
        setErrorMessage(
          extractApiErrorMessage(dashRes.reason, "Failed to load resident dashboard details.")
        );
      }

      if (billsRes.status === "fulfilled" && billsRes.value.success && Array.isArray(billsRes.value.data)) {
        setBills(billsRes.value.data);
      }

      if (
        noticesRes.status === "fulfilled" &&
        noticesRes.value.success &&
        Array.isArray(noticesRes.value.data?.announcements)
      ) {
        setResidentAnnouncements(noticesRes.value.data.announcements);
      }
    } catch (err: unknown) {
      setErrorMessage(
        extractApiErrorMessage(err, "Failed to load resident dashboard records")
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Derived properties
  const residentProfile = dashboardData?.profile;
  const tenant = dashboardData?.tenant;
  const stay =
    dashboardData?.bedAssignment ||
    dashboardData?.activeAllocation ||
    dashboardData?.activeBed ||
    dashboardData?.currentStay;

  const financialTerms = useMemo(() => {
    return (
      stay?.financialTerms || {
        rentAmount: stay?.rentAmount,
        depositAmount: stay?.depositAmount,
        maintenanceAmount: stay?.maintenanceAmount,
        dueDayOfMonth: stay?.dueDayOfMonth,
      }
    );
  }, [stay]);

  const fullName = residentProfile
    ? `${residentProfile.firstName} ${residentProfile.lastName || ""}`.trim()
    : "Resident";

  // Financial aggregates
  const financialStats = useMemo(() => {
    let totalDue = 0;
    let totalPaid = 0;
    let overdueCount = 0;

    for (const b of bills) {
      const due =
        b.outstandingAmount ??
        b.balanceAmount ??
        Math.max(0, b.totalAmount - (b.paidAmount || 0));
      totalDue += due;
      totalPaid += b.paidAmount || 0;
      if (b.isOverdue || b.status === "OVERDUE") {
        overdueCount += 1;
      }
    }

    return {
      totalDue,
      totalPaid,
      overdueCount,
      totalBillsCount: bills.length,
    };
  }, [bills]);

  // Filtered bills based on status filter
  const filteredBills = useMemo(() => {
    if (statusFilter === "ALL") return bills;
    return bills.filter((b) => {
      if (statusFilter === "OVERDUE") {
        return b.status === "OVERDUE" || b.isOverdue;
      }
      return b.status === statusFilter;
    });
  }, [bills, statusFilter]);

  // Copy Tenant Code to Clipboard
  const handleCopyTenantCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setHasCopiedCode(true);
    showToastSuccess(`Tenant code "${code}" copied!`);
    setTimeout(() => setHasCopiedCode(false), 2000);
  };

  // Download PDF Receipt
  const handleDownloadReceipt = async (identifier: string) => {
    setDownloadingId(identifier);
    try {
      await downloadReceiptPdfAPI(identifier, `Receipt-${identifier}.pdf`);
      showToastSuccess("Receipt PDF Downloaded");
    } catch (err: unknown) {
      showErrorAlert("Download Failed", extractApiErrorMessage(err));
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* ============================================================== */}
      {/* 1. Header Banner & Actions (FlatX Style)                       */}
      {/* ============================================================== */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 bg-white rounded-3xl border border-[#D9DED7] shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#28513D] flex items-center justify-center text-white shadow-lg shadow-[#28513D]/20 shrink-0">
            <BedDouble size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-[#17251D] tracking-tight leading-none">
                Resident Stay & Accommodation Hub
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7]">
                PG_USER
              </span>
              {tenant && (
                <button
                  onClick={() => handleCopyTenantCode(tenant.code)}
                  title="Click to copy tenant code"
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#F5F1E8] hover:bg-[#F5F1E8] text-slate-700 border border-[#D9DED7] flex items-center gap-1 transition cursor-pointer"
                >
                  <span>{tenant.code}</span>
                  {hasCopiedCode ? (
                    <Check size={10} className="text-[#28513D]" />
                  ) : (
                    <Copy size={10} className="text-slate-400" />
                  )}
                </button>
              )}
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                ● {dashboardData?.user.status || "ACTIVE"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Welcome back, <strong>{fullName}</strong>! View your active bed allocation, room terms, and monthly rent history.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={loadDashboard}
            disabled={isLoading}
            className="h-10 px-3.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-600 hover:text-[#17251D] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            title="Refresh Accommodation Details"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin text-[#28513D]" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={() => navigate("/resident/bills")}
            className="h-10 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-[#28513D]/20 transition cursor-pointer"
          >
            <Receipt size={16} />
            <span>My Rent & Invoices ({financialStats.totalBillsCount})</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </header>

      {/* Error Alert */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5 shadow-2xs">
          <AlertCircle size={16} className="text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. KPI Statistics Ribbon (4 Crisp White Cards)                  */}
      {/* ============================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Card 1: Monthly Rent */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-[#28513D] uppercase tracking-wider block">
            Monthly Rent
          </span>
          <span className="text-2xl font-black text-[#17251D] mt-1 block">
            ₹{(financialTerms.rentAmount || 0).toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-500 block">
            Due on Day {financialTerms.dueDayOfMonth || 5} of month
          </span>
        </div>

        {/* Card 2: Current Stay */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Assigned Bed
          </span>
          <span className="text-2xl font-black text-[#17251D] mt-1 block truncate">
            {stay?.bedNumber ? `Bed ${stay.bedNumber}` : "Not Assigned"}
          </span>
          <span className="text-[11px] text-slate-500 block truncate">
            {stay?.room?.roomNumber
              ? `Room ${stay.room.roomNumber} (${stay.room.roomType || "Sharing"})`
              : "Pending bed allocation"}
          </span>
        </div>

        {/* Card 3: Security Deposit */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Security Deposit
          </span>
          <span className="text-2xl font-black text-[#17251D] mt-1 block">
            ₹{(financialTerms.depositAmount || 0).toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-500 block">
            Refundable deposit balance
          </span>
        </div>

        {/* Card 4: Total Outstanding Balance */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Balance Due
          </span>
          <span
            className={`text-2xl font-black mt-1 block ${
              financialStats.totalDue > 0 ? "text-rose-600" : "text-[#17251D]"
            }`}
          >
            ₹{financialStats.totalDue.toLocaleString()}
          </span>
          <span
            className={`text-[11px] font-semibold block ${
              financialStats.totalDue > 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {financialStats.totalDue > 0
              ? `${financialStats.overdueCount > 0 ? `${financialStats.overdueCount} overdue bill(s)` : "Pending current payment"}`
              : "All cleared to date ✓"}
          </span>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2.5 Notice Board & Announcements Ribbon                        */}
      {/* ============================================================== */}
      {residentAnnouncements.length > 0 && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#D9DED7] shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#D9DED7] pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#28513D]/10 text-[#28513D] flex items-center justify-center">
                <Megaphone size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#17251D] flex items-center gap-2">
                  <span>Notice Board & Announcements</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#28513D] text-white">
                    {residentAnnouncements.length}
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  Important notices, maintenance alerts, and hostel announcements from PG management
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {residentAnnouncements.slice(0, 6).map((notice) => (
              <div
                key={notice._id}
                onClick={() => {
                  setSelectedNoticeForModal(notice);
                  markResidentAnnouncementAsReadAPI(notice._id).catch(() => {});
                }}
                className={`p-4 rounded-2xl border transition-all cursor-pointer hover:shadow-md flex flex-col justify-between ${
                  notice.isPinned
                    ? "bg-[#FDFCF8] border-[#28513D]/40 ring-1 ring-[#28513D]/10"
                    : "bg-white border-[#D9DED7] hover:border-[#28513D]/30"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <AnnouncementCategoryBadge category={notice.category} />
                    {notice.isPinned && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#28513D] bg-[#28513D]/10 px-2 py-0.5 rounded-full">
                        <Pin size={10} className="fill-[#28513D]" /> Pinned
                      </span>
                    )}
                  </div>
                  <h4 className="text-xs font-bold text-[#17251D] line-clamp-1 hover:text-[#28513D]">
                    {notice.title}
                  </h4>
                  <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                    {notice.message}
                  </p>
                </div>

                <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock size={11} />
                    {new Date(notice.createdAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  <span className="text-[#28513D] font-semibold flex items-center gap-0.5">
                    Read Notice →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. Main Accommodation & Financial Agreement Split Layout        */}
      {/* ============================================================== */}
      {isLoading && !dashboardData ? (
        <div className="py-20 text-center text-slate-400 space-y-2 bg-white rounded-3xl border border-[#D9DED7] shadow-2xs">
          <Loader2 size={32} className="animate-spin mx-auto text-[#28513D]" />
          <p className="text-xs font-semibold">Loading your accommodation records...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT 2 COLUMNS: Room & Bed Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Active Bed Allocation Card */}
            <div className="bg-white rounded-3xl p-6 border border-[#D9DED7] shadow-2xs space-y-5">
              <div className="flex items-center justify-between border-b border-[#D9DED7] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#F5F1E8] text-[#28513D] flex items-center justify-center">
                    <BedDouble size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#17251D]">
                      My Allocated Bed & Accommodation
                    </h3>
                    <p className="text-xs text-slate-500">
                      Occupancy details stored on your assigned bed
                    </p>
                  </div>
                </div>

                {stay ? (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] flex items-center gap-1.5">
                    <CheckCircle2 size={13} className="text-[#28513D]" /> Active Allocation
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#F5F1E8] text-slate-600 border border-[#D9DED7] flex items-center gap-1.5">
                    <Clock size={13} /> Awaiting Allocation
                  </span>
                )}
              </div>

              {stay ? (
                <div className="space-y-5">
                  {/* Detailed Room & Bed Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Room Number
                      </span>
                      <p className="text-xl font-black text-[#17251D] flex items-center gap-1.5">
                        <DoorOpen size={18} className="text-[#28513D]" />
                        {stay.room?.roomNumber || "—"}
                      </p>
                      <span className="text-xs text-slate-500 font-medium">
                        {stay.room?.roomType || "Sharing Room"}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Assigned Bed
                      </span>
                      <p className="text-xl font-black text-[#17251D] flex items-center gap-1.5">
                        <BedDouble size={18} className="text-[#28513D]" />
                        Bed {stay.bedNumber}
                      </p>
                      <span className="text-xs text-slate-500 font-medium">
                        Capacity: {stay.room?.sharingCount || 1} Bed(s)
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-0.5 col-span-2 sm:col-span-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Building & Floor
                      </span>
                      <p className="text-base font-bold text-[#17251D] flex items-center gap-1.5 truncate">
                        <Layers size={16} className="text-[#28513D] shrink-0" />
                        {stay.floor?.name || `Floor ${stay.floor?.floorNumber || 1}`}
                      </p>
                      <span className="text-xs text-slate-500 font-medium truncate">
                        {stay.building?.name || "Main Wing"}
                      </span>
                    </div>
                  </div>

                  {/* Property Details Card */}
                  {stay.property && (
                    <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#17251D] flex items-center gap-1.5 text-sm">
                          <Building2 size={16} className="text-[#28513D]" />
                          {stay.property.name}
                        </span>
                        {stay.property.pgType && (
                          <span className="px-2 py-0.5 rounded-full bg-white text-[#28513D] font-bold text-[10px] border border-[#D9DED7]">
                            {stay.property.pgType}
                          </span>
                        )}
                      </div>

                      {stay.property.address && (
                        <p className="text-slate-600 flex items-center gap-1.5">
                          <MapPin size={13} className="text-slate-400 shrink-0" />
                          {[
                            stay.property.address.street,
                            stay.property.address.city,
                            stay.property.address.state,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      )}

                      {stay.property.contact && (
                        <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-[#D9DED7] text-slate-700">
                          {stay.property.contact.phone && (
                            <a
                              href={`tel:${stay.property.contact.phone}`}
                              className="flex items-center gap-1 font-mono hover:text-[#28513D] transition"
                            >
                              <Phone size={12} className="text-[#28513D]" />
                              {stay.property.contact.phone}
                            </a>
                          )}
                          {stay.property.contact.email && (
                            <a
                              href={`mailto:${stay.property.contact.email}`}
                              className="flex items-center gap-1 hover:text-[#28513D] transition"
                            >
                              <Mail size={12} className="text-[#28513D]" />
                              {stay.property.contact.email}
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Room Amenities */}
                  {stay.room?.amenities && stay.room.amenities.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                        Included Room Amenities
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {stay.room.amenities.map((item, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1.5 rounded-xl bg-[#F5F1E8] border border-[#D9DED7] text-slate-700 text-xs font-semibold flex items-center gap-1.5"
                          >
                            <CheckCircle2 size={13} className="text-[#28513D]" />
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-8 text-center bg-[#F5F1E8] rounded-3xl border border-dashed border-[#D9DED7] space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                    <BedDouble size={30} />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-base font-bold text-slate-800">
                      Unallocated / Join New PG
                    </h4>
                    <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                      You are currently unallocated or have officially vacated your previous bed. When you move into a new partner PG, ask your new manager for their Property Code to link your profile.
                    </p>
                  </div>

                  <div className="max-w-xs mx-auto pt-2">
                    <button
                      type="button"
                      onClick={() => navigate("/lookup")}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#28513D] hover:brightness-110 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-[#28513D]/20 transition-all"
                    >
                      <Building2 size={15} />
                      <span>Look Up Partner PG Property</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT 1 COLUMN: Financial Terms & Resident Account Profile */}
          <div className="space-y-6">
            {/* Financial Lease Agreement Card */}
            <div className="bg-white rounded-3xl p-6 border border-[#D9DED7] shadow-2xs space-y-4">
              <div className="flex items-center gap-3 border-b border-[#D9DED7] pb-3.5">
                <div className="w-10 h-10 rounded-2xl bg-[#F5F1E8] text-[#28513D] flex items-center justify-center">
                  <CreditCard size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#17251D]">
                    Financial Agreement Terms
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Agreement stored directly on your bed
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="p-3 bg-[#F5F1E8] rounded-2xl border border-[#D9DED7] flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Monthly Rent:</span>
                  <span className="font-black text-[#17251D] text-sm">
                    ₹{(financialTerms.rentAmount || 0).toLocaleString()}
                  </span>
                </div>

                <div className="p-3 bg-[#F5F1E8] rounded-2xl border border-[#D9DED7] flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Maintenance Fee:</span>
                  <span className="font-black text-[#17251D] text-sm">
                    ₹{(financialTerms.maintenanceAmount || 0).toLocaleString()}
                  </span>
                </div>

                <div className="p-3 bg-[#F5F1E8] rounded-2xl border border-[#D9DED7] flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Security Deposit:</span>
                  <span className="font-black text-[#17251D] text-sm">
                    ₹{(financialTerms.depositAmount || 0).toLocaleString()}
                  </span>
                </div>

                <div className="p-3 bg-[#F5F1E8]/70 rounded-2xl border border-[#D9DED7] flex items-center justify-between">
                  <span className="text-[#28513D] font-semibold">Monthly Due Date:</span>
                  <span className="font-black text-[#17251D] flex items-center gap-1 text-sm">
                    <Calendar size={13} className="text-[#28513D]" />
                    Day {financialTerms.dueDayOfMonth || 5}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-[#F5F1E8]/50 rounded-2xl border border-[#D9DED7] text-[11px] text-slate-800 space-y-1">
                <p className="font-semibold text-[#28513D] flex items-center gap-1">
                  <ShieldCheck size={13} className="text-[#28513D]" />
                  Automated Billing Protection
                </p>
                <p className="leading-relaxed text-slate-600">
                  Monthly bills are generated on your assigned monthly schedule. No manual configurations required.
                </p>
              </div>
            </div>

            {/* Resident Profile Card */}
            <div className="bg-white rounded-3xl p-6 border border-[#D9DED7] shadow-2xs space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#28513D] text-white flex items-center justify-center font-extrabold text-lg shadow-sm shadow-[#28513D]/20">
                  {fullName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-[#17251D] truncate">
                    {fullName}
                  </h4>
                  <p className="text-xs text-slate-500 font-mono truncate">
                    {dashboardData?.user.mobile}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-[#F5F1E8] rounded-2xl border border-[#D9DED7] text-xs space-y-2 text-slate-600">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">User Role:</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7]">
                    PG_USER
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Status:</span>
                  <span className="font-bold text-emerald-700">
                    {dashboardData?.user.status || "ACTIVE"}
                  </span>
                </div>
                {tenant && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Tenant Code:</span>
                    <button
                      onClick={() => handleCopyTenantCode(tenant.code)}
                      className="font-mono font-bold text-slate-900 hover:text-[#28513D] flex items-center gap-1 cursor-pointer transition"
                    >
                      <span>{tenant.code}</span>
                      <Copy size={11} className="text-slate-400" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 4. Tenant Rent Records Table (FlatX Style)                      */}
      {/* ============================================================== */}
      <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-2xs overflow-hidden">
        {/* Table Header Toolbar */}
        <div className="p-5 border-b border-[#D9DED7] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F5F1E8] text-[#28513D] flex items-center justify-center">
              <Receipt size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#17251D]">
                Recent Rent Invoices & Statements
              </h3>
              <p className="text-xs text-slate-500">
                Monthly rent statements generated for your accommodation stay
              </p>
            </div>
          </div>

          {/* Status Filter Pills */}
          <div className="flex items-center gap-1 bg-[#F5F1E8] p-1 rounded-xl border border-[#D9DED7] text-xs">
            {(["ALL", "PENDING", "PARTIALLY_PAID", "PAID", "OVERDUE"] as const).map(
              (status) => {
                const isSelected = statusFilter === status;

                return (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status as RentBillStatus | "ALL")}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      isSelected
                        ? "bg-[#28513D] text-white shadow-xs font-bold"
                        : "text-slate-600 hover:text-[#17251D]"
                    }`}
                  >
                    {status}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* Invoices Table Body */}
        {isLoading && bills.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-2">
            <Loader2 size={28} className="animate-spin mx-auto text-[#28513D]" />
            <p className="text-xs font-semibold">Loading rent records...</p>
          </div>
        ) : filteredBills.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Receipt size={32} className="mx-auto text-slate-300" />
            <p className="text-sm font-semibold text-slate-800">No rent records found</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              No bills matching status filter "{statusFilter}". Statements will be generated automatically according to your lease terms.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-[#F5F1E8] text-[10px] uppercase font-bold text-slate-500 border-b border-[#D9DED7]">
                <tr>
                  <th className="py-3 px-4">Bill # / Period</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Invoiced</th>
                  <th className="py-3 px-4 text-right">Paid</th>
                  <th className="py-3 px-4 text-right">Balance Due</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBills.map((bill) => {
                  const balance =
                    bill.outstandingAmount ??
                    bill.balanceAmount ??
                    Math.max(0, bill.totalAmount - (bill.paidAmount || 0));

                  const hasReceipt = (bill.paidAmount || 0) > 0;
                  const receiptIdentifier = bill.billNumber || bill._id;

                  return (
                    <tr key={bill._id} className="hover:bg-[#F5F1E8]/50 transition">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-[#F5F1E8] text-[#28513D] flex items-center justify-center font-bold">
                            <Receipt size={15} />
                          </div>
                          <div>
                            <span className="font-semibold text-[#17251D] block font-mono">
                              #{bill.billNumber || bill._id.slice(-6)}
                            </span>
                            <span className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Calendar size={10} /> {bill.monthPeriod}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-medium text-slate-700">
                        {bill.dueDate ? new Date(bill.dueDate).toLocaleDateString() : "—"}
                      </td>

                      <td className="py-3.5 px-4 text-right font-bold text-[#17251D]">
                        ₹{bill.totalAmount.toLocaleString()}
                      </td>

                      <td className="py-3.5 px-4 text-right font-bold text-slate-700">
                        ₹{(bill.paidAmount || 0).toLocaleString()}
                      </td>

                      <td className="py-3.5 px-4 text-right font-black">
                        <span
                          className={
                            balance > 0 ? "text-rose-600" : "text-slate-700"
                          }
                        >
                          ₹{balance.toLocaleString()}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {bill.status === "PAID" ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            ● PAID
                          </span>
                        ) : bill.status === "OVERDUE" || bill.isOverdue ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center gap-1">
                            <AlertTriangle size={10} /> OVERDUE
                          </span>
                        ) : bill.status === "PARTIALLY_PAID" || bill.status === "PARTIAL" ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            ● PARTIAL
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            ● PENDING
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedBillForDetails(bill);
                              setSelectedBillIdForDetails(bill._id);
                              setIsDetailsModalOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold flex items-center gap-1 transition cursor-pointer shadow-2xs"
                          >
                            <Eye size={12} /> View Bill
                          </button>

                          {hasReceipt && (
                            <>
                              <button
                                onClick={() => {
                                  setSelectedReceiptId(receiptIdentifier);
                                  setIsReceiptModalOpen(true);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-[#F5F1E8] hover:bg-[#F0D8C0] border border-[#D9DED7] text-[#28513D] text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                              >
                                <FileCheck2 size={12} /> Receipt
                              </button>

                              <button
                                onClick={() => handleDownloadReceipt(receiptIdentifier)}
                                disabled={downloadingId === receiptIdentifier}
                                className="p-1.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 transition cursor-pointer disabled:opacity-50 shadow-2xs"
                                title="Download A4 PDF receipt"
                              >
                                {downloadingId === receiptIdentifier ? (
                                  <Loader2 size={13} className="animate-spin text-[#28513D]" />
                                ) : (
                                  <Download size={13} />
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bill Details Modal */}
      <BillDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedBillForDetails(null);
          setSelectedBillIdForDetails(null);
        }}
        billId={selectedBillIdForDetails}
        initialBill={selectedBillForDetails}
        onOpenAdjustModal={() => { }}
      />

      {/* Receipt Modal */}
      <ReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => {
          setIsReceiptModalOpen(false);
          setSelectedReceiptId(null);
        }}
        identifier={selectedReceiptId}
      />

      {/* Resident Announcement Detail Modal */}
      {selectedNoticeForModal && (
        <Modal
          isOpen={!!selectedNoticeForModal}
          onClose={() => setSelectedNoticeForModal(null)}
          title={
            <div className="flex items-center gap-2 flex-wrap">
              <span>{selectedNoticeForModal.title}</span>
              {selectedNoticeForModal.isPinned && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#28513D]/10 text-[#28513D] flex items-center gap-1">
                  <Pin size={10} /> Pinned
                </span>
              )}
            </div>
          }
          subtitle={
            <div className="flex items-center gap-2 mt-1">
              <AnnouncementCategoryBadge category={selectedNoticeForModal.category} />
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <Clock size={12} />
                {new Date(selectedNoticeForModal.createdAt).toLocaleString(undefined, {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
            </div>
          }
          icon={Megaphone}
          maxWidth="max-w-xl"
        >
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] text-xs text-[#17251D] leading-relaxed whitespace-pre-wrap">
              {selectedNoticeForModal.message}
            </div>

            {selectedNoticeForModal.propertyId?.name && (
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Building2 size={13} className="text-[#28513D]" />
                <span>
                  Notice for: <strong>{selectedNoticeForModal.propertyId.name}</strong>
                </span>
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-[#D9DED7]">
              <button
                type="button"
                onClick={() => setSelectedNoticeForModal(null)}
                className="h-9 px-4 rounded-xl bg-[#28513D] text-white text-xs font-bold hover:bg-[#19382A] transition cursor-pointer"
              >
                Close Notice
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ResidentDashboardPage;
