import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  X,
  RotateCcw,
  AlertTriangle,
  Loader2,
  BedDouble,
  Zap,
} from "lucide-react";
import type { DepositRecord, DepositPaymentMethod } from "../../../types/deposit.types";
import {
  useRefundDepositMutation,
  useReleaseBedMutation,
} from "../../../Redux/services/residozApi";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import {
  describePaymentConflictError,
  executeWithIdempotency,
  generateIdempotencyKey,
} from "../../../utils/idempotency";
import { showToastSuccess, showConfirmDialog } from "../../../lib/sweetalert";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

export interface DepositRefundModalProps {
  isOpen: boolean;
  onClose: () => void;
  deposit: DepositRecord | null;
  onSuccess: (updatedDeposit?: DepositRecord) => void;
  bedId?: string;
  bedNumber?: string;
  roomNumber?: string;
  onBedReleased?: () => void;
  preferCombinedRelease?: boolean;
}

const REFUND_METHODS: { value: DepositPaymentMethod; label: string }[] = [
  { value: "BANK_TRANSFER", label: "Bank Transfer (NEFT / IMPS / RTGS)" },
  { value: "UPI", label: "UPI" },
  { value: "CASH", label: "Cash" },
  { value: "CHEQUE", label: "Cheque" },
  { value: "CARD", label: "Debit / Credit Card" },
];

