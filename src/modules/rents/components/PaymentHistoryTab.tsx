import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Search,
  RefreshCw,
  FileCheck2,
  RotateCcw,
  AlertTriangle,
  CreditCard,
  X,
  ChevronDown,
} from "lucide-react";
import type { PgResidentUser } from "../../../types/management.types";
import type {
  PaymentTransaction,
  PaymentTransactionStatus,
} from "../../../types/rent.types";
import { getPaymentTransactionsAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { formatDueDate } from "../../../utils/dateUtils";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import { formatMonthPeriodLabel } from "./RentBillStatusBadge";

interface PaymentHistoryTabProps {
  residents: PgResidentUser[];
  selectedPropertyId: string;
  onViewReceipt: (identifier: string) => void;
  onReversePayment: (
    paymentId: string,
    amount?: number,
    ref?: string,
    residentName?: string,
  ) => void;
  refreshTrigger?: number;
}

export const PaymentHistoryTab: React.FC<PaymentHistoryTabProps> = ({
  residents,
  selectedPropertyId,
  onViewReceipt,
  onReversePayment,
  refreshTrigger = 0,
}) => {
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<
    PaymentTransactionStatus | "ALL"
  >("ALL");
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const loadPayments = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await getPaymentTransactionsAPI({
        propertyId: selectedPropertyId || undefined,
        userId: selectedUserId || undefined,
        status: statusFilter,
      });
      if (res.success && Array.isArray(res.data)) {
        setPayments(res.data);
      } else {
        setPayments([]);
      }
    } catch (err: unknown) {
      setErrorMessage(
        extractApiErrorMessage(
          err,
          "Failed to load payment transaction history",
        ),
      );
      setPayments([]);
    } finally {
      setIsLoading(false);
    }
  }, [selectedPropertyId, selectedUserId, statusFilter]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments, refreshTrigger]);

  const getRowMeta = (p: PaymentTransaction) => {
    const userObj = typeof p.userId === "object" ? p.userId : null;
    const residentName =
      (userObj?.profile
        ? `${userObj.profile.firstName || ""} ${userObj.profile.lastName || ""}`.trim()
        : "") ||
      userObj?.fullName ||
      formatPhoneDisplay(userObj?.mobile) ||
      "Resident";

    const billObj = typeof p.billId === "object" ? p.billId : null;
    const billLabel = billObj?.billNumber
      ? `${billObj.billNumber}${billObj.monthPeriod ? ` (${formatMonthPeriodLabel(billObj.monthPeriod)})` : ""}`
      : billObj?.monthPeriod
        ? formatMonthPeriodLabel(billObj.monthPeriod)
        : "Rent Bill";

    const propObj = typeof p.propertyId === "object" ? p.propertyId : null;
    const propName = propObj?.name || "";

    const receiptIdentifier =
      p.receiptNumber ||
      (typeof p.receiptId === "object"
        ? p.receiptId?.receiptNumber || p.receiptId?._id
        : p.receiptId) ||
      p._id;

    return {
      residentName,
      billLabel,
      propName,
      receiptIdentifier,
      mobile: formatPhoneDisplay(userObj?.mobile),
    };
  };

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter((p) => {
      const meta = getRowMeta(p);
      return (
        meta.residentName.toLowerCase().includes(q) ||
        meta.mobile.toLowerCase().includes(q) ||
        meta.billLabel.toLowerCase().includes(q) ||
        (p.referenceNumber || "").toLowerCase().includes(q) ||
        (p.receiptNumber || "").toLowerCase().includes(q)
      );
    });
  }, [payments, searchQuery]);

  const stats = useMemo(() => {
    let completedTotal = 0;
    let reversedTotal = 0;
    let completedCount = 0;
    let reversedCount = 0;
    for (const p of payments) {
      if (p.status === "COMPLETED" && p.amount > 0) {
        completedTotal += p.amount;
        completedCount++;
      } else if (p.status === "REVERSED" || p.amount < 0) {
        reversedTotal += Math.abs(p.amount);
        reversedCount++;
      }
    }
    return { completedTotal, reversedTotal, completedCount, reversedCount };
  }, [payments]);

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5C6B62] block">
            Total Transactions
          </span>
          <p className="text-xl font-black text-[#17251D] mt-1 tabular-nums">
            {payments.length}
          </p>
          <span className="text-[11px] text-[#6B7A71]">
            Audit-preserved payment ledger
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-[#F2FBF5] border border-[#CBEAD6] shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#1E6042] block">
            Completed Collections
          </span>
          <p className="text-xl font-black text-[#164E35] mt-1 tabular-nums">
            ₹{stats.completedTotal.toLocaleString("en-IN")}
          </p>
          <span className="text-[11px] text-[#2F6A4A] font-medium">
            {stats.completedCount} completed payment(s)
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-rose-700 block">
            Reversed / Cancelled
          </span>
          <p className="text-xl font-black text-rose-700 mt-1 tabular-nums">
            ₹{stats.reversedTotal.toLocaleString("en-IN")}
          </p>
          <span className="text-[11px] text-[#6B7A71]">
            {stats.reversedCount} reversal entry/entries
          </span>
        </div>
      </div>

      {/* Filters (Global PG selected in top navbar) */}
      <div className="bg-white p-3 rounded-2xl border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C8A81] pointer-events-none"
            size={14}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search resident, receipt #, UTR/reference, bill..."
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

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <div className="relative w-48">
            <select
              aria-label="Filter by Resident"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] text-xs font-semibold text-[#17251D] bg-[#F8FAF8] hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer truncate transition"
            >
              <option value="">All Residents</option>
              {residents.map((r) => {
                const name = r.profile
                  ? `${r.profile.firstName} ${r.profile.lastName}`.trim()
                  : formatPhoneDisplay(r.mobile);
                const roomNum = r.currentAllocation?.room?.roomNumber;
                return (
                  <option key={r._id} value={r._id}>
                    {name}
                    {roomNum ? ` — Rm ${roomNum}` : ""}
                  </option>
                );
              })}
            </select>
            <ChevronDown
              size={14}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
            />
          </div>

          <div className="relative w-36">
            <select
              aria-label="Filter by Payment Status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as PaymentTransactionStatus | "ALL",
                )
              }
              className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] text-xs font-semibold text-[#17251D] bg-[#F8FAF8] hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
            >
              <option value="ALL">All Status</option>
              <option value="COMPLETED">Completed</option>
              <option value="REVERSED">Reversed</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
            </select>
            <ChevronDown
              size={14}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
            />
          </div>

          <button
            type="button"
            onClick={loadPayments}
            disabled={isLoading}
            className="h-9 px-3 rounded-xl border border-[#DCE5DF] bg-white hover:bg-[#F4F7F5] text-xs font-bold text-[#17251D] flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
          >
            <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl border border-[#DCE5DF] overflow-hidden shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
        {errorMessage && (
          <div className="p-3.5 bg-rose-50 border-b border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertTriangle size={15} className="shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {isLoading ? (
          <div className="divide-y divide-[#EDF1EE] p-4 space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-4 pt-2 first:pt-0"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="h-3.5 w-40 bg-[#F0F2EF] rounded animate-pulse" />
                  <div className="h-3 w-28 bg-[#F0F2EF] rounded animate-pulse" />
                </div>
                <div className="h-5 w-20 bg-[#F0F2EF] rounded animate-pulse" />
                <div className="h-5 w-16 bg-[#F0F2EF] rounded-md animate-pulse" />
              </div>
            ))}
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF5F0] text-[#164E35] flex items-center justify-center mx-auto">
              <CreditCard size={22} />
            </div>
            <h3 className="text-sm font-bold text-[#17251D]">
              No Payment Transactions Found
            </h3>
            <p className="text-xs text-[#5C6B62]">
              Recorded rent payments and reversals will appear in this ledger.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F4F7F5] border-b border-[#DCE5DF] text-[10.5px] font-bold uppercase tracking-wider text-[#5C6B62]">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Resident</th>
                  <th className="py-3 px-4">Invoice / Period</th>
                  <th className="py-3 px-4">Method &amp; Ref #</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EE]">
                {filteredPayments.map((p) => {
                  const meta = getRowMeta(p);
                  const isNegative = p.amount < 0 || p.status === "REVERSED";

                  return (
                    <tr
                      key={p._id}
                      className="hover:bg-[#F8FAF8] transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap text-[#5C6B62]">
                        {formatDueDate(p.paymentDate || p.createdAt)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-[#17251D] block">
                          {meta.residentName}
                        </span>
                        {!selectedPropertyId && meta.propName && (
                          <span className="text-[11px] text-[#6B7A71]">
                            {meta.propName}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-[#17251D]">
                        {meta.billLabel}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-[#17251D] block">
                          {p.paymentMethod}
                        </span>
                        {p.referenceNumber && (
                          <span className="font-mono text-[10.5px] text-[#6B7A71]">
                            Ref: {p.referenceNumber}
                          </span>
                        )}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-black whitespace-nowrap tabular-nums ${
                          isNegative ? "text-rose-700" : "text-[#164E35]"
                        }`}
                      >
                        {p.amount < 0 ? "-" : ""}₹
                        {Math.abs(p.amount).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                            p.status === "COMPLETED"
                              ? "bg-[#EEF5F0] text-[#1E6042] border-[#CBEAD6]"
                              : p.status === "REVERSED"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {p.status === "COMPLETED"
                            ? "Completed"
                            : p.status === "REVERSED"
                              ? "Reversed"
                              : p.status === "FAILED"
                                ? "Failed"
                                : "Pending"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {p.amount > 0 && meta.receiptIdentifier && (
                            <button
                              type="button"
                              onClick={() =>
                                onViewReceipt(meta.receiptIdentifier)
                              }
                              className="p-1.5 rounded-lg border border-[#DCE5DF] text-[#164E35] hover:bg-[#EEF5F0] cursor-pointer transition"
                              title="View Receipt"
                            >
                              <FileCheck2 size={13} />
                            </button>
                          )}
                          {p.status === "COMPLETED" && p.amount > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                onReversePayment(
                                  p._id,
                                  p.amount,
                                  p.referenceNumber,
                                  meta.residentName,
                                )
                              }
                              className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer transition"
                              title="Reverse / Cancel Payment"
                            >
                              <RotateCcw size={13} />
                            </button>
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
    </div>
  );
};

export default PaymentHistoryTab;
