import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Search,
  RefreshCw,
  FileCheck2,
  Download,
  RotateCcw,
  AlertTriangle,
  Loader2,
  CreditCard,
  X,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { PgResidentUser } from "../../../types/management.types";
import type {
  PaymentTransaction,
  PaymentTransactionStatus,
} from "../../../types/rent.types";
import { getPaymentTransactionsAPI, downloadReceiptPdfAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showErrorAlert, showToastSuccess } from "../../../lib/sweetalert";
import { formatDueDate } from "../../../utils/dateUtils";

interface PaymentHistoryTabProps {
  properties: Property[];
  residents: PgResidentUser[];
  selectedPropertyId: string;
  onPropertyChange: (propertyId: string) => void;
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
  properties,
  residents,
  selectedPropertyId,
  onPropertyChange,
  onViewReceipt,
  onReversePayment,
  refreshTrigger = 0,
}) => {
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<PaymentTransactionStatus | "ALL">("ALL");
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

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
        extractApiErrorMessage(err, "Failed to load payment transaction history"),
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
      userObj?.mobile ||
      "Resident";

    const billObj = typeof p.billId === "object" ? p.billId : null;
    const billLabel = billObj?.billNumber || billObj?.monthPeriod || "Rent Bill";

    const propObj = typeof p.propertyId === "object" ? p.propertyId : null;
    const propName = propObj?.name || "";

    const receiptIdentifier =
      p.receiptNumber ||
      (typeof p.receiptId === "object"
        ? p.receiptId?.receiptNumber || p.receiptId?._id
        : p.receiptId) ||
      p._id;

    return { residentName, billLabel, propName, receiptIdentifier, mobile: userObj?.mobile || "" };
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

  const handleDownloadPdf = async (identifier: string) => {
    setDownloadingId(identifier);
    try {
      await downloadReceiptPdfAPI(identifier, `Receipt-${identifier}.pdf`);
      showToastSuccess("Receipt PDF Downloaded");
    } catch (err: unknown) {
      showErrorAlert(
        "PDF Download Failed",
        extractApiErrorMessage(err, "Unable to download receipt PDF"),
      );
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-[#EDE8DA] shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Total Transactions
          </span>
          <p className="text-xl font-black text-[#17251D] mt-1">{payments.length}</p>
          <span className="text-[11px] text-slate-500">Audit-preserved payment ledger</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#EDE8DA] shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
            Completed Collections
          </span>
          <p className="text-xl font-black text-emerald-800 mt-1">
            ₹{stats.completedTotal.toLocaleString("en-IN")}
          </p>
          <span className="text-[11px] text-emerald-700 font-semibold">
            {stats.completedCount} completed payment(s)
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#EDE8DA] shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">
            Reversed / Cancelled
          </span>
          <p className="text-xl font-black text-rose-700 mt-1">
            ₹{stats.reversedTotal.toLocaleString("en-IN")}
          </p>
          <span className="text-[11px] text-slate-500">
            {stats.reversedCount} reversal entry/entries
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-3.5 rounded-2xl border border-[#EDE8DA] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={15} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search resident, receipt #, UTR/reference, bill..."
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
            <option value="">All Properties</option>
            {properties.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="h-9 px-3 rounded-xl border border-[#EDE8DA] text-xs font-semibold text-slate-700 bg-white focus:outline-none"
          >
            <option value="">All Residents</option>
            {residents.map((r) => {
              const name = r.profile
                ? `${r.profile.firstName} ${r.profile.lastName}`.trim()
                : r.mobile;
              return (
                <option key={r._id} value={r._id}>
                  {name}
                </option>
              );
            })}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as PaymentTransactionStatus | "ALL")}
            className="h-9 px-3 rounded-xl border border-[#EDE8DA] text-xs font-semibold text-slate-700 bg-white focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="REVERSED">Reversed</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
          </select>

          <button
            type="button"
            onClick={loadPayments}
            disabled={isLoading}
            className="h-9 px-3 rounded-xl border border-[#EDE8DA] bg-white hover:bg-[#F5F1E8] text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Transactions Table */}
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
            <span className="text-xs font-medium">Loading payment history...</span>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#F5F1E8] text-[#28513D] flex items-center justify-center mx-auto border border-[#D9DED7]">
              <CreditCard size={22} />
            </div>
            <h3 className="text-sm font-bold text-[#17251D]">No Payment Transactions Found</h3>
            <p className="text-xs text-slate-500">
              Recorded rent payments and reversals will appear in this audit ledger.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F1E8] border-b border-[#EDE8DA] text-[10.5px] font-bold uppercase text-slate-600">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Resident</th>
                  <th className="py-3 px-4">Invoice / Period</th>
                  <th className="py-3 px-4">Method & Ref #</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE8DA]">
                {filteredPayments.map((p) => {
                  const meta = getRowMeta(p);
                  const isNegative = p.amount < 0 || p.status === "REVERSED";

                  return (
                    <tr key={p._id} className="hover:bg-[#FAF7F1]/70">
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                        {formatDueDate(p.paymentDate || p.createdAt)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-[#17251D] block">{meta.residentName}</span>
                        {meta.propName && (
                          <span className="text-[11px] text-slate-400">{meta.propName}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                        {meta.billLabel}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-800 block">
                          {p.paymentMethod}
                        </span>
                        {p.referenceNumber && (
                          <span className="font-mono text-[10.5px] text-slate-500">
                            Ref: {p.referenceNumber}
                          </span>
                        )}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-black whitespace-nowrap ${
                          isNegative ? "text-rose-700" : "text-[#28513D]"
                        }`}
                      >
                        {p.amount < 0 ? "-" : ""}₹{Math.abs(p.amount).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            p.status === "COMPLETED"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : p.status === "REVERSED"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {p.amount > 0 && meta.receiptIdentifier && (
                            <>
                              <button
                                type="button"
                                onClick={() => onViewReceipt(meta.receiptIdentifier)}
                                className="p-1.5 rounded-lg border border-[#EDE8DA] text-[#28513D] hover:bg-[#EAF4EF] cursor-pointer"
                                title="View Receipt"
                              >
                                <FileCheck2 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadPdf(meta.receiptIdentifier)}
                                disabled={downloadingId === meta.receiptIdentifier}
                                className="p-1.5 rounded-lg border border-[#EDE8DA] text-slate-600 hover:text-[#28513D] cursor-pointer disabled:opacity-50"
                                title="Download PDF Receipt"
                              >
                                {downloadingId === meta.receiptIdentifier ? (
                                  <Loader2 size={13} className="animate-spin text-[#28513D]" />
                                ) : (
                                  <Download size={13} />
                                )}
                              </button>
                            </>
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
                              className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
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
