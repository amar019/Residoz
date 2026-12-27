import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Users,
  Search,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  CreditCard,
  AlertTriangle,
  Eye,
  Sliders,
  CheckCircle2,
  X,
} from "lucide-react";
import type { ResidentGroupedDues, RentBill } from "../../../types/rent.types";
import { getRentBillsByResidentAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { formatDueDate } from "../../../utils/dateUtils";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import {
  RentBillStatusBadge,
  formatMonthPeriodLabel,
} from "./RentBillStatusBadge";

interface ResidentDuesTabProps {
  selectedPropertyId: string;
  onOpenResidentPay: (residentDues: ResidentGroupedDues) => void;
  onOpenBillDetails: (bill: RentBill) => void;
  onOpenBillAdjust: (bill: RentBill) => void;
  onOpenBillPay: (bill: RentBill) => void;
  refreshTrigger?: number;
}

export const ResidentDuesTab: React.FC<ResidentDuesTabProps> = ({
  selectedPropertyId,
  onOpenResidentPay,
  onOpenBillDetails,
  onOpenBillAdjust,
  onOpenBillPay,
  refreshTrigger = 0,
}) => {
  const [rows, setRows] = useState<ResidentGroupedDues[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [unpaidOnly, setUnpaidOnly] = useState(true);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const loadGroupedDues = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await getRentBillsByResidentAPI({
        propertyId: selectedPropertyId || undefined,
        unpaidOnly,
      });
      if (res.success && Array.isArray(res.data)) {
        setRows(res.data);
      } else {
        setRows([]);
      }
    } catch (err: unknown) {
      setErrorMessage(
        extractApiErrorMessage(err, "Failed to load resident-grouped rent dues"),
      );
      setRows([]);
    } finally {
      setIsLoading(false);
    }
  }, [selectedPropertyId, unpaidOnly]);

  useEffect(() => {
    loadGroupedDues();
  }, [loadGroupedDues, refreshTrigger]);

  const getResidentMeta = (row: ResidentGroupedDues, fallbackIdx: number) => {
    const userObj =
      row.user || (typeof row.userId === "object" ? row.userId : null);
    const userId =
      userObj?._id ||
      (typeof row.userId === "string" ? row.userId : "") ||
      row._id ||
      String(fallbackIdx);
    const name =
      (userObj?.profile
        ? `${userObj.profile.firstName || ""} ${userObj.profile.lastName || ""}`.trim()
        : "") ||
      userObj?.fullName ||
      userObj?.name ||
      row.residentFullName ||
      row.residentName ||
      formatPhoneDisplay(userObj?.mobile) ||
      formatPhoneDisplay(row.mobile) ||
      "Resident";
    const mobile = formatPhoneDisplay(userObj?.mobile || row.mobile);

    const firstBill = row.bills?.[0];
    const propName =
      row.property?.name ||
      (typeof row.propertyId === "object" ? row.propertyId?.name : "") ||
      (firstBill && typeof firstBill.propertyId === "object"
        ? firstBill.propertyId?.name
        : "") ||
      "";
    const roomNum =
      row.room?.roomNumber ||
      (firstBill && typeof firstBill.roomId === "object"
        ? firstBill.roomId?.roomNumber
        : "") ||
      "";
    const bedNum =
      row.bed?.bedNumber ||
      (firstBill && typeof firstBill.bedId === "object"
        ? firstBill.bedId?.bedNumber
        : "") ||
      "";

    return { userId, name, mobile, propName, roomNum, bedNum };
  };

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = !q
      ? [...rows]
      : rows.filter((r, idx) => {
          const meta = getResidentMeta(r, idx);
          return (
            meta.name.toLowerCase().includes(q) ||
            meta.mobile.toLowerCase().includes(q) ||
            meta.propName.toLowerCase().includes(q) ||
            meta.roomNum.toLowerCase().includes(q) ||
            meta.bedNum.toLowerCase().includes(q)
          );
        });
    return list.sort((a, b) => {
      if ((b.overdueCount || 0) !== (a.overdueCount || 0)) {
        return (b.overdueCount || 0) - (a.overdueCount || 0);
      }
      return (b.totalOutstanding || 0) - (a.totalOutstanding || 0);
    });
  }, [rows, searchQuery]);

  const summary = useMemo(() => {
    let totalOutstanding = 0;
    let totalOverdueBills = 0;
    for (const r of rows) {
      totalOutstanding += r.totalOutstanding || 0;
      totalOverdueBills += r.overdueCount || 0;
    }
    return {
      residentsCount: rows.length,
      totalOutstanding,
      totalOverdueBills,
    };
  }, [rows]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5C6B62] block">
            Residents Listed
          </span>
          <p className="text-xl font-black text-[#17251D] mt-1 tabular-nums">
            {summary.residentsCount}
          </p>
          <span className="text-[11px] text-[#6B7A71]">
            1 consolidated row per resident
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-amber-800 block">
            Combined Outstanding
          </span>
          <p className="text-xl font-black text-amber-900 mt-1 tabular-nums">
            ₹{summary.totalOutstanding.toLocaleString("en-IN")}
          </p>
          <span className="text-[11px] text-amber-700 font-medium">
            Pending &amp; overdue bills
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-rose-700 block">
            Overdue Bills
          </span>
          <p className="text-xl font-black text-rose-700 mt-1 tabular-nums">
            {summary.totalOverdueBills}
          </p>
          <span className="text-[11px] text-[#6B7A71]">
            Past due date invoices
          </span>
        </div>
      </div>

      {/* Filter Bar (Global PG selected in top navbar) */}
      <div className="bg-white p-3 rounded-2xl border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C8A81] pointer-events-none"
            size={14}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search resident name, mobile, room, bed..."
            className="w-full h-9 pl-8.5 pr-8 rounded-xl border border-[#DCE5DF] text-xs font-medium text-[#17251D] bg-[#F8FAF8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setUnpaidOnly(!unpaidOnly)}
            className={`h-9 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
              unpaidOnly
                ? "bg-[#EEF5F0] text-[#164E35] border-[#CBEAD6]"
                : "bg-white text-[#5C6B62] border-[#DCE5DF] hover:bg-[#F4F7F5]"
            }`}
          >
            {unpaidOnly ? "Unpaid Only" : "Including Paid"}
          </button>

          <button
            type="button"
            onClick={loadGroupedDues}
            disabled={isLoading}
            className="h-9 px-3 rounded-xl border border-[#DCE5DF] bg-white hover:bg-[#F4F7F5] text-xs font-bold text-[#17251D] flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
          >
            <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Grouped List */}
      <div className="bg-white rounded-2xl border border-[#DCE5DF] overflow-hidden shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
        {errorMessage && (
          <div className="p-3.5 bg-rose-50 border-b border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertTriangle size={15} className="shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {isLoading ? (
          <div className="divide-y divide-[#EDF1EE] p-4 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 first:pt-0"
              >
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-[#F0F2EF] animate-pulse shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 w-36 bg-[#F0F2EF] rounded animate-pulse" />
                    <div className="h-3 w-52 bg-[#F0F2EF] rounded animate-pulse" />
                  </div>
                </div>
                <div className="h-8 w-36 bg-[#F0F2EF] rounded-xl animate-pulse shrink-0" />
              </div>
            ))}
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF5F0] text-[#164E35] flex items-center justify-center mx-auto">
              <CheckCircle2 size={22} />
            </div>
            <h3 className="text-sm font-bold text-[#17251D]">
              No Resident Dues Found
            </h3>
            <p className="text-xs text-[#5C6B62]">
              {unpaidOnly
                ? "All residents are caught up. Toggle 'Including Paid' to view settled accounts."
                : "No bills match your current filters."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EDF1EE]">
            {filteredRows.map((row, idx) => {
              const meta = getResidentMeta(row, idx);
              const isExpanded = Boolean(expandedIds[meta.userId]);
              const hasDue = (row.totalOutstanding || 0) > 0;

              return (
                <div
                  key={meta.userId}
                  className="p-4 hover:bg-[#F8FAF8] transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#EEF5F0] text-[#164E35] border border-[#D8E7DD] flex items-center justify-center font-bold shrink-0">
                        <Users size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-[#17251D] truncate">
                            {meta.name}
                          </span>
                          {row.overdueCount > 0 && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              {row.overdueCount} Overdue
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#5C6B62] truncate">
                          {meta.mobile ? `${meta.mobile}` : ""}
                          {!selectedPropertyId && meta.propName
                            ? `${meta.mobile ? " · " : ""}${meta.propName}`
                            : ""}
                          {meta.roomNum ? ` · Room ${meta.roomNum}` : ""}
                          {meta.bedNum ? ` (${meta.bedNum})` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 lg:gap-6">
                      <div className="text-left lg:text-right">
                        <span className="text-[10px] font-semibold uppercase text-[#6B7A71] block">
                          Unpaid Months
                        </span>
                        <span className="text-xs font-bold text-[#17251D] tabular-nums">
                          {row.unpaidMonthsCount} bill(s)
                        </span>
                      </div>

                      <div className="text-left lg:text-right">
                        <span className="text-[10px] font-semibold uppercase text-[#6B7A71] block">
                          Oldest Due
                        </span>
                        <span className="text-xs font-semibold text-[#5C6B62]">
                          {row.oldestDueDate
                            ? formatDueDate(row.oldestDueDate)
                            : "—"}
                        </span>
                      </div>

                      <div className="text-left lg:text-right">
                        <span className="text-[10px] font-semibold uppercase text-[#6B7A71] block">
                          Total Due
                        </span>
                        <span
                          className={`text-sm font-black tabular-nums ${
                            hasDue ? "text-amber-800" : "text-[#164E35]"
                          }`}
                        >
                          ₹{(row.totalOutstanding || 0).toLocaleString("en-IN")}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={() => toggleExpand(meta.userId)}
                          className="h-8 px-3 rounded-lg border border-[#DCE5DF] bg-white hover:bg-[#F4F7F5] text-xs font-semibold text-[#17251D] flex items-center gap-1 cursor-pointer transition"
                        >
                          <span>{row.bills?.length || 0} Bills</span>
                          {isExpanded ? (
                            <ChevronUp size={13} />
                          ) : (
                            <ChevronDown size={13} />
                          )}
                        </button>

                        {hasDue && (
                          <button
                            type="button"
                            onClick={() => onOpenResidentPay(row)}
                            className="h-8 px-3 rounded-lg bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <CreditCard size={13} />
                            <span>Collect Total</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Chronological Bills */}
                  {isExpanded && row.bills && row.bills.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-dashed border-[#DCE5DF] space-y-2 pl-0 sm:pl-12">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B7A71] block">
                        Chronological Bills (Oldest First)
                      </span>
                      <div className="overflow-x-auto rounded-xl border border-[#DCE5DF]">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#F4F7F5] text-[10px] font-bold uppercase text-[#5C6B62]">
                            <tr>
                              <th className="py-2 px-3">Period</th>
                              <th className="py-2 px-3">Bill #</th>
                              <th className="py-2 px-3">Due Date</th>
                              <th className="py-2 px-3 text-right">Total</th>
                              <th className="py-2 px-3 text-right">Paid</th>
                              <th className="py-2 px-3 text-right">
                                Outstanding
                              </th>
                              <th className="py-2 px-3">Status</th>
                              <th className="py-2 px-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EDF1EE] bg-white">
                            {row.bills.map((bill) => {
                              const billOut =
                                bill.outstandingAmount ??
                                bill.balanceAmount ??
                                Math.max(
                                  0,
                                  (bill.totalAmount || 0) -
                                    (bill.paidAmount || 0),
                                );

                              return (
                                <tr
                                  key={bill._id}
                                  className="hover:bg-[#F8FAF8]"
                                >
                                  <td className="py-2 px-3 font-bold text-[#17251D]">
                                    {formatMonthPeriodLabel(bill.monthPeriod)}
                                  </td>
                                  <td className="py-2 px-3 font-mono text-[11px] text-[#5C6B62]">
                                    {bill.billNumber ||
                                      bill._id.slice(-6).toUpperCase()}
                                  </td>
                                  <td className="py-2 px-3 text-[#5C6B62]">
                                    {formatDueDate(bill.dueDate)}
                                  </td>
                                  <td className="py-2 px-3 text-right font-semibold tabular-nums">
                                    ₹
                                    {(bill.totalAmount || 0).toLocaleString(
                                      "en-IN",
                                    )}
                                  </td>
                                  <td className="py-2 px-3 text-right text-[#164E35] font-semibold tabular-nums">
                                    ₹
                                    {(bill.paidAmount || 0).toLocaleString(
                                      "en-IN",
                                    )}
                                  </td>
                                  <td className="py-2 px-3 text-right font-black text-amber-800 tabular-nums">
                                    ₹{billOut.toLocaleString("en-IN")}
                                  </td>
                                  <td className="py-2 px-3">
                                    <RentBillStatusBadge
                                      status={bill.status}
                                      isOverdue={bill.isOverdue}
                                      size="xs"
                                    />
                                  </td>
                                  <td className="py-2 px-3 text-right">
                                    <div className="inline-flex items-center gap-1">
                                      {billOut > 0 &&
                                        bill.status !== "CANCELLED" && (
                                          <button
                                            type="button"
                                            onClick={() => onOpenBillPay(bill)}
                                            className="px-2 py-1 rounded-md bg-[#164E35] text-white text-[10px] font-bold hover:bg-[#103A27] cursor-pointer"
                                          >
                                            Pay
                                          </button>
                                        )}
                                      <button
                                        type="button"
                                        onClick={() => onOpenBillDetails(bill)}
                                        className="p-1 rounded-md border border-[#DCE5DF] text-[#5C6B62] hover:text-[#164E35] cursor-pointer"
                                        title="View Bill Details"
                                      >
                                        <Eye size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onOpenBillAdjust(bill)}
                                        className="p-1 rounded-md border border-[#DCE5DF] text-[#5C6B62] hover:text-[#164E35] cursor-pointer"
                                        title="Adjust Charges"
                                      >
                                        <Sliders size={12} />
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
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ResidentDuesTab;
