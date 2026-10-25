import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Receipt,
  RefreshCw,
  Search,
  Calendar,
  AlertTriangle,
  AlertCircle,
  Clock,
  CheckCircle2,
  Eye,
  Download,
  ArrowLeft,
  Loader2,
  FileCheck2,
} from "lucide-react";
import type { RentBill, RentBillStatus } from "../../../types/rent.types";
import { getResidentRentRecordsAPI } from "../residentAPI";
import { downloadReceiptPdfAPI } from "../../rents/rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

import { BillDetailsModal } from "../../rents/components/BillDetailsModal";
import { ReceiptModal } from "../../rents/components/ReceiptModal";

export const ResidentBillsPage: React.FC = () => {
  const navigate = useNavigate();
  const [bills, setBills] = useState<RentBill[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<RentBillStatus | "ALL">("ALL");
  const [monthPeriod, setMonthPeriod] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modals
  const [selectedBillIdForDetails, setSelectedBillIdForDetails] = useState<string | null>(null);
  const [selectedBillForDetails, setSelectedBillForDetails] = useState<RentBill | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState<boolean>(false);

  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState<boolean>(false);

  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const loadRentRecords = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await getResidentRentRecordsAPI({
        status: statusFilter,
        monthPeriod: monthPeriod || undefined,
      });
      if (res.success && Array.isArray(res.data)) {
        setBills(res.data);
      } else {
        setBills([]);
      }
    } catch (err: unknown) {
      setErrorMessage(
        extractApiErrorMessage(err, "Failed to load your rent records")
      );
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, monthPeriod]);

  useEffect(() => {
    loadRentRecords();
  }, [loadRentRecords]);

  // Client-side search filter
  const filteredBills = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return bills;

    return bills.filter((b) => {
      const billNum = b.billNumber?.toLowerCase() || "";
      const period = b.monthPeriod?.toLowerCase() || "";
      return billNum.includes(q) || period.includes(q);
    });
  }, [bills, searchQuery]);

  // Financial aggregates
  const stats = useMemo(() => {
    let totalInvoiced = 0;
    let totalPaid = 0;

    for (const b of bills) {
      totalInvoiced += b.totalAmount || 0;
      totalPaid += b.paidAmount || 0;
    }

    const totalDue = Math.max(0, totalInvoiced - totalPaid);
    return {
      totalInvoiced,
      totalPaid,
      totalDue,
      count: bills.length,
    };
  }, [bills]);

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
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <button
              onClick={() => navigate("/resident")}
              className="text-xs text-slate-500 hover:text-slate-800 font-semibold flex items-center gap-1 mb-2 cursor-pointer transition"
            >
              <ArrowLeft size={14} /> Back to My Stay Dashboard
            </button>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              My Rent & Bill History
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 max-w-xl">
              Inspect monthly rent statements, outstanding balances, and download official PDF payment receipts.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadRentRecords}
              disabled={isLoading}
              className="px-4 py-2.5 rounded-2xl border border-[#E8E0D8] text-slate-700 hover:bg-[#FAF7F2] text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
            >
              <RefreshCw size={14} className={isLoading ? "animate-spin text-[#285F49]" : ""} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-[#E8E0D8] shadow-sm space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Total Invoiced
          </span>
          <p className="text-2xl font-black text-[#111827]">
            ₹{stats.totalInvoiced.toLocaleString()}
          </p>
          <span className="text-[11px] text-slate-500">{stats.count} bills</span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-[#E8E0D8] shadow-sm space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
            Total Paid
          </span>
          <p className="text-2xl font-black text-emerald-600">
            ₹{stats.totalPaid.toLocaleString()}
          </p>
          <span className="text-[11px] text-emerald-700 font-semibold">Cleared to date</span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-[#E8E0D8] shadow-sm space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Outstanding Balance Due
          </span>
          <p className={`text-2xl font-black ${stats.totalDue > 0 ? "text-rose-600" : "text-[#111827]"}`}>
            ₹{stats.totalDue.toLocaleString()}
          </p>
          <span className={`text-[11px] font-medium ${stats.totalDue > 0 ? "text-rose-600" : "text-emerald-700"}`}>
            {stats.totalDue > 0 ? "Pending payment" : "All cleared!"}
          </span>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-5 rounded-3xl border border-[#E8E0D8] shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 text-slate-400" size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by bill number or period..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#E8E0D8] text-xs focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49] bg-[#FAF7F2]/60"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <input
            type="month"
            value={monthPeriod}
            onChange={(e) => setMonthPeriod(e.target.value)}
            className="px-3 py-2 rounded-2xl border border-[#E8E0D8] text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49]"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as RentBillStatus | "ALL")}
            className="px-3 py-2 rounded-2xl border border-[#E8E0D8] text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49]"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="PAID">Paid</option>
            <option value="PARTIALLY_PAID">Partially Paid</option>
            <option value="OVERDUE">Overdue</option>
          </select>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle size={18} className="text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Bills Data Table */}
      <div className="bg-white rounded-3xl border border-[#E8E0D8] shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center text-slate-400 space-y-3">
            <Loader2 size={32} className="animate-spin mx-auto text-[#285F49]" />
            <p className="text-xs font-semibold">Loading your rent records...</p>
          </div>
        ) : filteredBills.length === 0 ? (
          <div className="py-20 text-center p-8 space-y-3">
            <div className="w-16 h-16 rounded-full bg-[#FAF7F2] text-slate-400 mx-auto flex items-center justify-center border border-[#E8E0D8]">
              <Receipt size={28} />
            </div>
            <h3 className="text-sm font-bold text-[#111827]">No Rent Records Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              You do not have any rent invoices matching the chosen filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FAF7F2] text-slate-500 font-bold uppercase tracking-wider border-b border-[#E8E0D8]">
                <tr>
                  <th className="px-5 py-3.5">Bill # / Period</th>
                  <th className="px-5 py-3.5">Due Date</th>
                  <th className="px-5 py-3.5 text-right">Rent + Maint</th>
                  <th className="px-5 py-3.5 text-right">Total Invoiced</th>
                  <th className="px-5 py-3.5 text-right">Paid</th>
                  <th className="px-5 py-3.5 text-right">Balance Due</th>
                  <th className="px-5 py-3.5 text-center">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredBills.map((b) => {
                  const balance =
                    b.outstandingAmount ??
                    b.balanceAmount ??
                    Math.max(0, b.totalAmount - (b.paidAmount || 0));

                  const hasReceipt = (b.paidAmount || 0) > 0;
                  const receiptIdentifier =
                    b.billNumber || b._id;

                  return (
                    <tr key={b._id} className="hover:bg-[#FAF7F2]/50 transition">
                      <td className="px-5 py-4">
                        <span className="font-mono font-bold text-[#111827] block">
                          #{b.billNumber || b._id.slice(-6)}
                        </span>
                        <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Calendar size={11} /> {b.monthPeriod}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className="font-medium text-slate-700">
                          {b.dueDate ? new Date(b.dueDate).toLocaleDateString() : "—"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <span className="font-semibold text-slate-900">
                          ₹{(b.baseRent + (b.maintenanceAmount || 0)).toLocaleString()}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <span className="font-black text-[#111827] text-sm">
                          ₹{b.totalAmount.toLocaleString()}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <span className="font-semibold text-emerald-700">
                          ₹{(b.paidAmount || 0).toLocaleString()}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <span
                          className={`font-black text-sm ${
                            balance > 0 ? "text-rose-600" : "text-emerald-700"
                          }`}
                        >
                          ₹{balance.toLocaleString()}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-center">
                        {b.status === "PAID" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                            <CheckCircle2 size={11} /> PAID
                          </span>
                        ) : b.status === "OVERDUE" || b.isOverdue ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
                            <AlertTriangle size={11} /> OVERDUE
                          </span>
                        ) : b.status === "PARTIALLY_PAID" || b.status === "PARTIAL" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800">
                            <Clock size={11} /> PARTIALLY PAID
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                            <Clock size={11} /> PENDING
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedBillForDetails(b);
                              setSelectedBillIdForDetails(b._id);
                              setIsDetailsModalOpen(true);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-[#E8E0D8] hover:bg-[#FAF7F2] text-slate-700 font-semibold flex items-center gap-1 transition cursor-pointer"
                            title="Inspect itemized bill details"
                          >
                            <Eye size={13} /> View Bill
                          </button>

                          {hasReceipt && (
                            <>
                              <button
                                onClick={() => {
                                  setSelectedReceiptId(receiptIdentifier);
                                  setIsReceiptModalOpen(true);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#F7EEE5] hover:bg-[#F0D8C0] text-[#285F49] font-semibold flex items-center gap-1 transition cursor-pointer border border-[#E8E0D8]"
                                title="View digital receipt"
                              >
                                <FileCheck2 size={13} /> Receipt
                              </button>
                              <button
                                onClick={() => handleDownloadReceipt(receiptIdentifier)}
                                disabled={downloadingId === receiptIdentifier}
                                className="p-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#F7EEE5] text-slate-700 transition cursor-pointer disabled:opacity-50 border border-[#E8E0D8]"
                                title="Download A4 PDF receipt"
                              >
                                {downloadingId === receiptIdentifier ? (
                                  <Loader2 size={14} className="animate-spin text-[#285F49]" />
                                ) : (
                                  <Download size={14} />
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
        onOpenAdjustModal={() => {}}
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
    </div>
  );
};

export default ResidentBillsPage;
