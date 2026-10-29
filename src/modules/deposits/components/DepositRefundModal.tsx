import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  X,
  RotateCcw,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  HelpCircle,
  Building2,
  IndianRupee,
  ShieldAlert,
} from "lucide-react";
import type { DepositRecord, DepositPaymentMethod } from "../../../types/deposit.types";
import { processDepositRefundAPI } from "../depositsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

interface DepositRefundModalProps {
  isOpen: boolean;
  onClose: () => void;
  deposit: DepositRecord | null;
  onSuccess: (updatedDeposit?: DepositRecord) => void;
}

const REFUND_METHODS: { value: DepositPaymentMethod; label: string }[] = [
  { value: "BANK_TRANSFER", label: "Bank Transfer (NEFT / IMPS / RTGS)" },
  { value: "UPI", label: "UPI" },
  { value: "CASH", label: "Cash" },
  { value: "CHEQUE", label: "Cheque" },
];

export const DepositRefundModal: React.FC<DepositRefundModalProps> = ({
  isOpen,
  onClose,
  deposit,
  onSuccess,
}) => {
  const paidAmount = deposit?.paidAmount || 0;

  // Form states
  const [refundAmount, setRefundAmount] = useState<number | "">("");
  const [deductionAmount, setDeductionAmount] = useState<number | "">("");
  const [refundReason, setRefundReason] = useState<string>(
    "Resident checkout - balance security deposit returned"
  );
  const [deductionReason, setDeductionReason] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<DepositPaymentMethod>("BANK_TRANSFER");
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (deposit && isOpen) {
      // Default: full refund to resident, zero deductions
      setRefundAmount(paidAmount);
      setDeductionAmount(0);
      setRefundReason("Resident checkout - balance security deposit returned");
      setDeductionReason("");
      setPaymentMethod("BANK_TRANSFER");
      setReferenceNumber("");
      setNotes("");
      setErrorMessage(null);
    }
  }, [deposit, isOpen, paidAmount]);

  // Lock background scroll when modal is active
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !deposit) return null;

  const numRefund = typeof refundAmount === "number" ? refundAmount : 0;
  const numDeduction = typeof deductionAmount === "number" ? deductionAmount : 0;
  const totalSettled = numRefund + numDeduction;
  const isSettlementExceeded = totalSettled > paidAmount;
  const remainingUnaccounted = paidAmount - totalSettled;

  // Target status calculation
  const targetStatus = numRefund > 0 ? "REFUNDED" : "DEDUCTED";

  const residentName =
    deposit.resident?.fullName ||
    (deposit.resident?.profile?.firstName
      ? `${deposit.resident.profile.firstName} ${deposit.resident.profile.lastName || ""}`.trim()
      : deposit.resident?.mobile || "Resident");

  const handleRefundChange = (val: string) => {
    if (val === "") {
      setRefundAmount("");
      return;
    }
    const num = Number(val);
    setRefundAmount(num);
    // Optionally auto-calculate remaining as deduction
    if (num <= paidAmount) {
      setDeductionAmount(paidAmount - num);
    }
  };

  const handleDeductionChange = (val: string) => {
    if (val === "") {
      setDeductionAmount("");
      return;
    }
    const num = Number(val);
    setDeductionAmount(num);
    // Auto-calculate remaining as refund
    if (num <= paidAmount) {
      setRefundAmount(paidAmount - num);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (paidAmount <= 0) {
      setErrorMessage("Cannot process refund: No deposit amount has been collected yet.");
      return;
    }

    if (totalSettled <= 0) {
      setErrorMessage("Total settlement amount must be greater than zero.");
      return;
    }

    if (isSettlementExceeded) {
      setErrorMessage(
        `Settlement sum (₹${totalSettled.toLocaleString()}) cannot exceed the total paid deposit amount of ₹${paidAmount.toLocaleString()}.`
      );
      return;
    }

    if (numDeduction > 0 && !deductionReason.trim()) {
      setErrorMessage("Please specify a deduction reason for retained damages/repairs.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await processDepositRefundAPI(deposit._id, {
        refundAmount: numRefund,
        deductionAmount: numDeduction,
        refundReason: numRefund > 0 ? refundReason.trim() : undefined,
        deductionReason: numDeduction > 0 ? deductionReason.trim() : undefined,
        paymentMethod,
        referenceNumber: referenceNumber.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      if (res.success) {
        showToastSuccess(
          `Security deposit settled (${targetStatus}) for ${residentName}!`
        );
        onSuccess(res.data);
        onClose();
      } else {
        setErrorMessage(res.message || "Failed to process deposit refund.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to process deposit refund");
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalNode = (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        backgroundColor: "rgba(15, 23, 42, 0.45)",
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)",
      }}
      className="flex items-center justify-center p-4 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="relative w-full bg-white rounded-[24px] shadow-2xl shadow-slate-900/20 border border-[#E8E0D8] overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        style={{ width: "min(600px, calc(100vw - 32px))" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#E8E0D8] bg-gradient-to-r from-amber-50/50 via-white to-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center border border-amber-200 shadow-2xs">
              <RotateCcw size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111827]">
                Deposit Refund & Move-Out Settlement
              </h2>
              <p className="text-xs text-slate-500">
                Settle deposit for {residentName} upon checkout
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[85vh] overflow-y-auto custom-scrollbar">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Paid Deposit Summary Banner */}
          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500">Collected Deposit Available:</span>
              <span className="font-bold text-[#111827] text-sm">
                ₹{paidAmount.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs text-slate-500">
              <span>Original Deposit Term:</span>
              <span>₹{deposit.depositAmount.toLocaleString()}</span>
            </div>
            <div className="pt-2 border-t border-[#E8E0D8] flex justify-between items-center text-xs">
              <span className="font-medium text-slate-700">Settlement Target Status:</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  targetStatus === "REFUNDED"
                    ? "bg-purple-100 text-purple-800"
                    : "bg-orange-100 text-orange-800"
                }`}
              >
                {targetStatus}
              </span>
            </div>
          </div>

          {/* Dual Settlement Split Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Refund to Resident */}
            <div className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-emerald-900">
                  Refund to Resident (INR)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setRefundAmount(paidAmount);
                    setDeductionAmount(0);
                  }}
                  className="text-[10px] font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  Full 100%
                </button>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-2 text-emerald-700 font-bold text-xs">
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  max={paidAmount}
                  value={refundAmount}
                  onChange={(e) => handleRefundChange(e.target.value)}
                  className="w-full pl-7 pr-3 py-1.5 rounded-xl border border-emerald-300 bg-white text-xs font-bold text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  required
                />
              </div>
            </div>

            {/* Deductions for damages */}
            <div className="p-3.5 rounded-2xl border border-amber-200 bg-amber-50/40 space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-amber-900">
                  Damage Deductions (INR)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setDeductionAmount(paidAmount);
                    setRefundAmount(0);
                  }}
                  className="text-[10px] font-bold text-amber-700 hover:underline cursor-pointer"
                >
                  Retain All
                </button>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-2 text-amber-700 font-bold text-xs">
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  max={paidAmount}
                  value={deductionAmount}
                  onChange={(e) => handleDeductionChange(e.target.value)}
                  className="w-full pl-7 pr-3 py-1.5 rounded-xl border border-amber-300 bg-white text-xs font-bold text-amber-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>
          </div>

          {/* Settlement Balance Summary Pill */}
          <div
            className={`p-2.5 rounded-xl text-xs flex justify-between items-center ${
              isSettlementExceeded
                ? "bg-rose-50 text-rose-700 border border-rose-200"
                : remainingUnaccounted === 0
                ? "bg-[#285F49]/10 text-[#285F49] border border-[#285F49]/20"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            <span>Total Settlement (Refund + Deductions):</span>
            <span className="font-bold">
              ₹{totalSettled.toLocaleString()} / ₹{paidAmount.toLocaleString()}
            </span>
          </div>

          {/* Refund Reason (if refund > 0) */}
          {numRefund > 0 && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">
                Refund Reason / Notes
              </label>
              <input
                type="text"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="e.g. Resident checkout - balance security deposit returned"
                className="w-full px-3 py-2 rounded-xl border border-[#E8E0D8] bg-white text-xs font-medium text-[#111827] focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15 outline-none"
              />
            </div>
          )}

          {/* Deduction Reason (required if deduction > 0) */}
          {numDeduction > 0 && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">
                Deduction Reason <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={deductionReason}
                onChange={(e) => setDeductionReason(e.target.value)}
                placeholder="e.g. Room deep cleaning & minor wall repaint"
                className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs font-medium text-[#111827] focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 outline-none"
                required
              />
            </div>
          )}

          {/* Payment Method & Reference for Refund */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">
                Refund Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as DepositPaymentMethod)}
                className="w-full px-3 py-2 rounded-xl border border-[#E8E0D8] bg-white text-xs font-medium text-[#111827] focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15 outline-none cursor-pointer"
              >
                {REFUND_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">
                Refund Reference / UTR #
              </label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="e.g. NEFT12345678"
                className="w-full px-3 py-2 rounded-xl border border-[#E8E0D8] bg-white text-xs font-medium text-[#111827] focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15 outline-none"
              />
            </div>
          </div>

          {/* Additional Notes */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">
              Audit Settlement Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Key handed over, room inspected by supervisor..."
              rows={2}
              className="w-full px-3 py-2 rounded-xl border border-[#E8E0D8] bg-white text-xs font-medium text-[#111827] focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15 outline-none resize-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E8E0D8]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#E8E0D8] text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isSettlementExceeded || totalSettled <= 0}
              className="px-5 py-2 rounded-xl bg-amber-700 text-white text-xs font-bold hover:bg-amber-800 shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Processing Settlement...</span>
                </>
              ) : (
                <>
                  <RotateCcw size={14} />
                  <span>
                    Confirm Settlement ({targetStatus})
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
};
export default DepositRefundModal;

