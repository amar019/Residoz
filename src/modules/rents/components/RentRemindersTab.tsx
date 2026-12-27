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
  CreditCard,
} from "lucide-react";
import type { RentReminderItem, RentBill } from "../../../types/rent.types";
import { getRentRemindersAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showErrorAlert, showToastSuccess } from "../../../lib/sweetalert";
import { formatDueDate, parseCalendarDate } from "../../../utils/dateUtils";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import { WhatsAppIcon } from "../../../components/common/WhatsAppIcon";
import {
  buildWhatsAppChatUrl,
  openWhatsAppShareLink,
} from "../../../utils/whatsappShare";
import { formatMonthPeriodLabel } from "./RentBillStatusBadge";

interface RentRemindersTabProps {
  onOpenDetails: (billId: string, initialBill?: RentBill) => void;
  onOpenAdjust: (bill: RentBill) => void;
  onOpenRecordPayment?: (bill: RentBill) => void;
  selectedPropertyId?: string;
  refreshTrigger?: number;
}

const getItemBalance = (item: RentReminderItem): number =>
  item.balanceAmount ??
  item.outstandingAmount ??
  Math.max(0, (item.totalAmount || 0) - (item.paidAmount || 0));

const getResidentName = (item: RentReminderItem): string => {
  if (item.user?.profile) {
    const full = `${item.user.profile.firstName || ""} ${item.user.profile.lastName || ""}`.trim();
    if (full) return full;
  }
  if (typeof item.user === "object" && (item.user as any)?.name) {
    return String((item.user as any).name);
  }
  return "Resident";
};

const getResidentKey = (item: RentReminderItem): string => {
  if (item.user?._id) return String(item.user._id);
  if (item.user?.mobile) return String(item.user.mobile);
  return getResidentName(item);
};

const computeOverdueDays = (item: RentReminderItem): number => {
  if (typeof item.overdueDays === "number" && item.overdueDays > 0) {
    return Math.floor(item.overdueDays);
  }
  const parsedDue = parseCalendarDate(item.dueDate);
  if (!parsedDue) return 0;

  const now = new Date();
  const dueMidnight = Date.UTC(parsedDue.year, parsedDue.month, parsedDue.date);
  const todayMidnight = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const diffDays = Math.floor(
    (todayMidnight - dueMidnight) / (1000 * 60 * 60 * 24),
  );
  return Math.max(0, diffDays);
};

const getItemKey = (item: RentReminderItem, idx: number): string =>
  item._id ||
  (typeof item.billId === "string" ? item.billId : (item.billId as any)?._id) ||
  (typeof item.user === "object" && item.user?._id
    ? `${item.user._id}-${item.monthPeriod}`
    : null) ||
  `reminder-${idx}`;

const buildPseudoBill = (
  item: RentReminderItem,
  balance: number,
): { resolvedBillId: string; pseudoBill: RentBill } => {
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
      (item.property && typeof item.property === "object"
        ? item.property
        : "") ||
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
      populatedBill?.baseRent ?? item.baseRent ?? item.totalAmount ?? balance,
    maintenanceAmount:
      populatedBill?.maintenanceAmount ?? item.maintenanceAmount ?? 0,
    lateFee: populatedBill?.lateFee ?? item.lateFee ?? 0,
    totalAmount: populatedBill?.totalAmount ?? item.totalAmount ?? balance,
    paidAmount: populatedBill?.paidAmount ?? item.paidAmount ?? 0,
    balanceAmount: populatedBill?.balanceAmount ?? balance,
    outstandingAmount:
      populatedBill?.outstandingAmount ??
      populatedBill?.balanceAmount ??
      balance,
    dueDate: populatedBill?.dueDate || item.dueDate,
    status: populatedBill?.status || item.status || "OVERDUE",
  };

  return { resolvedBillId, pseudoBill };
};

