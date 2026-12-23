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
  Loader2,
  CheckCircle2,
  X,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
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
  properties: Property[];
  selectedPropertyId: string;
  onPropertyChange: (propertyId: string) => void;
  onOpenResidentPay: (residentDues: ResidentGroupedDues) => void;
  onOpenBillDetails: (bill: RentBill) => void;
  onOpenBillAdjust: (bill: RentBill) => void;
  onOpenBillPay: (bill: RentBill) => void;
  refreshTrigger?: number;
}

export const ResidentDuesTab: React.FC<ResidentDuesTabProps> = ({
  properties,
  selectedPropertyId,
  onPropertyChange,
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
      "PG Property";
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
    // Sort overdue first, then highest outstanding due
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
        <div className="p-4 rounded-2xl bg-white border border-[#EDE8DA] shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Residents Listed
          </span>
          <p className="text-xl font-black text-[#17251D] mt-1">{summary.residentsCount}</p>
          <span className="text-[11px] text-slate-500">
            1 consolidated row per resident
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#EDE8DA] shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
            Combined Outstanding Dues
          </span>
          <p className="text-xl font-black text-amber-900 mt-1">
            ₹{summary.totalOutstanding.toLocaleString("en-IN")}
          </p>
          <span className="text-[11px] text-amber-700 font-semibold">
            Across all pending/overdue bills
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#EDE8DA] shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">
            Overdue Bills
          </span>
          <p className="text-xl font-black text-rose-700 mt-1">{summary.totalOverdueBills}</p>
          <span className="text-[11px] text-slate-500">Past due date invoices</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-[#EDE8DA] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={15} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search resident name, mobile, room, bed..."
            className="w-full h-9 pl-9 pr-8 rounded-xl border border-[#EDE8DA] text-xs font-medium text-slate-800 bg-[#F5F1E8] focus:bg-white focus:outline-none focus:border-[#28513D]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedPropertyId}
            onChange={(e) => onPropertyChange(e.target.value)}
            className="h-9 px-3 rounded-xl border border-[#EDE8DA] text-xs font-semibold text-slate-700 bg-white focus:outline-none"
          >
            <option value="">All Properties ({properties.length})</option>
            {properties.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setUnpaidOnly(!unpaidOnly)}
            className={`h-9 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
              unpaidOnly
                ? "bg-[#EAF4EF] text-[#28513D] border-[#C5DCCE]"
                : "bg-white text-slate-600 border-[#EDE8DA] hover:bg-[#F5F1E8]"
            }`}
          >
            {unpaidOnly ? "Unpaid Dues Only" : "Including Paid"}
          </button>

          <button
            type="button"
            onClick={loadGroupedDues}
            disabled={isLoading}
            className="h-9 px-3 rounded-xl border border-[#EDE8DA] bg-white hover:bg-[#F5F1E8] text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#EDE8DA] overflow-hidden shadow-2xs">
        {errorMessage && (
          <div className="p-4 bg-rose-50 border-b border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertTriangle size={15} />
            <span>{errorMessage}</span>
          </div>
        )}

        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400">
            <Loader2 size={24} className="animate-spin text-[#28513D]" />
            <span className="text-xs font-medium">Loading resident dues summary...</span>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#F5F1E8] text-[#28513D] flex items-center justify-center mx-auto border border-[#D9DED7]">
              <CheckCircle2 size={22} />
            </div>
            <h3 className="text-sm font-bold text-[#17251D]">No Resident Dues Found</h3>
            <p className="text-xs text-slate-500">
              {unpaidOnly
                ? "All residents are caught up! Toggle 'Including Paid' to inspect settled accounts."
                : "No bills match your current filters."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EDE8DA]">
            {filteredRows.map((row, idx) => {
              const meta = getResidentMeta(row, idx);
              const isExpanded = Boolean(expandedIds[meta.userId]);
              const hasDue = (row.totalOutstanding || 0) > 0;

              return (
                <div key={meta.userId} className="p-4 hover:bg-[#FAF7F1]/70 transition">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    {/* Resident Identity */}
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#28513D]/10 text-[#28513D] flex items-center justify-center font-black text-sm shrink-0">
                        <Users size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-black text-[#17251D] truncate">
                            {meta.name}
                          </span>
                          {row.overdueCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              {row.overdueCount} Overdue
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          {meta.mobile ? `${meta.mobile} • ` : ""}
                          {meta.propName}
                          {meta.roomNum ? ` • Room ${meta.roomNum}` : ""}
                          {meta.bedNum ? ` (${meta.bedNum})` : ""}
                        </p>
                      </div>
                    </div>

                    {/* Metrics & Actions */}
                    <div className="flex flex-wrap items-center gap-4 lg:gap-6">
                      <div className="text-left lg:text-right">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                          Unpaid Months
                        </span>
                        <span className="text-xs font-bold text-slate-800">
                          {row.unpaidMonthsCount} bill(s)
                        </span>
                      </div>

                      <div className="text-left lg:text-right">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                          Oldest Due Date
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                          {row.oldestDueDate ? formatDueDate(row.oldestDueDate) : "—"}
                        </span>
                      </div>

                      <div className="text-left lg:text-right">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                          Total Outstanding
                        </span>
                        <span
                          className={`text-sm font-black ${
                            hasDue ? "text-amber-800" : "text-emerald-700"
                          }`}
                        >
                          ₹{(row.totalOutstanding || 0).toLocaleString("en-IN")}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={() => toggleExpand(meta.userId)}
                          className="px-3 py-1.5 rounded-xl border border-[#EDE8DA] bg-white hover:bg-[#F5F1E8] text-xs font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
                        >
                          <span>{row.bills?.length || 0} Bills</span>
                          {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>

                        {hasDue && (
                          <button
                            type="button"
                            onClick={() => onOpenResidentPay(row)}
                            className="px-3.5 py-1.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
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
                    <div className="mt-3 pt-3 border-t border-dashed border-[#D9DED7] space-y-2 pl-0 sm:pl-13">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Chronological Bills (Oldest First)
                      </span>
                      <div className="overflow-x-auto rounded-xl border border-[#EDE8DA]">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#F5F1E8] text-[10px] font-bold uppercase text-slate-600">
                            <tr>
                              <th className="py-2 px-3">Period</th>
                              <th className="py-2 px-3">Bill #</th>
                              <th className="py-2 px-3">Due Date</th>
                              <th className="py-2 px-3 text-right">Total</th>
                              <th className="py-2 px-3 text-right">Paid</th>
                              <th className="py-2 px-3 text-right">Outstanding</th>
                              <th className="py-2 px-3">Status</th>
                              <th className="py-2 px-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EDE8DA] bg-white">
                            {row.bills.map((bill) => {
                              const billOut =
                                bill.outstandingAmount ??
                                bill.balanceAmount ??
                                Math.max(0, (bill.totalAmount || 0) - (bill.paidAmount || 0));

                              return (
                                <tr key={bill._id} className="hover:bg-slate-50/70">
                                  <td className="py-2 px-3 font-bold text-[#17251D]">
                                    {formatMonthPeriodLabel(bill.monthPeriod)}
                                  </td>
                                  <td className="py-2 px-3 font-mono text-[11px] text-slate-600">
                                    {bill.billNumber || bill._id.slice(-6).toUpperCase()}
                                  </td>
                                  <td className="py-2 px-3 text-slate-600">
                                    {formatDueDate(bill.dueDate)}
                                  </td>
                                  <td className="py-2 px-3 text-right font-semibold">
                                    ₹{(bill.totalAmount || 0).toLocaleString("en-IN")}
                                  </td>
                                  <td className="py-2 px-3 text-right text-emerald-700 font-semibold">
                                    ₹{(bill.paidAmount || 0).toLocaleString("en-IN")}
                                  </td>
                                  <td className="py-2 px-3 text-right font-black text-amber-800">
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
                                      {billOut > 0 && bill.status !== "CANCELLED" && (
                                        <button
                                          type="button"
                                          onClick={() => onOpenBillPay(bill)}
                                          className="px-2 py-1 rounded-lg bg-[#28513D] text-white text-[10px] font-bold hover:bg-[#19382A] cursor-pointer"
                                        >
                                          Pay
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => onOpenBillDetails(bill)}
                                        className="p-1 rounded-lg border border-[#EDE8DA] text-slate-600 hover:text-[#28513D] cursor-pointer"
                                        title="View Bill Details"
                                      >
                                        <Eye size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onOpenBillAdjust(bill)}
                                        className="p-1 rounded-lg border border-[#EDE8DA] text-slate-600 hover:text-[#28513D] cursor-pointer"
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
