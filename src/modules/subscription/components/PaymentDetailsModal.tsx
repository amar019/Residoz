import React, { useState } from "react";
import {
  Building2,
  Phone,
  Layers,
  CreditCard,
  Clock,
  ShieldCheck,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Sparkles,
  User,
  BedDouble,
  Home,
} from "lucide-react";
import type { AdminPendingPaymentItem } from "../../../types/subscription.types";
import { Modal } from "../../../components/common/Modal";
import { showToastSuccess } from "../../../lib/sweetalert";

interface PaymentDetailsModalProps {
  payment: AdminPendingPaymentItem | null;
  isOpen: boolean;
  onClose: () => void;
  onVerify?: (payment: AdminPendingPaymentItem) => void;
  onReject?: (payment: AdminPendingPaymentItem) => void;
}

export const PaymentDetailsModal: React.FC<PaymentDetailsModalProps> = ({
  payment,
  isOpen,
  onClose,
  onVerify,
  onReject,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen || !payment) return null;

  const handleCopy = (text: string, key: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
    showToastSuccess(`${label} copied to clipboard!`);
  };

  const formatDateTime = (dateStr?: string | null): string => {
    if (!dateStr) return "—";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    } catch {
      return dateStr;
    }
  };

  const isUpgrade = Boolean(payment.isUpgrade);
  const basePrice = payment.originalAmount ?? payment.planId?.price;
  const unusedCredit = payment.unusedCredit ?? 0;

  const modalFooter = (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full">
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <span className="font-mono text-[11px] text-slate-400 truncate max-w-[180px]">
          ID: {payment._id}
        </span>
      </div>

      <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 rounded-xl border border-[#D9DED7] text-slate-700 bg-white hover:bg-[#F5F1E8] text-xs font-semibold transition cursor-pointer shadow-2xs"
        >
          Close
        </button>

        {payment.status === "PENDING_VERIFICATION" && onReject && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onReject(payment);
            }}
            className="px-4 py-2.5 rounded-xl border border-rose-300 text-rose-600 hover:bg-rose-50 text-xs font-bold transition cursor-pointer shadow-2xs"
          >
            Reject Payment
          </button>
        )}

        {payment.status === "PENDING_VERIFICATION" && onVerify && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onVerify(payment);
            }}
            className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-[#28513D]/20 transition cursor-pointer"
          >
            <ShieldCheck size={14} />
            <span>Verify & Activate</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-base sm:text-lg font-black text-[#17251D]">
            Payment Transaction Details
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200 inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
            Pending Verification
          </span>
          {isUpgrade && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
              <Sparkles size={10} />
              Upgrade
            </span>
          )}
        </div>
      }
      subtitle="Complete offline UPI deposit reconciliation record and metadata"
      maxWidth="max-w-2xl"
      footer={modalFooter}
    >
      <div className="space-y-4 py-1 text-slate-700 text-xs">
        {/* 1. Transaction Hero Banner */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#F5F1E8] via-[#FDFCF8] to-white border border-[#D9DED7] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Payment Amount
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl sm:text-3xl font-black text-[#28513D]">
                ₹{payment.amount}.00
              </span>
              {unusedCredit > 0 && (
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  ₹{unusedCredit.toFixed(2)} Credit Applied
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">
              Method: <strong className="text-slate-800">{payment.paymentMethod || "UPI_MANUAL"}</strong>
            </span>
          </div>

          {/* UTR Pill */}
          <div className="bg-white p-3 rounded-xl border border-[#D9DED7] flex flex-col sm:items-end justify-center shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              12-Digit Bank UTR / Ref
            </span>
            <div className="flex items-center gap-2 mt-1">
              <span className="font-mono font-black text-indigo-950 bg-indigo-50/80 px-2.5 py-1 rounded-lg border border-indigo-200 text-xs sm:text-sm tracking-wider">
                {payment.utrNumber}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(payment.utrNumber, "utr", "UTR Number")}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 transition cursor-pointer"
                title="Copy UTR"
              >
                {copiedKey === "utr" ? (
                  <Check size={14} className="text-emerald-600" />
                ) : (
                  <Copy size={14} />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* 2. Grid: Tenant Organization & Target Plan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Tenant Info Card */}
          <div className="bg-white p-3.5 rounded-xl border border-[#D9DED7] space-y-2.5 shadow-2xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 font-bold text-[#17251D]">
                <Building2 size={15} className="text-[#28513D]" />
                <span>Tenant Organization</span>
              </div>
              {payment.tenantId?.status && (
                <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {payment.tenantId.status}
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <div>
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">PG Business Name</span>
                <span className="text-sm font-black text-slate-900 block truncate">
                  {payment.tenantId?.name || "—"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block font-semibold">Tenant Code</span>
                  <span className="font-mono font-bold text-slate-800 text-xs">
                    {payment.tenantId?.code || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block font-semibold">Contact Phone</span>
                  <span className="font-semibold text-slate-800 text-xs flex items-center gap-1">
                    <Phone size={11} className="text-slate-400" />
                    {payment.tenantId?.contactMobile || "—"}
                  </span>
                </div>
              </div>

              {payment.tenantId?._id && (
                <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="text-[10px] text-slate-400">Tenant DB ID:</span>
                  <div className="flex items-center gap-1 font-mono text-[10.5px]">
                    <span className="truncate max-w-[140px]">{payment.tenantId._id}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(payment.tenantId._id!, "tenantId", "Tenant ID")}
                      className="p-0.5 hover:text-[#28513D] text-slate-400 cursor-pointer"
                      title="Copy Tenant ID"
                    >
                      {copiedKey === "tenantId" ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} />}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Target Plan Tier Card */}
          <div className="bg-white p-3.5 rounded-xl border border-[#D9DED7] space-y-2.5 shadow-2xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 font-bold text-[#17251D]">
                <Layers size={15} className="text-[#28513D]" />
                <span>Target Plan Tier</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7]">
                {payment.planId?.durationDays} Days Validity
              </span>
            </div>

            <div className="space-y-1.5">
              <div>
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">Plan Name</span>
                <span className="text-sm font-black text-slate-900 block truncate">
                  {payment.planId?.name || "—"}
                </span>
                <span className="text-[10.5px] font-mono text-slate-400 block">
                  Slug: {payment.planId?.slug || "—"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block font-semibold">Max Beds</span>
                  <span className="font-bold text-slate-800 text-xs flex items-center gap-1">
                    <BedDouble size={12} className="text-slate-400" />
                    {payment.planId?.maxBeds !== undefined ? `${payment.planId.maxBeds} Beds` : "Unlimited"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block font-semibold">Max Properties</span>
                  <span className="font-bold text-slate-800 text-xs flex items-center gap-1">
                    <Home size={12} className="text-slate-400" />
                    {payment.planId?.maxProperties !== undefined ? `${payment.planId.maxProperties} Property` : "1 Property"}
                  </span>
                </div>
              </div>

              {payment.subscriptionId && (
                <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="text-[10px] text-slate-400">Subscription Ref:</span>
                  <div className="flex items-center gap-1 font-mono text-[10.5px]">
                    <span className="truncate max-w-[140px]">{payment.subscriptionId}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(payment.subscriptionId!, "subId", "Subscription ID")}
                      className="p-0.5 hover:text-[#28513D] text-slate-400 cursor-pointer"
                      title="Copy Subscription ID"
                    >
                      {copiedKey === "subId" ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} />}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3. Financial Calculation Breakdown */}
        <div className="bg-white p-3.5 rounded-xl border border-[#D9DED7] space-y-2 shadow-2xs">
          <div className="flex items-center gap-2 font-bold text-[#17251D] pb-1.5 border-b border-slate-100">
            <CreditCard size={15} className="text-[#28513D]" />
            <span>Pricing & Credit Reconciliation</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            <div className="p-2 rounded-lg bg-[#F5F1E8]/50 border border-slate-100">
              <span className="text-[10px] text-slate-400 font-semibold block uppercase">Standard Plan Price</span>
              <span className="font-bold text-slate-900 text-xs">
                ₹{basePrice ?? payment.amount}.00
              </span>
            </div>

            <div className="p-2 rounded-lg bg-[#F5F1E8]/50 border border-slate-100">
              <span className="text-[10px] text-slate-400 font-semibold block uppercase">Unused Credit Applied</span>
              <span className={`font-bold text-xs ${unusedCredit > 0 ? "text-emerald-700" : "text-slate-600"}`}>
                ₹{unusedCredit.toFixed(2)}
              </span>
            </div>

            <div className="p-2 rounded-lg bg-[#F5F1E8]/50 border border-slate-100">
              <span className="text-[10px] text-slate-400 font-semibold block uppercase">Payable Balance</span>
              <span className="font-extrabold text-[#28513D] text-xs">
                ₹{payment.amount}.00
              </span>
            </div>

            <div className="p-2 rounded-lg bg-[#F5F1E8]/50 border border-slate-100">
              <span className="text-[10px] text-slate-400 font-semibold block uppercase">Operation Mode</span>
              <span className="font-bold text-slate-800 text-xs flex items-center gap-1">
                {isUpgrade ? (
                  <>
                    <Sparkles size={11} className="text-emerald-600" /> Tier Upgrade
                  </>
                ) : (
                  <>Standard Renewal</>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* 4. Submission & Audit Log */}
        <div className="bg-white p-3.5 rounded-xl border border-[#D9DED7] space-y-2.5 shadow-2xs">
          <div className="flex items-center gap-2 font-bold text-[#17251D] pb-1.5 border-b border-slate-100">
            <Clock size={15} className="text-[#28513D]" />
            <span>Audit & Submission History</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <span className="text-[10px] text-slate-400 uppercase block font-semibold">Payment Timestamp</span>
              <span className="font-semibold text-slate-800 text-xs">
                {formatDateTime(payment.paymentDate)}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 uppercase block font-semibold">Form Submitted At</span>
              <span className="font-semibold text-slate-800 text-xs">
                {formatDateTime(payment.createdAt)}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 uppercase block font-semibold">Submitted By User</span>
              <span className="font-semibold text-slate-800 text-xs flex items-center gap-1">
                <User size={12} className="text-slate-400" />
                {payment.submittedBy?.mobile || payment.submittedBy?._id || "PG Admin"}
              </span>
            </div>
          </div>

          {payment.notes && (
            <div className="p-2.5 rounded-lg bg-[#F5F1E8]/60 border border-[#D9DED7] mt-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Admin / Submitter Notes:</span>
              <p className="text-xs text-slate-800 whitespace-pre-wrap">{payment.notes}</p>
            </div>
          )}
        </div>

        {/* 5. Payment Proof Screenshot / Receipt */}
        <div className="bg-white p-3.5 rounded-xl border border-[#D9DED7] space-y-2 shadow-2xs">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
            <div className="flex items-center gap-2 font-bold text-[#17251D]">
              <FileText size={15} className="text-[#28513D]" />
              <span>Deposit Slip / Payment Proof</span>
            </div>
            {payment.paymentScreenshotUrl && (
              <a
                href={payment.paymentScreenshotUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-[#28513D] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Open Full Image</span>
                <ExternalLink size={12} />
              </a>
            )}
          </div>

          {payment.paymentScreenshotUrl ? (
            <div className="mt-2 flex items-center justify-center p-2 rounded-xl bg-slate-50 border border-slate-200/80">
              <img
                src={payment.paymentScreenshotUrl}
                alt="Payment proof receipt"
                className="max-h-56 rounded-lg object-contain border border-slate-200 shadow-xs"
              />
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic py-2">
              No deposit slip image attached. Reconcile directly via UTR: <strong className="text-slate-700 font-mono">{payment.utrNumber}</strong>.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default PaymentDetailsModal;
