import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Bell,
  AlertTriangle,
  Clock,
  Search,
  RefreshCw,
  Copy,
  Check,
  Eye,
  Sliders,
  Phone,
  Loader2,
} from "lucide-react";
import type { RentReminderItem, RentBill } from "../../../types/rent.types";
import { getRentRemindersAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess } from "../../../lib/sweetalert";
import { formatDueDate } from "../../../utils/dateUtils";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface RentRemindersTabProps {
  onOpenDetails: (billId: string, initialBill?: RentBill) => void;
  onOpenAdjust: (bill: RentBill) => void;
}

export const RentRemindersTab: React.FC<RentRemindersTabProps> = ({
  onOpenDetails,
  onOpenAdjust,
}) => {
  const [reminders, setReminders] = useState<RentReminderItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadReminders = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await getRentRemindersAPI();
      if (res.success && Array.isArray(res.data)) {
        setReminders(res.data);
      } else {
        setReminders([]);
      }
    } catch (err: unknown) {
      setErrorMessage(
        extractApiErrorMessage(err, "Failed to load overdue rent reminders")
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReminders();
  }, [loadReminders]);

  // Filtered Reminders
  const filteredReminders = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return reminders;

    return reminders.filter((item) => {
      const name = item.user?.profile
        ? `${item.user.profile.firstName || ""} ${item.user.profile.lastName || ""}`.toLowerCase()
        : "";
      const mobile = item.user?.mobile ? item.user.mobile.toLowerCase() : "";
      const room = item.room?.roomNumber?.toLowerCase() || "";
      const billNum = item.billNumber?.toLowerCase() || "";
      const prop = item.property?.name?.toLowerCase() || "";

      return (
        name.includes(q) ||
        mobile.includes(q) ||
        room.includes(q) ||
        billNum.includes(q) ||
        prop.includes(q)
      );
    });
  }, [reminders, searchQuery]);

  // Aggregate stats
  const totalOverdueBalance = useMemo(() => {
    return reminders.reduce((acc, r) => {
      const bal =
        r.balanceAmount ??
        r.outstandingAmount ??
        Math.max(0, (r.totalAmount || 0) - (r.paidAmount || 0));
      return acc + (bal || 0);
    }, 0);
  }, [reminders]);

  const maxOverdueDays = useMemo(() => {
    return reminders.reduce((acc, r) => Math.max(acc, r.overdueDays || 0), 0);
  }, [reminders]);

  const handleCopyReminder = (item: RentReminderItem) => {
    const residentName = item.user?.profile
      ? `${item.user.profile.firstName || ""} ${item.user.profile.lastName || ""}`.trim()
      : (typeof item.user === "object" && (item.user as any)?.name)
      ? (item.user as any).name
      : "Resident";
    const propertyName = item.property?.name || "your PG accommodation";
    const dueDateFormatted = item.dueDate ? formatDueDate(item.dueDate) : "due date";
    const balance =
      item.balanceAmount ??
      item.outstandingAmount ??
      Math.max(0, (item.totalAmount || 0) - (item.paidAmount || 0));

    const text = `Hello ${residentName},\nThis is a friendly rent reminder from ${propertyName}.\nYour rent invoice for ${item.monthPeriod} of ₹${balance.toLocaleString()} was due on ${dueDateFormatted} (${item.overdueDays || 0} days overdue).\nKindly clear the pending dues to avoid additional late fees. Thank you!`;

    navigator.clipboard.writeText(text);
    setCopiedId(item._id);
    showToastSuccess("Reminder copied to clipboard!", "Ready to paste in WhatsApp / SMS");
    setTimeout(() => {
      setCopiedId(null);
    }, 2500);
  };

  const getSeverityBadge = (days: number) => {
    if (days >= 15) {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300 flex items-center gap-1">
          <AlertTriangle size={12} /> {days} Days Overdue (Critical)
        </span>
      );
    }
    if (days >= 7) {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
          <Clock size={12} /> {days} Days Overdue
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-800 border border-blue-200 flex items-center gap-1">
        <Clock size={12} /> {days} Days Overdue (Recent)
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Insights Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Overdue Accounts
            </p>
            <p className="text-xl font-extrabold text-slate-900 mt-0.5">
              {reminders.length} Residents
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F5F1E8] text-[#28513D] flex items-center justify-center shrink-0 border border-[#D9DED7]">
            <Bell size={20} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Overdue Dues
            </p>
            <p className="text-xl font-extrabold text-[#28513D] mt-0.5">
              ₹{totalOverdueBalance.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Clock size={20} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Max Overdue Delay
            </p>
            <p className="text-xl font-extrabold text-[#17251D] mt-0.5">
              {maxOverdueDays} Days
            </p>
          </div>
        </div>
      </div>

      {/* Filter and Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#D9DED7] shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-3 text-slate-400" size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search overdue resident, room, phone..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#D9DED7] text-xs focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={loadReminders}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl border border-[#D9DED7] text-slate-700 hover:bg-[#F5F1E8] hover:text-[#28513D] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin text-[#28513D]" : ""} />
            Sync Overdue Statuses
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-2">
          <AlertTriangle size={18} className="text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Reminders List */}
      {isLoading && reminders.length === 0 ? (
        <div className="py-16 text-center text-slate-400 space-y-3 bg-white rounded-3xl border border-[#D9DED7]">
          <Loader2 size={32} className="animate-spin mx-auto text-[#28513D]" />
          <p className="text-xs font-semibold">Scanning and calculating overdue rent records...</p>
        </div>
      ) : filteredReminders.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-[#D9DED7] p-8 space-y-3">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center">
            <Check size={26} />
          </div>
          <h3 className="text-sm font-bold text-[#17251D]">No Overdue Bills Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            All resident rent invoices for active periods are fully settled or within their allowed due payment window!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredReminders.map((item, idx) => {
            const itemKey =
              item._id ||
              (typeof item.billId === "string" ? item.billId : (item.billId as any)?._id) ||
              (typeof item.user === "object" && item.user?._id ? `${item.user._id}-${item.monthPeriod}` : null) ||
              `reminder-${idx}`;

            const residentName = item.user?.profile
              ? `${item.user.profile.firstName || ""} ${item.user.profile.lastName || ""}`.trim()
              : (typeof item.user === "object" && (item.user as any)?.name)
              ? (item.user as any).name
              : "Resident";

            const balance =
              item.balanceAmount ??
              item.outstandingAmount ??
              Math.max(0, (item.totalAmount || 0) - (item.paidAmount || 0));

            return (
              <div
                key={itemKey}
                className="bg-white rounded-2xl border border-[#D9DED7] shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between space-y-4"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-[#17251D]">{residentName}</h4>
                      {getSeverityBadge(item.overdueDays || 0)}
                    </div>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5 font-mono">
                      <Phone size={12} className="text-slate-400" />
                      {formatPhoneDisplay(item.user?.mobile) || "—"}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      Balance Due
                    </span>
                    <span className="text-base font-extrabold text-rose-600">
                      ₹{balance.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                {/* Details Pills */}
                <div className="grid grid-cols-2 gap-2 text-xs bg-[#F5F1E8] p-3 rounded-xl border border-[#D9DED7]">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Location
                    </span>
                    <span className="font-semibold text-slate-800">
                      {item.property?.name || "PG"} • Rm {item.room?.roomNumber || "—"}, Bed {item.bed?.bedNumber || "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Period & Due Date
                    </span>
                    <span className="font-semibold text-slate-800">
                      {item.monthPeriod} (Due: {formatDueDate(item.dueDate)})
                    </span>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#D9DED7] text-xs">
                  <button
                    onClick={() => handleCopyReminder(item)}
                    className="px-3 py-1.5 rounded-lg border border-[#D9DED7] hover:bg-[#F5F1E8] hover:border-[#D9DED7] hover:text-[#28513D] font-semibold flex items-center gap-1.5 transition cursor-pointer text-slate-700"
                  >
                    {copiedId === item._id ? (
                      <>
                        <Check size={13} className="text-emerald-600" />
                        <span className="text-emerald-700">Copied Text</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} />
                        <span>Copy Reminder</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5">
                    {(() => {
                      const resolvedBillId =
                        typeof item.billId === "object" && (item.billId as any)?._id
                          ? String((item.billId as any)._id)
                          : typeof item.billId === "string" && item.billId.trim()
                          ? item.billId.trim()
                          : typeof item._id === "string"
                          ? item._id.trim()
                          : String(item._id || "");

                      const populatedBill =
                        typeof item.billId === "object" && item.billId !== null
                          ? (item.billId as any)
                          : null;

                      const pseudoBill: RentBill = {
                        _id: resolvedBillId,
                        billNumber:
                          populatedBill?.billNumber ||
                          item.billNumber ||
                          (resolvedBillId ? `#${resolvedBillId.slice(-6)}` : undefined),
                        monthPeriod: populatedBill?.monthPeriod || item.monthPeriod,
                        propertyId:
                          populatedBill?.propertyId ||
                          (item.property && typeof item.property === "object" ? item.property : "") ||
                          "",
                        roomId:
                          populatedBill?.roomId ||
                          (item.room && typeof item.room === "object" ? item.room : "") ||
                          "",
                        bedId:
                          populatedBill?.bedId ||
                          (item.bed && typeof item.bed === "object" ? item.bed : "") ||
                          "",
                        userId:
                          populatedBill?.userId ||
                          (typeof item.user === "object" && item.user !== null
                            ? (item.user as any)
                            : typeof item.user === "string"
                            ? item.user
                            : ""),
                        baseRent:
                          populatedBill?.baseRent ??
                          item.baseRent ??
                          item.totalAmount ??
                          balance,
                        maintenanceAmount:
                          populatedBill?.maintenanceAmount ??
                          item.maintenanceAmount ??
                          0,
                        lateFee: populatedBill?.lateFee ?? item.lateFee ?? 0,
                        totalAmount:
                          populatedBill?.totalAmount ??
                          item.totalAmount ??
                          balance,
                        paidAmount: populatedBill?.paidAmount ?? item.paidAmount ?? 0,
                        balanceAmount: populatedBill?.balanceAmount ?? balance,
                        outstandingAmount:
                          populatedBill?.outstandingAmount ??
                          populatedBill?.balanceAmount ??
                          balance,
                        dueDate: populatedBill?.dueDate || item.dueDate,
                        status: populatedBill?.status || item.status || "OVERDUE",
                      };

                      return (
                        <>
                          <button
                            onClick={() => onOpenDetails(resolvedBillId, pseudoBill)}
                            className="px-3 py-1.5 rounded-lg bg-[#F5F1E8] hover:bg-[#F5F1E8] text-slate-800 hover:text-[#28513D] font-bold flex items-center gap-1 transition cursor-pointer border border-[#D9DED7]"
                            title="Inspect Invoice"
                          >
                            <Eye size={13} /> View
                          </button>
                          <button
                            onClick={() => onOpenAdjust(pseudoBill)}
                            className="px-3 py-1.5 rounded-lg bg-[#28513D] hover:bg-[#19382A] text-white font-bold flex items-center gap-1 transition cursor-pointer shadow-sm shadow-[#28513D]/20"
                            title="Apply Late Fee or Adjustment"
                          >
                            <Sliders size={13} /> Adjust
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
