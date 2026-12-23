import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  RotateCcw,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { cancelPaymentAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import {
  describePaymentConflictError,
  executeWithIdempotency,
  generateIdempotencyKey,
} from "../../../utils/idempotency";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";

interface CancelPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  paymentId: string | null;
  amount?: number;
  referenceNumber?: string;
  residentName?: string;
}

const QUICK_REASONS = [
  "Duplicate entry",
  "Wrong amount entered",
  "Wrong payment method",
  "Cheque bounced / failed",
];

export const CancelPaymentModal: React.FC<CancelPaymentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  paymentId,
  amount,
  referenceNumber,
  residentName,
}) => {
  const [reason, setReason] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [processingMessage, setProcessingMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const idempotencyKeyRef = useRef<string>("");
  const isSubmittingRef = useRef<boolean>(false);

  useEffect(() => {
    if (isOpen && paymentId) {
      idempotencyKeyRef.current = generateIdempotencyKey();
      isSubmittingRef.current = false;
    } else if (!isOpen) {
      idempotencyKeyRef.current = "";
      isSubmittingRef.current = false;
    }
  }, [isOpen, paymentId]);

  if (!isOpen || !paymentId) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    setErrorMessage(null);

    if (!reason.trim()) {
      setErrorMessage("Please state a clear justification/reason for reversing this payment.");
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateIdempotencyKey();
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setProcessingMessage(null);
    try {
      const res = await executeWithIdempotency(
        (key) => cancelPaymentAPI(paymentId, { reason: reason.trim() }, key),
        {
          key: idempotencyKeyRef.current,
          onProcessingRetry: () => {
            setProcessingMessage("Processing payment...");
          },
          onRotateKey: () => {
            idempotencyKeyRef.current = generateIdempotencyKey();
          },
          onConcurrentConflict: () => {
            onSuccess();
          },
        },
      );
      if (res.success) {
        showToastSuccess("Payment Reversal Completed", "Balance restored to rent record.");
        onSuccess();
        onClose();
      } else {
        setErrorMessage(res.message || "Failed to cancel payment transaction.");
      }
    } catch (err: unknown) {
      const conflict = describePaymentConflictError(err);
      if (conflict) {
        setErrorMessage(conflict.message);
        showErrorAlert(conflict.title, conflict.message);
      } else {
        const msg = extractApiErrorMessage(err, "Payment cancellation failed");
        setErrorMessage(msg);
        showErrorAlert("Reversal Failed", msg);
      }
    } finally {
      isSubmittingRef.current = false;
      setProcessingMessage(null);
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Reverse Payment Transaction"
      subtitle="Void recorded payment and restore bill balance"
      icon={RotateCcw}
      maxWidth="max-w-md"
      preventClose={isSubmitting}
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {/* Target Payment Info */}
        <div className="p-4 bg-rose-50/70 border border-rose-200/80 rounded-2xl text-xs space-y-1">
          <div className="flex items-center justify-between font-bold text-slate-900">
            <span>{residentName || "Resident Payment"}</span>
            <span className="text-sm font-extrabold text-rose-700">
              ₹{(amount || 0).toLocaleString()}
            </span>
          </div>
          <p className="text-slate-500 font-mono text-[11px]">
            Txn ID: {paymentId} {referenceNumber ? `• Ref: ${referenceNumber}` : ""}
          </p>
        </div>

        {/* Audit Rule Callout */}
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 flex items-start gap-2.5">
          <ShieldAlert size={17} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 leading-relaxed">
            <p className="font-bold">Financial Audit Protection</p>
            <p className="text-[11px] text-amber-800">
              Residoz will atomically restore the rent record balance, mark this transaction as <strong>REVERSED</strong>, and record a negative reversal transaction in the financial audit trail without erasing history.
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-2">
            <AlertTriangle size={16} className="text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Reversal Reason Field */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Reason for Reversal <span className="text-rose-500">*</span>
          </label>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {QUICK_REASONS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setReason(preset)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                  reason === preset
                    ? "bg-rose-600 text-white border-rose-600"
                    : "bg-white text-slate-600 border-[#D9DED7] hover:border-rose-300 hover:text-rose-700"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
            placeholder="e.g. Bounced cheque, erroneous duplicate entry, resident UPI refund requested"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 text-xs font-medium text-slate-800 bg-white"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D9DED7]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl border border-[#D9DED7] text-slate-700 hover:bg-[#F5F1E8] text-xs font-semibold transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !reason.trim()}
            className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                {processingMessage || "Reversing..."}
              </>
            ) : (
              <>
                <RotateCcw size={15} />
                Confirm Reversal
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
