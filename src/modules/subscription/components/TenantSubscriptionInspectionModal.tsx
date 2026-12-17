import React, { useEffect, useState } from "react";
import {
  Building2,
  BedDouble,
  Clock,
  CreditCard,
  FileText,
  Copy,
  Check,
  AlertCircle,
  Loader2,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchTenantSubscriptionInspectionThunk,
  clearTenantInspection,
} from "../superAdminSubscriptionSlice";
import { SubscriptionStatusBadge } from "./SubscriptionStatusBadge";
import { showToastSuccess } from "../../../lib/sweetalert";
import { formatDueDate } from "../../../utils/dateUtils";
import { Modal } from "../../../components/common/Modal";

interface TenantSubscriptionInspectionModalProps {
  tenantId: string | null;
  tenantName?: string;
  tenantCode?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const TenantSubscriptionInspectionModal: React.FC<
  TenantSubscriptionInspectionModalProps
> = ({ tenantId, tenantName, tenantCode, isOpen, onClose }) => {
  const dispatch = useAppDispatch();
  const { tenantInspection, isLoadingInspection, error } = useAppSelector(
    (state) => state.superAdminSubscription,
  );

  const [copiedUtr, setCopiedUtr] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && tenantId) {
      dispatch(fetchTenantSubscriptionInspectionThunk(tenantId));
    } else if (!isOpen) {
      dispatch(clearTenantInspection());
    }
  }, [isOpen, tenantId, dispatch]);

  if (!isOpen || !tenantId) return null;

  const handleCopyUtr = (utr: string) => {
    navigator.clipboard.writeText(utr);
    setCopiedUtr(utr);
    setTimeout(() => setCopiedUtr(null), 2000);
    showToastSuccess("UTR copied to clipboard!");
  };

  const usage = tenantInspection?.usage || { configuredBeds: 0, activeProperties: 0 };
  const currentPlan = tenantInspection?.currentPlan;
  const maxBeds = currentPlan?.maxBeds;
  const maxProps = currentPlan?.maxProperties;

  const modalFooter = (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 w-full">
      <div className="text-[11px] sm:text-xs text-slate-500 font-medium">
        Audit log reflects real-time database state for tenant organization.
      </div>
      <button
        type="button"
        onClick={onClose}
        className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-[#D9DED7] bg-white text-slate-700 text-xs font-bold hover:bg-[#F5F1E8] transition cursor-pointer shrink-0"
      >
        Close Dossier
      </button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${tenantName || "Tenant Organization"} Subscription Dossier`}
      subtitle={
        tenantCode
          ? `Organization Code: ${tenantCode} • Lifecycle & Capacity Audit`
          : "Lifecycle audit, rentable bed limits, and payment transactions"
      }
      icon={Building2}
      maxWidth="max-w-4xl"
      headerExtra={
        <button
          onClick={() => dispatch(fetchTenantSubscriptionInspectionThunk(tenantId))}
          disabled={isLoadingInspection}
          className="p-1.5 text-slate-400 hover:text-[#28513D] rounded-lg hover:bg-slate-100 transition cursor-pointer"
          title="Refresh Details"
        >
          <RefreshCw size={16} className={isLoadingInspection ? "animate-spin text-[#28513D]" : ""} />
        </button>
      }
      footer={modalFooter}
    >
      <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
        {isLoadingInspection && !tenantInspection ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-500 space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#28513D]" />
            <p className="text-xs font-semibold">Fetching complete tenant subscription details...</p>
          </div>
        ) : error ? (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        ) : tenantInspection ? (
          <>
            {/* Top Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
              {/* 1. Lifecycle Status */}
              <div className="bg-[#F5F1E8] p-3 sm:p-4 rounded-2xl border border-[#D9DED7] space-y-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Subscription Status
                </span>
                <div className="pt-1">
                  <SubscriptionStatusBadge status={tenantInspection.status} size="sm" />
                </div>
                <div className="text-xs font-extrabold text-[#28513D] pt-1">
                  {tenantInspection.daysRemaining} Days Remaining
                </div>
              </div>

              {/* 2. Rentable Beds Quota */}
              <div className="bg-[#F5F1E8] p-3 sm:p-4 rounded-2xl border border-[#D9DED7] space-y-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <BedDouble size={13} className="text-[#28513D] shrink-0" />
                  <span className="truncate">Configured Beds</span>
                </span>
                <div className="text-lg sm:text-xl font-black text-slate-900">
                  {usage.configuredBeds}{" "}
                  <span className="text-[11px] sm:text-xs text-slate-400 font-normal">
                    {maxBeds ? `/ ${maxBeds} Beds` : "Beds"}
                  </span>
                </div>
                <div className="text-[10.5px] sm:text-[11px] text-slate-500">
                  All rentable beds
                </div>
              </div>

              {/* 3. Active Properties */}
              <div className="bg-[#F5F1E8] p-3 sm:p-4 rounded-2xl border border-[#D9DED7] space-y-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Building2 size={13} className="text-[#28513D] shrink-0" />
                  <span className="truncate">Active Properties</span>
                </span>
                <div className="text-lg sm:text-xl font-black text-slate-900">
                  {usage.activeProperties}{" "}
                  <span className="text-[11px] sm:text-xs text-slate-400 font-normal">
                    {maxProps ? `/ ${maxProps} Max` : "Active"}
                  </span>
                </div>
                <div className="text-[10.5px] sm:text-[11px] text-slate-500">
                  Hostels / properties active
                </div>
              </div>

              {/* 4. Active Plan Tier */}
              <div className="bg-[#F5F1E8] p-3 sm:p-4 rounded-2xl border border-[#D9DED7] space-y-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <CreditCard size={13} className="text-[#28513D] shrink-0" />
                  <span className="truncate">Assigned Tier</span>
                </span>
                <div className="text-sm font-extrabold text-slate-900 truncate">
                  {currentPlan ? currentPlan.name : (tenantInspection.status === "TRIAL" ? "Platform Trial Tier" : "No Plan")}
                </div>
                <div className="text-[10.5px] sm:text-[11px] text-slate-500 truncate">
                  {currentPlan ? `₹${currentPlan.price} / ${currentPlan.billingCycle.toLowerCase()}` : (tenantInspection.status === "TRIAL" ? "45-Day Free Access" : "No active subscription tier")}
                </div>
              </div>
            </div>

            {/* Dates & Timeline Box */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-[#D9DED7] grid grid-cols-2 md:grid-cols-4 gap-3 text-xs shadow-2xs">
              <div>
                <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Trial Start Date</span>
                <strong className="text-slate-800">
                  {formatDueDate(tenantInspection.trialStartDate)}
                </strong>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Trial End Date</span>
                <strong className="text-rose-700">
                  {formatDueDate(tenantInspection.trialEndDate)}
                </strong>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Current Period Start</span>
                <strong className="text-slate-800">
                  {formatDueDate(tenantInspection.currentPeriodStart)}
                </strong>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Current Period End</span>
                <strong className="text-emerald-700">
                  {formatDueDate(tenantInspection.currentPeriodEnd)}
                </strong>
              </div>
            </div>

            {/* Pending Payment Notification if any */}
            {tenantInspection.pendingPayment && (
              <div className="p-3.5 sm:p-4 rounded-2xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
                <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                  <Clock size={16} className="text-blue-600 animate-spin shrink-0 mt-0.5 sm:mt-0" />
                  <span className="leading-relaxed">
                    Tenant has an unverified payment submission (UTR: <strong className="font-mono">{tenantInspection.pendingPayment.utrNumber}</strong>, Amount: ₹{tenantInspection.pendingPayment.amount}).
                  </span>
                </div>
                <span className="text-[10px] font-bold bg-blue-600 text-white px-2.5 py-0.5 rounded-full self-start sm:self-auto shrink-0">
                  Awaiting Statement Match
                </span>
              </div>
            )}

            {/* Transaction & Payment History */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#17251D] flex items-center gap-2">
                  <FileText size={16} className="text-[#28513D] shrink-0" />
                  <span>Subscription Payment History ({tenantInspection.payments?.length ?? 0})</span>
                </h3>
              </div>

              <div className="border border-[#D9DED7] rounded-2xl overflow-hidden bg-white shadow-2xs">
                {/* Mobile Payment Cards (< 768px) */}
                <div className="md:hidden divide-y divide-slate-100">
                  {tenantInspection.payments?.map((pmt) => (
                    <div key={pmt._id} className="p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 block truncate">
                            {pmt.planId?.name || "Subscription Tier"} ({pmt.planId?.durationDays}d)
                          </span>
                          <span className="text-[11px] text-slate-500 block">
                            {formatDueDate(pmt.createdAt)}
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-extrabold text-[#28513D] text-sm block">
                            ₹{pmt.amount}.00
                          </span>
                          <SubscriptionStatusBadge status={pmt.status} size="sm" />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#F5F1E8]/80 border border-[#D9DED7]">
                        {pmt.utrNumber ? (
                          <>
                            <span className="font-mono font-bold text-slate-800 text-[11px] truncate">
                              UTR: {pmt.utrNumber}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyUtr(pmt.utrNumber!)}
                              className="p-1.5 hover:bg-white rounded-lg text-slate-600 transition cursor-pointer shrink-0"
                              title="Copy UTR"
                            >
                              {copiedUtr === pmt.utrNumber ? (
                                <Check size={13} className="text-emerald-600" />
                              ) : (
                                <Copy size={13} />
                              )}
                            </button>
                          </>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">
                            UTR: Not provided
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <div className="min-w-0">
                          {pmt.status === "APPROVED" ? (
                            <span className="text-emerald-700 font-semibold truncate block">
                              Approved by {pmt.verifiedBy?.firstName || "Super Admin"}
                            </span>
                          ) : pmt.status === "REJECTED" ? (
                            <span className="text-rose-600 font-semibold block">
                              Rejected{pmt.rejectionReason ? `: ${pmt.rejectionReason}` : ""}
                            </span>
                          ) : (
                            <span className="text-blue-600 font-semibold">Under Review</span>
                          )}
                        </div>

                        {pmt.paymentScreenshotUrl && (
                          <a
                            href={pmt.paymentScreenshotUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[#28513D] hover:underline shrink-0"
                          >
                            <ExternalLink size={12} />
                            <span>Proof</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}

                  {(!tenantInspection.payments || tenantInspection.payments.length === 0) && (
                    <div className="py-8 px-4 text-center text-slate-400 text-xs">
                      No payment transactions recorded yet for this organization.
                    </div>
                  )}
                </div>

                {/* Desktop Table (>= 768px) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead className="bg-[#F5F1E8] text-slate-600 uppercase font-bold text-[10px] border-b border-[#D9DED7]">
                      <tr>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Plan Tier</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 px-4">12-Digit Bank UTR</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Verification Details</th>
                        <th className="py-3 px-4 text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {tenantInspection.payments?.map((pmt) => (
                        <tr key={pmt._id} className="hover:bg-[#F5F1E8]/60 transition-colors">
                          <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                            {formatDueDate(pmt.createdAt)}
                          </td>

                          <td className="py-3.5 px-4 font-semibold text-slate-900">
                            {pmt.planId?.name || "Subscription Tier"} ({pmt.planId?.durationDays}d)
                          </td>

                          <td className="py-3.5 px-4 font-extrabold text-[#28513D]">
                            ₹{pmt.amount}.00
                          </td>

                          <td className="py-3.5 px-4">
                            {pmt.utrNumber ? (
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-bold text-slate-800 bg-[#F5F1E8] px-2 py-0.5 rounded-lg border border-[#D9DED7]">
                                  {pmt.utrNumber}
                                </span>
                                <button
                                  onClick={() => handleCopyUtr(pmt.utrNumber!)}
                                  className="p-1 hover:bg-slate-200 rounded text-slate-500 transition cursor-pointer"
                                  title="Copy UTR"
                                >
                                  {copiedUtr === pmt.utrNumber ? (
                                    <Check size={13} className="text-emerald-600" />
                                  ) : (
                                    <Copy size={13} />
                                  )}
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400 italic">Not provided</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <SubscriptionStatusBadge status={pmt.status} size="sm" />
                          </td>

                          <td className="py-3.5 px-4">
                            {pmt.status === "APPROVED" ? (
                              <div className="text-slate-600 space-y-0.5 text-[11px]">
                                <span className="text-emerald-700 font-bold block">
                                  Approved by {pmt.verifiedBy?.firstName || "Super Admin"}
                                </span>
                                {pmt.adminNotes && (
                                  <span className="italic block text-slate-500">"{pmt.adminNotes}"</span>
                                )}
                              </div>
                            ) : pmt.status === "REJECTED" ? (
                              <div className="text-rose-600 text-[11px]">
                                <span className="font-bold block">Rejected</span>
                                <span>{pmt.rejectionReason}</span>
                              </div>
                            ) : (
                              <span className="text-blue-600 font-semibold animate-pulse text-[11px]">
                                Under Review
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            {pmt.paymentScreenshotUrl ? (
                              <a
                                href={pmt.paymentScreenshotUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#28513D] hover:underline"
                              >
                                <ExternalLink size={12} />
                                <span>Proof</span>
                              </a>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      ))}

                      {(!tenantInspection.payments || tenantInspection.payments.length === 0) && (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                            No payment transactions recorded yet for this organization.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </Modal>
  );
};
