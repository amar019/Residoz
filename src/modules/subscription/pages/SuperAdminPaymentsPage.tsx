import React, { useEffect, useState, useMemo } from "react";
import {
  Search,
  Copy,
  Check,
  FileText,
  Eye,
  RefreshCw,
  Clock,
  ShieldCheck,
  AlertCircle,
  X,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchPendingPaymentsThunk,
  fetchSubscriptionSummaryThunk,
  verifyPaymentThunk,
  rejectPaymentThunk,
} from "../superAdminSubscriptionSlice";
import { PaymentVerifyModal } from "../components/PaymentVerifyModal";
import { PaymentRejectModal } from "../components/PaymentRejectModal";
import { PaymentDetailsModal } from "../components/PaymentDetailsModal";
import { TenantSubscriptionInspectionModal } from "../components/TenantSubscriptionInspectionModal";
import type { AdminPendingPaymentItem } from "../../../types/subscription.types";
import { showToastSuccess, showToastError } from "../../../lib/sweetalert";

export const SuperAdminPaymentsPage: React.FC = () => {
  const dispatch = useAppDispatch();

  // Search Filter
  const [searchQuery, setSearchQuery] = useState("");

  // Modals state
  const [viewModalPayment, setViewModalPayment] = useState<AdminPendingPaymentItem | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  const [verifyModalPayment, setVerifyModalPayment] = useState<AdminPendingPaymentItem | null>(null);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);

  const [rejectModalPayment, setRejectModalPayment] = useState<AdminPendingPaymentItem | null>(null);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);

  // Tenant Inspection Modal State (GET /api/admin/subscriptions/tenants/:tenantId)
  const [inspectTenantId, setInspectTenantId] = useState<string | null>(null);
  const [inspectTenantName, setInspectTenantName] = useState<string>("");
  const [inspectTenantCode, setInspectTenantCode] = useState<string>("");
  const [isInspectionModalOpen, setIsInspectionModalOpen] = useState(false);

  // Copied indicator
  const [copiedUtr, setCopiedUtr] = useState<string | null>(null);

  // Redux Super Admin State
  const {
    summary,
    pendingPayments,
    summaryLastFetchedAt,
    pendingPaymentsLastFetchedAt,
    isLoading,
    isProcessing,
  } = useAppSelector((state) => state.superAdminSubscription);

  const loadData = () => {
    dispatch(fetchSubscriptionSummaryThunk());
    dispatch(fetchPendingPaymentsThunk({ page: 1, limit: 50 }));
  };

  useEffect(() => {
    const now = Date.now();
    const CACHE_TTL_MS = 60_000;
    if (!summary || !summaryLastFetchedAt || now - summaryLastFetchedAt > CACHE_TTL_MS) {
      dispatch(fetchSubscriptionSummaryThunk());
    }
    if (!pendingPaymentsLastFetchedAt || now - pendingPaymentsLastFetchedAt > CACHE_TTL_MS) {
      dispatch(fetchPendingPaymentsThunk({ page: 1, limit: 50 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  const handleCopyUtr = (utr: string) => {
    navigator.clipboard.writeText(utr);
    setCopiedUtr(utr);
    setTimeout(() => setCopiedUtr(null), 2000);
    showToastSuccess("UTR copied to clipboard!");
  };

  const handleOpenInspection = (id: string, name?: string, code?: string) => {
    setInspectTenantId(id);
    setInspectTenantName(name || "Tenant Organization");
    setInspectTenantCode(code || "");
    setIsInspectionModalOpen(true);
  };

  const handleVerifyConfirm = async (paymentId: string, adminNotes: string) => {
    try {
      await dispatch(verifyPaymentThunk({ paymentId, adminNotes })).unwrap();
      showToastSuccess("Payment verified and subscription activated successfully!");
    } catch (err: any) {
      showToastError("Verification Failed", err);
      throw err;
    }
  };

  const handleRejectConfirm = async (paymentId: string, rejectionReason: string) => {
    try {
      await dispatch(rejectPaymentThunk({ paymentId, rejectionReason })).unwrap();
      showToastSuccess("Payment marked as rejected.");
    } catch (err: any) {
      showToastError("Rejection Failed", err);
      throw err;
    }
  };

  // Filter pending payments
  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return pendingPayments;
    return pendingPayments.filter(
      (p) =>
        p.tenantId?.name?.toLowerCase().includes(q) ||
        p.tenantId?.code?.toLowerCase().includes(q) ||
        p.utrNumber?.toLowerCase().includes(q) ||
        p.planId?.name?.toLowerCase().includes(q),
    );
  }, [pendingPayments, searchQuery]);

  const pendingCount = summary?.pendingVerifications ?? pendingPayments.length;

  return (
    <div className="w-full space-y-4 animate-in fade-in duration-150">
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D9DED7]">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
            <span>Platform Governance</span>
            <span className="text-slate-300">/</span>
            <span className="text-[#28513D]">Subscriptions</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-[#17251D] tracking-tight">
              Payment Verifications
            </h1>
            {pendingCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 animate-pulse">
                {pendingCount} Pending Review
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Reconcile offline UPI bank payments against official bank statements and activate subscriptions.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-[#D9DED7] hover:bg-[#F5F1E8] hover:text-[#17251D] transition shadow-2xs cursor-pointer disabled:opacity-60 shrink-0 self-start sm:self-center"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin text-[#28513D]" : ""} />
          <span>Sync Records</span>
        </button>
      </div>

      {/* 2. Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Pending Reviews */}
        <div className="bg-gradient-to-br from-blue-50/50 via-white to-white p-4 rounded-2xl border border-blue-200/90 shadow-2xs relative overflow-hidden flex flex-col justify-between">
          {pendingCount > 0 && (
            <div className="absolute top-3 right-3 w-2 h-2 bg-blue-600 rounded-full animate-ping" />
          )}
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center">
              <Clock size={16} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200/60">
              Action Required
            </span>
          </div>
          <div>
            <span className="text-2xl sm:text-3xl font-black text-blue-900 block leading-tight">
              {pendingCount}
            </span>
            <span className="text-xs font-bold text-blue-900/80 block mt-0.5">
              Pending UPI Reviews
            </span>
          </div>
        </div>

        {/* Active Subscriptions */}
        <div className="bg-gradient-to-br from-emerald-50/40 via-white to-white p-4 rounded-2xl border border-emerald-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
              <ShieldCheck size={16} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60">
              Paid
            </span>
          </div>
          <div>
            <span className="text-2xl sm:text-3xl font-black text-slate-900 block leading-tight">
              {summary?.activeSubscriptions ?? 0}
            </span>
            <span className="text-xs font-semibold text-slate-500 block mt-0.5">
              Active Paid Subscriptions
            </span>
          </div>
        </div>

        {/* Expired Accounts */}
        <div className="bg-gradient-to-br from-rose-50/40 via-white to-white p-4 rounded-2xl border border-rose-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center">
              <AlertCircle size={16} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200/60">
              Lapsed
            </span>
          </div>
          <div>
            <span className="text-2xl sm:text-3xl font-black text-slate-900 block leading-tight">
              {summary?.expiredSubscriptions ?? 0}
            </span>
            <span className="text-xs font-semibold text-slate-500 block mt-0.5">
              Expired Accounts
            </span>
          </div>
        </div>
      </div>

      {/* 3. Submissions Table Container */}
      <div className="bg-white rounded-2xl border border-[#D9DED7] shadow-2xs overflow-hidden w-full">
        {/* Integrated Card Header & Search */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#D9DED7] bg-[#F5F1E8]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold text-[#17251D]">
                Offline UPI Submissions Awaiting Bank Statement Reconciliation
              </h3>
              <span className="text-[10px] font-extrabold text-slate-600 bg-white px-2 py-0.5 rounded-full border border-[#D9DED7]">
                {filteredPayments.length} Pending
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Match the 12-digit UTR against official bank records. Early renewals stack automatically.
            </p>
          </div>

          {/* Search Input aligned right directly above table rows */}
          <div className="relative w-full sm:w-64 shrink-0">
            <Search size={14} className="absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by PG, code, UTR..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8.5 pr-7 py-1.5 rounded-xl border border-[#D9DED7] bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition shadow-2xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F1E8] text-slate-600 uppercase font-bold text-[10.5px] tracking-wider border-b border-[#D9DED7]">
              <tr>
                <th className="py-3 px-4 sm:px-5">Tenant Organization</th>
                <th className="py-3 px-4 sm:px-5">Target Plan Tier</th>
                <th className="py-3 px-4 sm:px-5">Amount</th>
                <th className="py-3 px-4 sm:px-5">12-Digit Bank UTR</th>
                <th className="py-3 px-4 sm:px-5">Submission Time</th>
                <th className="py-3 px-4 sm:px-5">Proof Receipt</th>
                <th className="py-3 px-4 sm:px-5 text-right">Verification Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredPayments.map((payment) => (
                <tr key={payment._id} className="hover:bg-[#F5F1E8]/60 transition-colors">
                  <td className="py-3 px-4 sm:px-5">
                    <div className="flex items-center gap-2">
                      <strong className="text-slate-900 text-xs sm:text-sm truncate max-w-[200px]">
                        {payment.tenantId?.name}
                      </strong>
                      <button
                        onClick={() =>
                          handleOpenInspection(
                            payment.tenantId?._id || "",
                            payment.tenantId?.name,
                            payment.tenantId?.code,
                          )
                        }
                        className="p-1 rounded-lg text-slate-400 hover:text-[#28513D] hover:bg-slate-100 transition cursor-pointer shrink-0"
                        title="Inspect Tenant Complete Subscription & Quotas"
                      >
                        <Eye size={13} />
                      </button>
                    </div>
                    <span className="font-mono text-slate-500 text-[11px] block truncate max-w-[220px]">
                      Code: {payment.tenantId?.code} • {payment.tenantId?.contactMobile || "No Mobile"}
                    </span>
                  </td>

                  <td className="py-3 px-4 sm:px-5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-slate-900">{payment.planId?.name}</span>
                      {payment.isUpgrade && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-0.5">
                          <Sparkles size={9} /> Upgrade
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 font-medium block">
                      {payment.planId?.durationDays} Days extension
                    </span>
                  </td>

                  <td className="py-3 px-4 sm:px-5 whitespace-nowrap">
                    <span className="font-extrabold text-[#28513D] text-sm block">
                      ₹{payment.amount}.00
                    </span>
                    {payment.unusedCredit && payment.unusedCredit > 0 ? (
                      <span className="text-[10px] text-emerald-700 font-semibold block">
                        (₹{payment.unusedCredit.toFixed(2)} credit applied)
                      </span>
                    ) : null}
                  </td>

                  <td className="py-3 px-4 sm:px-5 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-indigo-900 bg-indigo-50/80 px-2 py-0.5 rounded-lg border border-indigo-200 text-xs tracking-wider">
                        {payment.utrNumber}
                      </span>
                      <button
                        onClick={() => handleCopyUtr(payment.utrNumber)}
                        className="p-1 hover:bg-slate-200 rounded-lg text-slate-500 transition cursor-pointer"
                        title="Copy UTR"
                      >
                        {copiedUtr === payment.utrNumber ? (
                          <Check size={13} className="text-emerald-600" />
                        ) : (
                          <Copy size={13} />
                        )}
                      </button>
                    </div>
                  </td>

                  <td className="py-3 px-4 sm:px-5 text-slate-600 whitespace-nowrap text-xs">
                    {new Date(payment.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>

                  <td className="py-3 px-4 sm:px-5 whitespace-nowrap">
                    {payment.paymentScreenshotUrl ? (
                      <a
                        href={payment.paymentScreenshotUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#28513D] hover:underline cursor-pointer"
                      >
                        <FileText size={13} />
                        <span>View Proof</span>
                      </a>
                    ) : (
                      <span className="text-slate-400 text-xs italic">None</span>
                    )}
                  </td>

                  <td className="py-3 px-4 sm:px-5 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => {
                          setViewModalPayment(payment);
                          setIsViewModalOpen(true);
                        }}
                        className="px-2.5 py-1.5 rounded-xl border border-[#D9DED7] text-slate-700 bg-white hover:bg-[#F5F1E8] hover:text-[#17251D] font-bold text-xs flex items-center gap-1 transition cursor-pointer shadow-2xs"
                        title="View Detailed Payment Info"
                      >
                        <Eye size={13} className="text-[#28513D]" />
                        <span>View</span>
                      </button>
                      <button
                        onClick={() => {
                          setRejectModalPayment(payment);
                          setIsRejectModalOpen(true);
                        }}
                        className="px-2.5 py-1.5 rounded-xl border border-rose-300 text-rose-600 hover:bg-rose-50 font-bold text-xs transition cursor-pointer shadow-2xs"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => {
                          setVerifyModalPayment(payment);
                          setIsVerifyModalOpen(true);
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white font-bold text-xs shadow-2xs transition cursor-pointer"
                      >
                        Verify & Activate
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredPayments.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-9 sm:py-11 text-center">
                    <div className="flex flex-col items-center justify-center space-y-1.5">
                      <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/80">
                        <CheckCircle2 size={16} />
                      </div>
                      <span className="text-xs font-bold text-slate-800">
                        {searchQuery ? "No matching pending submissions" : "All Submissions Reconciled"}
                      </span>
                      <p className="text-[11px] text-slate-400 max-w-sm">
                        {searchQuery
                          ? `No pending offline UPI payments match "${searchQuery}".`
                          : "Zero pending offline UPI payments awaiting bank reconciliation."}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Detailed Info Modal */}
      <PaymentDetailsModal
        payment={viewModalPayment}
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setViewModalPayment(null);
        }}
        onVerify={(payment) => {
          setIsViewModalOpen(false);
          setVerifyModalPayment(payment);
          setIsVerifyModalOpen(true);
        }}
        onReject={(payment) => {
          setIsViewModalOpen(false);
          setRejectModalPayment(payment);
          setIsRejectModalOpen(true);
        }}
      />

      {/* Verify & Activate Modal */}
      <PaymentVerifyModal
        payment={verifyModalPayment}
        isOpen={isVerifyModalOpen}
        onClose={() => {
          setIsVerifyModalOpen(false);
          setVerifyModalPayment(null);
        }}
        onConfirm={handleVerifyConfirm}
        isProcessing={isProcessing}
      />

      {/* Reject Modal */}
      <PaymentRejectModal
        payment={rejectModalPayment}
        isOpen={isRejectModalOpen}
        onClose={() => {
          setIsRejectModalOpen(false);
          setRejectModalPayment(null);
        }}
        onConfirm={handleRejectConfirm}
        isProcessing={isProcessing}
      />

      {/* Tenant Subscription Complete Dossier Inspection Modal */}
      <TenantSubscriptionInspectionModal
        tenantId={inspectTenantId}
        tenantName={inspectTenantName}
        tenantCode={inspectTenantCode}
        isOpen={isInspectionModalOpen}
        onClose={() => {
          setIsInspectionModalOpen(false);
          setInspectTenantId(null);
        }}
      />
    </div>
  );
};

export default SuperAdminPaymentsPage;