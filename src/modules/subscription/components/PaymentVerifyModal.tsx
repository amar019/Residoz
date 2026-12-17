import React, { useState } from "react";
import { ShieldCheck, CheckCircle2, AlertCircle, Loader2, ExternalLink, Sparkles } from "lucide-react";
import type { AdminPendingPaymentItem } from "../../../types/subscription.types";
import { formatDueDate } from "../../../utils/dateUtils";
import { Modal } from "../../../components/common/Modal";

interface PaymentVerifyModalProps {
  payment: AdminPendingPaymentItem | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (paymentId: string, adminNotes: string) => Promise<void>;
  isProcessing: boolean;
}

export const PaymentVerifyModal: React.FC<PaymentVerifyModalProps> = ({
  payment,
  isOpen,
  onClose,
  onConfirm,
  isProcessing,
}) => {
  const [adminNotes, setAdminNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !payment) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!adminNotes.trim()) {
      setError("Please provide a verification note (e.g. bank statement reference).");
      return;
    }
    try {
      await onConfirm(payment._id, adminNotes.trim());
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to approve payment.");
    }
  };

  const isUpgrade = Boolean(payment.isUpgrade);
  const basePrice = payment.originalAmount || payment.planId?.price;
  const unusedCredit = payment.unusedCredit;

  const modalFooter = (
    <div className="flex items-center justify-end gap-3 w-full">
      <button
        type="button"
        onClick={onClose}
        disabled={isProcessing}
        className="px-4 py-2.5 rounded-xl border border-[#D9DED7] text-slate-700 text-xs font-semibold hover:bg-[#F5F1E8] transition cursor-pointer"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={handleSubmit}
        disabled={isProcessing || !adminNotes.trim()}
        className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition shadow-md shadow-[#28513D]/20 cursor-pointer ${
          !isProcessing && adminNotes.trim()
            ? "bg-[#28513D] hover:bg-[#19382A] text-white"
            : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
        }`}
      >
        {isProcessing ? (
          <>
            <Loader2 size={14} className="animate-spin" />
            <span>Verifying...</span>
          </>
        ) : (
          <>
            <ShieldCheck size={15} />
            <span>Approve & Activate Subscription</span>
          </>
        )}
      </button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Verify & Activate Subscription"
      subtitle={
        isUpgrade
          ? "Validate bank deposit and trigger Immediate Tier Upgrade (Rule 4)"
          : "Validate bank deposit and stack subscription validity (Rule 4)"
      }
      icon={ShieldCheck}
      maxWidth="max-w-lg"
      preventClose={isProcessing}
      footer={modalFooter}
    >
      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Payment & Tenant Summary */}
        <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-2 text-xs">
          <div className="flex justify-between items-center pb-2 border-b border-[#D9DED7]">
            <span className="text-slate-500 font-medium">Tenant Organization</span>
            <strong className="text-slate-900 font-bold">
              {payment.tenantId.name} ({payment.tenantId.code})
            </strong>
          </div>

          <div className="flex justify-between items-center pb-2 border-b border-[#D9DED7]">
            <span className="text-slate-500 font-medium">Target Plan Tier</span>
            <div className="text-right">
              <div className="flex items-center gap-1.5 justify-end">
                <span className="font-semibold text-slate-800">{payment.planId.name}</span>
                {isUpgrade && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-0.5">
                    <Sparkles size={9} /> Upgrade
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-400">
                {payment.planId.durationDays} Days Duration
              </span>
            </div>
          </div>

          {/* Proration Reconciliation Breakdown */}
          {isUpgrade && unusedCredit && unusedCredit > 0 ? (
            <div className="p-2.5 bg-white rounded-xl border border-[#D9DED7] space-y-1 my-1">
              <div className="flex justify-between text-slate-500 text-[11px]">
                <span>Base Plan Price:</span>
                <span>₹{basePrice}</span>
              </div>
              <div className="flex justify-between text-emerald-700 text-[11px] font-medium">
                <span>Prorated Unused Credit:</span>
                <span>-₹{unusedCredit.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-900 font-bold pt-1 border-t border-slate-100">
                <span>Bank Deposit Amount:</span>
                <span className="text-[#28513D] font-black">₹{payment.amount}.00</span>
              </div>
            </div>
          ) : (
            <div className="flex justify-between items-center pb-2 border-b border-[#D9DED7]">
              <span className="text-slate-500 font-medium">Bank Deposit Amount</span>
              <span className="font-extrabold text-[#28513D] text-sm">₹{payment.amount}.00</span>
            </div>
          )}

          <div className="flex justify-between items-center pb-2 border-b border-[#D9DED7]">
            <span className="text-slate-500 font-medium">12-Digit Bank UTR</span>
            {payment.utrNumber ? (
              <strong className="font-mono text-xs font-bold text-[#28513D] bg-white px-2 py-0.5 rounded-lg border border-[#D9DED7]">
                {payment.utrNumber}
              </strong>
            ) : (
              <span className="text-xs text-slate-400 italic">Not provided</span>
            )}
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-500 font-medium">Submission Date</span>
            <span className="text-slate-700 font-semibold">
              {formatDueDate(payment.createdAt)}
            </span>
          </div>
        </div>

        {/* Screenshot Preview */}
        {payment.paymentScreenshotUrl && (
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Receipt Screenshot Proof
            </label>
            <div className="relative border border-[#D9DED7] rounded-2xl overflow-hidden bg-white max-h-48 group">
              <img
                src={payment.paymentScreenshotUrl}
                alt="Receipt"
                className="w-full h-44 object-contain"
              />
              <a
                href={payment.paymentScreenshotUrl}
                target="_blank"
                rel="noreferrer"
                className="absolute bottom-2.5 right-2.5 bg-slate-900/80 hover:bg-slate-900 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition shadow-xs"
              >
                <ExternalLink size={12} />
                <span>Open Full Image</span>
              </a>
            </div>
          </div>
        )}

        {/* Admin Verification Notes */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            Bank Statement Verification Note <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Verified in ICICI Bank current account statement ref #98214"
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white transition shadow-2xs"
          />
          <p className="text-[11px] text-slate-400">
            Recorded in the immutable payment audit ledger visible to the PG Admin.
          </p>
        </div>

        {/* Activation Rule Notice (Immediate Upgrade vs Renewal Stacking) */}
        {isUpgrade ? (
          <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 text-emerald-950 text-xs flex items-start gap-2.5">
            <Sparkles size={16} className="text-[#28513D] shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              <strong>Immediate Tier Upgrade (Rule 4):</strong> Elevates quotas immediately starting today (<code>newPeriodStart = now</code>, <code>newPeriodEnd = now + {payment.planId.durationDays}d</code>).
            </div>
          </div>
        ) : (
          <div className="p-3 bg-blue-50 rounded-2xl border border-blue-200 text-blue-950 text-xs flex items-start gap-2.5">
            <CheckCircle2 size={16} className="text-blue-700 shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              <strong>Renewal Stacking (Rule 4):</strong> Stacks validity on top of current period or trial end date (<code>newPeriodEnd = currentPeriodEnd + {payment.planId.durationDays}d</code>).
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
};