export const RentRemindersTab: React.FC<RentRemindersTabProps> = ({
  onOpenDetails,
  onOpenAdjust,
  onOpenRecordPayment,
  selectedPropertyId = "",
  refreshTrigger = 0,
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
        extractApiErrorMessage(err, "Failed to load overdue rent reminders"),
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReminders();
  }, [loadReminders, refreshTrigger]);

  const propertyScopedReminders = useMemo(() => {
    if (!selectedPropertyId) return reminders;
    return reminders.filter((item) => {
      const itemPropId = (item.property as { _id?: string } | undefined)?._id;
      return !itemPropId || itemPropId === selectedPropertyId;
    });
  }, [reminders, selectedPropertyId]);

  const filteredReminders = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return propertyScopedReminders
      .filter((item) => {
        if (!q) return true;
        const name = getResidentName(item).toLowerCase();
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
      })
      .map((item, idx) => ({
        item,
        itemKey: getItemKey(item, idx),
        overdueDays: computeOverdueDays(item),
        balance: getItemBalance(item),
      }))
      .sort((a, b) => {
        if (b.overdueDays !== a.overdueDays)
          return b.overdueDays - a.overdueDays;
        return b.balance - a.balance;
      });
  }, [propertyScopedReminders, searchQuery]);

  const stats = useMemo(() => {
    const residentKeys = new Set<string>();
    let totalOverdueBalance = 0;
    let maxOverdueDays = 0;

    for (const r of propertyScopedReminders) {
      residentKeys.add(getResidentKey(r));
      totalOverdueBalance += getItemBalance(r);
      const days = computeOverdueDays(r);
      if (days > maxOverdueDays) maxOverdueDays = days;
    }

    return {
      billCount: propertyScopedReminders.length,
      uniqueResidentCount: residentKeys.size,
      totalOverdueBalance,
      maxOverdueDays,
    };
  }, [propertyScopedReminders]);

  const buildReminderText = (item: RentReminderItem) => {
    const residentName = getResidentName(item);
    const propertyName = item.property?.name || "your PG accommodation";
    const dueDateFormatted = item.dueDate
      ? formatDueDate(item.dueDate)
      : "due date";
    const balance = getItemBalance(item);
    const overdueDays = computeOverdueDays(item);
    const overduePhrase =
      overdueDays > 0
        ? `(${overdueDays} ${overdueDays === 1 ? "day" : "days"} overdue)`
        : "(overdue)";

    return `Hello ${residentName},\nThis is a friendly rent reminder from ${propertyName}.\nYour rent invoice for ${formatMonthPeriodLabel(item.monthPeriod)} of ₹${balance.toLocaleString("en-IN")} was due on ${dueDateFormatted} ${overduePhrase}.\nKindly clear the pending dues at your earliest convenience. Thank you!`;
  };

  const handleCopyReminder = (item: RentReminderItem, itemKey: string) => {
    navigator.clipboard.writeText(buildReminderText(item));
    setCopiedId(itemKey);
    showToastSuccess(
      "Reminder copied to clipboard!",
      "Ready to paste in WhatsApp / SMS",
    );
    setTimeout(() => {
      setCopiedId(null);
    }, 2500);
  };

  const handleOpenWhatsAppReminder = (item: RentReminderItem) => {
    const phone = item.user?.mobile;
    const whatsappUrl = buildWhatsAppChatUrl(phone, buildReminderText(item));
    if (!whatsappUrl) {
      showErrorAlert(
        "Invalid Phone Number",
        "No valid mobile number is saved for this resident. You can copy the reminder text instead.",
      );
      return;
    }
    openWhatsAppShareLink(whatsappUrl);
    showToastSuccess(
      "WhatsApp opened",
      "Send the pre-filled message in WhatsApp to notify the resident.",
    );
  };

  const getSeverityBadge = (days: number) => {
    if (days >= 15) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap">
          <AlertTriangle size={11} /> {days}d overdue
        </span>
      );
    }
    if (days >= 7) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
          <Clock size={11} /> {days}d overdue
        </span>
      );
    }
    if (days > 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
          <Clock size={11} /> {days}d overdue
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap">
        <Clock size={11} /> Overdue
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
            <AlertTriangle size={18} />
          </div>
          <div>
            <p className="text-[10.5px] font-semibold text-[#5C6B62] uppercase tracking-wider">
              Overdue Bills
            </p>
            <p className="text-xl font-black text-[#17251D] mt-0.5 tabular-nums">
              {stats.billCount}
            </p>
            <p className="text-[11px] text-[#6B7A71]">
              {stats.uniqueResidentCount}{" "}
              {stats.uniqueResidentCount === 1 ? "resident" : "residents"}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EEF5F0] text-[#164E35] border border-[#D8E7DD] flex items-center justify-center shrink-0">
            <Bell size={18} />
          </div>
          <div>
            <p className="text-[10.5px] font-semibold text-[#5C6B62] uppercase tracking-wider">
              Total Overdue Dues
            </p>
            <p className="text-xl font-black text-[#164E35] mt-0.5 tabular-nums">
              ₹{stats.totalOverdueBalance.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
            <Clock size={18} />
          </div>
          <div>
            <p className="text-[10.5px] font-semibold text-[#5C6B62] uppercase tracking-wider">
              Max Overdue Delay
            </p>
            <p className="text-xl font-black text-[#17251D] mt-0.5 tabular-nums">
              {stats.maxOverdueDays}{" "}
              {stats.maxOverdueDays === 1 ? "Day" : "Days"}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-white p-3 rounded-2xl border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C8A81] pointer-events-none"
            size={14}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search overdue resident, room, phone..."
            className="w-full h-9 pl-8.5 pr-3 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] focus:bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition"
          />
        </div>

        <button
          type="button"
          onClick={loadReminders}
          disabled={isLoading}
          className="h-9 px-3.5 rounded-xl border border-[#DCE5DF] bg-white hover:bg-[#F4F7F5] text-[#17251D] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 shrink-0"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {errorMessage && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-2">
          <AlertTriangle size={15} className="text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Overdue Table */}
      <div className="bg-white rounded-2xl border border-[#DCE5DF] overflow-hidden shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
        {isLoading && reminders.length === 0 ? (
          <div className="divide-y divide-[#EDF1EE] p-4 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-4 pt-2 first:pt-0"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="h-3.5 w-36 bg-[#F0F2EF] rounded animate-pulse" />
                  <div className="h-3 w-48 bg-[#F0F2EF] rounded animate-pulse" />
                </div>
                <div className="h-5 w-20 bg-[#F0F2EF] rounded-md animate-pulse" />
                <div className="h-7 w-28 bg-[#F0F2EF] rounded-lg animate-pulse" />
              </div>
            ))}
          </div>
        ) : filteredReminders.length === 0 ? (
          <div className="py-12 text-center px-4 space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF5F0] text-[#164E35] mx-auto flex items-center justify-center">
              <Check size={22} />
            </div>
            <h3 className="text-sm font-bold text-[#17251D]">
              No Overdue Bills Found
            </h3>
            <p className="text-xs text-[#5C6B62] max-w-sm mx-auto">
              All resident rent invoices are settled or within their due window.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-[#F4F7F5] border-b border-[#DCE5DF] text-[10.5px] font-bold uppercase tracking-wider text-[#5C6B62]">
                <tr>
                  <th className="py-3 px-4">Resident</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Period &amp; Due</th>
                  <th className="py-3 px-4">Overdue</th>
                  <th className="py-3 px-4 text-right">Balance Due</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EE]">
                {filteredReminders.map(
                  ({ item, itemKey, overdueDays, balance }) => {
                    const residentName = getResidentName(item);
                    const { resolvedBillId, pseudoBill } = buildPseudoBill(
                      item,
                      balance,
                    );
                    const isCopied = copiedId === itemKey;

                    return (
                      <tr
                        key={itemKey}
                        className="hover:bg-[#F8FAF8] transition-colors"
                      >
                        <td className="py-3 px-4">
                          <span className="font-bold text-[#17251D] block">
                            {residentName}
                          </span>
                          <span className="text-[11px] text-[#5C6B62] flex items-center gap-1 font-mono mt-0.5">
                            <Phone size={11} className="text-[#7C8A81]" />
                            {formatPhoneDisplay(item.user?.mobile) || "—"}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          {!selectedPropertyId && item.property?.name && (
                            <span className="font-semibold text-[#17251D] block">
                              {item.property.name}
                            </span>
                          )}
                          <span className="text-[11px] text-[#5C6B62]">
                            Rm {item.room?.roomNumber || "—"} · Bed{" "}
                            {item.bed?.bedNumber || "—"}
                          </span>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-semibold text-[#17251D] block">
                            {formatMonthPeriodLabel(item.monthPeriod)}
                          </span>
                          <span className="text-[11px] text-[#5C6B62]">
                            Due {formatDueDate(item.dueDate)}
                          </span>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          {getSeverityBadge(overdueDays)}
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap font-black text-rose-700 text-[13px] tabular-nums">
                          ₹{balance.toLocaleString("en-IN")}
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenWhatsAppReminder(item)}
                              disabled={!item.user?.mobile}
                              className="h-7 px-2.5 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] disabled:opacity-40 text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                              title={
                                item.user?.mobile
                                  ? "Open pre-filled WhatsApp reminder"
                                  : "No mobile number saved"
                              }
                            >
                              <WhatsAppIcon size={12} />
                              <span>WhatsApp</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopyReminder(item, itemKey)}
                              className="h-7 w-7 rounded-lg border border-[#DCE5DF] bg-white hover:bg-[#F4F7F5] hover:text-[#164E35] text-[#5C6B62] inline-flex items-center justify-center transition cursor-pointer"
                              title={
                                isCopied ? "Copied" : "Copy reminder text"
                              }
                            >
                              {isCopied ? (
                                <Check size={13} className="text-[#164E35]" />
                              ) : (
                                <Copy size={13} />
                              )}
                            </button>

                            {onOpenRecordPayment && balance > 0 && (
                              <button
                                type="button"
                                onClick={() => onOpenRecordPayment(pseudoBill)}
                                className="h-7 px-2.5 rounded-lg bg-[#164E35] hover:bg-[#103A27] text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                                title="Collect payment for this overdue bill"
                              >
                                <CreditCard size={12} />
                                <span>Collect</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                onOpenDetails(resolvedBillId, pseudoBill)
                              }
                              className="h-7 w-7 rounded-lg border border-[#DCE5DF] bg-white hover:bg-[#F4F7F5] text-[#5C6B62] hover:text-[#164E35] inline-flex items-center justify-center transition cursor-pointer"
                              title="View Invoice"
                            >
                              <Eye size={13} />
                            </button>

                            <button
                              type="button"
                              onClick={() => onOpenAdjust(pseudoBill)}
                              className="h-7 w-7 rounded-lg border border-[#DCE5DF] bg-white hover:bg-[#F4F7F5] text-[#5C6B62] hover:text-[#164E35] inline-flex items-center justify-center transition cursor-pointer"
                              title="Add Late Fee or Adjustment"
                            >
                              <Sliders size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  },
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