export const DepositRefundModal: React.FC<DepositRefundModalProps> = ({
  isOpen,
  onClose,
  deposit,
  onSuccess,
  bedId,
  bedNumber,
  roomNumber,
  onBedReleased,
  preferCombinedRelease = false,
}) => {
  const paidAmount = deposit?.paidAmount || 0;

  // Form states
  const [refundAmount, setRefundAmount] = useState<number | "">("");
  const [deductionAmount, setDeductionAmount] = useState<number | "">("");
  const [refundReason, setRefundReason] = useState<string>("");
  const [deductionReason, setDeductionReason] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<DepositPaymentMethod>("BANK_TRANSFER");
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [isCombinedReleaseActive, setIsCombinedReleaseActive] = useState<boolean>(preferCombinedRelease);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [processingMessage, setProcessingMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refundDeposit] = useRefundDepositMutation();
  const [releaseBed] = useReleaseBedMutation();
  const idempotencyKeyRef = useRef<string>("");
  const isSubmittingRef = useRef<boolean>(false);

  // Derive associated room/bed information
  const effectiveBedNumber =
    bedNumber ||
    (typeof deposit?.bed === "object" && deposit?.bed?.bedNumber) ||
    undefined;

  const effectiveRoomNumber =
    roomNumber ||
    (typeof deposit?.room === "object" && deposit?.room?.roomNumber) ||
    undefined;

  const effectiveBedId =
    bedId ||
    (typeof deposit?.bed === "object" ? deposit?.bed?._id : typeof deposit?.bed === "string" ? deposit?.bed : undefined);

  useEffect(() => {
    if (deposit && isOpen) {
      // Dynamic initialization from backend deposit record
      setRefundAmount(paidAmount);
      setDeductionAmount(0);
      setRefundReason(deposit.refundReason || "");
      setDeductionReason(deposit.deductionReason || "");
      setPaymentMethod((deposit.paymentMethod as DepositPaymentMethod) || "BANK_TRANSFER");
      setReferenceNumber(deposit.referenceNumber || "");
      setNotes(deposit.notes || "");
      setErrorMessage(null);
      setIsCombinedReleaseActive(preferCombinedRelease);
      setProcessingMessage(null);
      idempotencyKeyRef.current = generateIdempotencyKey();
      isSubmittingRef.current = false;
    } else if (!isOpen) {
      idempotencyKeyRef.current = "";
      isSubmittingRef.current = false;
    }
  }, [deposit, isOpen, paidAmount, preferCombinedRelease]);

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
      : formatPhoneDisplay(deposit.resident?.mobile) || "Resident");

  const handleRefundChange = (val: string) => {
    if (val === "") {
      setRefundAmount("");
      return;
    }
    const num = Number(val);
    setRefundAmount(num);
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
    if (num <= paidAmount) {
      setRefundAmount(paidAmount - num);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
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

    // Financial operation confirmation
    const confirmed = await showConfirmDialog({
      title: "Confirm Deposit Settlement",
      text: `Are you sure you want to refund ₹${numRefund.toLocaleString()}${
        numDeduction > 0 ? ` and deduct ₹${numDeduction.toLocaleString()}` : ""
      } for ${residentName}? The assigned bed will be automatically freed upon completion.`,
      confirmButtonText: "Yes, Confirm Settlement",
      cancelButtonText: "Cancel",
    });

    if (!confirmed || isSubmittingRef.current) {
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateIdempotencyKey();
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setProcessingMessage(null);
    try {
      // 1. Check if combined 1-step release endpoint is requested
      if (isCombinedReleaseActive && effectiveBedId) {
        const combinedRes = await releaseBed({
          bedId: effectiveBedId,
          payload: {
            remarks: notes.trim() || refundReason.trim() || undefined,
            settleDeposit: true,
            refundAmount: numRefund,
            deductionAmount: numDeduction,
            paymentMethod,
            referenceNumber: referenceNumber.trim() || undefined,
            refundReason: numRefund > 0 ? refundReason.trim() : undefined,
            deductionReason: numDeduction > 0 ? deductionReason.trim() : undefined,
            notes: notes.trim() || undefined,
          },
        }).unwrap();

        const resData = (combinedRes as any)?.data?.data || (combinedRes as any)?.data || combinedRes;

        if (resData?.requiresDepositSettlement) {
          throw new Error("Direct release blocked: backend requires manual deposit settlement.");
        }

        if (combinedRes.success) {
          idempotencyKeyRef.current = generateIdempotencyKey();
          showToastSuccess(
            `Security deposit settled (${targetStatus}) and bed "${effectiveBedNumber || "assigned"}" was automatically freed.`
          );
          onSuccess(resData?.deposit || deposit);
          onBedReleased?.();
          onClose();
          return;
        } else {
          setErrorMessage(combinedRes.message || "Failed to process combined bed release & deposit settlement.");
          return;
        }
      }

      // 2. Standard Settlement flow:
      // Call POST /api/pg/deposits/:depositId/refund with Idempotency-Key
      const res = await executeWithIdempotency(
        (key) =>
          refundDeposit({
            depositId: deposit._id,
            payload: {
              refundAmount: numRefund,
              deductionAmount: numDeduction,
              refundReason: numRefund > 0 ? refundReason.trim() : undefined,
              deductionReason: numDeduction > 0 ? deductionReason.trim() : undefined,
              paymentMethod,
              referenceNumber: referenceNumber.trim() || undefined,
              notes: notes.trim() || undefined,
            },
            idempotencyKey: key,
          }).unwrap(),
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
        // Automatically free the associated bed after successful settlement
        if (effectiveBedId) {
          try {
            await releaseBed({
              bedId: effectiveBedId,
              payload: {
                remarks: notes.trim() || undefined,
              },
            }).unwrap();
          } catch {
            // Backend may have automatically freed the bed on refund
          }
        }

        // Show success toast after successful API response that bed was automatically freed
        const bedNotice = effectiveBedNumber
          ? ` and Bed "${effectiveBedNumber}" was automatically freed.`
          : " and associated bed was automatically freed.";

        showToastSuccess(
          `Security deposit settled (${targetStatus}) for ${residentName}${bedNotice}`
        );

        // Refresh relevant deposit and bed information
        onSuccess(res.data);
        onBedReleased?.();
        onClose();
      } else {
        setErrorMessage(res.message || "Failed to process deposit refund.");
      }
    } catch (err: unknown) {
      const conflict = describePaymentConflictError(err);
      setErrorMessage(
        conflict
          ? conflict.message
          : extractApiErrorMessage(err, "Failed to process deposit refund"),
      );
    } finally {
      isSubmittingRef.current = false;
      setProcessingMessage(null);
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
        className="relative w-full bg-white rounded-[24px] shadow-2xl shadow-slate-900/20 border border-[#D9DED7] overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        style={{ width: "min(600px, calc(100vw - 32px))" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#D9DED7] bg-gradient-to-r from-[#F5F1E8] via-white to-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#28513D]/10 text-[#28513D] flex items-center justify-center border border-[#28513D]/20 shadow-2xs">
              <RotateCcw size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#17251D]">
                Deposit Refund & Move-Out Settlement
              </h2>
              <p className="text-xs text-slate-500">
                Settle deposit for {residentName} upon bed checkout
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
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

          {/* Resident & Bed Context Pill */}
          <div className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-white border border-[#D9DED7] flex items-center justify-center text-[#28513D] font-bold">
                <BedDouble size={14} />
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Resident Allocation:</span>
                <span className="font-bold text-[#17251D]">{residentName}</span>
              </div>
            </div>

            {(effectiveBedNumber || effectiveRoomNumber) && (
              <div className="flex items-center gap-2 text-right">
                <div>
                  <span className="text-slate-500 block text-[10px]">Location:</span>
                  <span className="font-bold text-[#17251D]">
                    {effectiveRoomNumber ? `Room ${effectiveRoomNumber}` : ""}
                    {effectiveRoomNumber && effectiveBedNumber ? " • " : ""}
                    {effectiveBedNumber ? `Bed ${effectiveBedNumber}` : ""}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Paid Deposit Summary Banner */}
          <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-600 font-medium">Collected Deposit Available:</span>
              <span className="font-bold text-[#17251D] text-sm">
                ₹{paidAmount.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs text-slate-500">
              <span>Original Agreed Deposit:</span>
              <span>₹{deposit.depositAmount.toLocaleString()}</span>
            </div>
            <div className="pt-2 border-t border-[#D9DED7] flex justify-between items-center text-xs">
              <span className="font-medium text-slate-700">Settlement Target Status:</span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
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
                ? "bg-[#28513D]/10 text-[#28513D] border border-[#28513D]/20"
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
                className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs font-medium text-[#17251D] focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 outline-none"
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
                className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs font-medium text-[#17251D] focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 outline-none"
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
                className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs font-medium text-[#17251D] focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 outline-none cursor-pointer"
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
                placeholder="e.g. NEFT12345678 / UPI Ref"
                className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs font-medium text-[#17251D] focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 outline-none"
              />
            </div>
          </div>

          {/* Remarks & Settlement Notes */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">
              Remarks & Settlement Notes <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Resident completed move-out, keys received, dues cleared..."
              rows={2}
              className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs font-medium text-[#17251D] focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 outline-none resize-none"
            />
          </div>

          {/* Combined 1-Step Bed Release Toggle (if bedId is available) */}
          {effectiveBedId && (
            <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Zap size={14} className="text-emerald-700 shrink-0" />
                <span className="text-emerald-950 font-medium">
                  Combined 1-Step Release & Settlement
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isCombinedReleaseActive}
                  onChange={(e) => setIsCombinedReleaseActive(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-8 h-4 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3.5 after:transition-all peer-checked:bg-[#28513D]"></div>
              </label>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D9DED7]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-[#D9DED7] text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                isSubmitting ||
                isSettlementExceeded ||
                totalSettled <= 0 ||
                (numDeduction > 0 && !deductionReason.trim())
              }
              className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#204c3a] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>{processingMessage || "Processing Settlement..."}</span>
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
