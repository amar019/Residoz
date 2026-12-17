import React, { useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import type { AdminPendingPaymentItem } from "../../../types/subscription.types";
import { Modal } from "../../../components/common/Modal";

interface PaymentRejectModalProps {
  payment: AdminPendingPaymentItem | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (paymentId: string, rejectionReason: string) => Promise<void>;
  isProcessing: boolean;
}

export const PaymentRejectModal: React.FC<PaymentRejectModalProps> = ({
  payment,
  isOpen,
  onClose,
  onConfirm,
  isProcessing,
}) => {
  const [rejectionReason, setRejectionReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !payment) return null;

  const quickReasons = [
    "UTR not found in bank statement for transaction date.",
    "Amount mismatch between bank credit and submitted plan price.",
    "Duplicate submission or invalid transaction reference number.",
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanReason = rejectionReason.trim();
    if (!cleanReason) {
      setError("Please specify a clear rejection reason for the PG Admin.");
      return;
    }

    try {
      await onConfirm(payment._id, cleanReason);
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to reject payment.");
    }
  };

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
        disabled={isProcessing || !rejectionReason.trim()}
        className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition shadow-md shadow-rose-600/20 cursor-pointer ${
          !isProcessing && rejectionReason.trim()
            ? "bg-rose-600 hover:bg-rose-700 text-white"
            : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
        }`}
      >
        {isProcessing ? (
          <>
            <Loader2 size={14} className="animate-spin" />
            <span>Rejecting...</span>
          </>
        ) : (
          <>
            <AlertCircle size={15} />
            <span>Confirm Rejection</span>
          </>
        )}
      </button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Reject Payment Submission"
      subtitle={
        payment.utrNumber
          ? `UTR #${payment.utrNumber} • Notify PG Admin of rejection details`
          : "Notify PG Admin of rejection details"
      }
      icon={AlertCircle}
      maxWidth="max-w-md"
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

        {/* Transaction Summary Card */}
        <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-xs text-slate-700 space-y-2">
          <div className="flex justify-between items-center pb-2 border-b border-[#D9DED7]">
            <span className="text-slate-500 font-medium">Tenant Organization</span>
            <strong className="text-slate-900 font-bold">
              {payment.tenantId.name} ({payment.tenantId.code})
            </strong>
          </div>
          <div className="flex justify-between items-center pb-2 border-b border-[#D9DED7]">
            <span className="text-slate-500 font-medium">Amount Submitted</span>
            <strong className="text-[#28513D] font-black">₹{payment.amount}.00</strong>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500 font-medium">12-Digit Bank UTR</span>
            <strong className="font-mono text-xs font-bold text-slate-900 bg-white px-2 py-0.5 rounded-lg border border-[#D9DED7]">
              {payment.utrNumber}
            </strong>
          </div>
        </div>

        {/* Quick Reason Selection */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Quick Select Common Reason
          </label>
          <div className="flex flex-col gap-1.5">
            {quickReasons.map((r, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setRejectionReason(r)}
                className={`text-left text-xs p-2 rounded-xl border transition cursor-pointer leading-snug ${
                  rejectionReason === r
                    ? "bg-[#F5F1E8] border-[#28513D] text-[#28513D] font-bold"
                    : "bg-white border-[#D9DED7] text-slate-600 hover:bg-[#F5F1E8]"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Rejection Reason Textarea */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            Rejection Reason Note <span className="text-rose-500">*</span>
          </label>
          <textarea
            required
            rows={3}
            placeholder="Explain why the payment could not be verified..."
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 bg-white transition shadow-2xs"
          />
          <p className="text-[11px] text-slate-400">
            This reason will appear in the PG Admin's payment history so they can submit a corrected UTR.
          </p>
        </div>
      </form>
    </Modal>
  );
};
