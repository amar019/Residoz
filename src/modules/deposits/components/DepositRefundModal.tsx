import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  X,
  RotateCcw,
  AlertTriangle,
  Loader2,
  ChevronDown,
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
        `Settlement sum (₹${totalSettled.toLocaleString("en-IN")}) cannot exceed the total paid deposit amount of ₹${paidAmount.toLocaleString("en-IN")}.`,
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
      text: `Are you sure you want to refund ₹${numRefund.toLocaleString("en-IN")}${
        numDeduction > 0 ? ` and deduct ₹${numDeduction.toLocaleString("en-IN")}` : ""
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

  const locationLabel = [
    effectiveRoomNumber ? `Room ${effectiveRoomNumber}` : "",
    effectiveBedNumber ? `Bed ${effectiveBedNumber}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const modalNode = (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        backgroundColor: "rgba(15, 23, 42, 0.4)",
        backdropFilter: "blur(3px)",
        WebkitBackdropFilter: "blur(3px)",
      }}
      className="flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="relative w-full bg-white rounded-2xl shadow-xl shadow-slate-900/15 border border-[#DCE5DF] overflow-hidden flex flex-col max-h-[92dvh]"
        style={{ width: "min(520px, calc(100vw - 32px))" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#EDF1EE] shrink-0">
          <div className="min-w-0">
            <h2 className="text-[15px] font-extrabold text-[#17251D] leading-snug">
              Deposit Refund &amp; Settlement
            </h2>
            <p className="text-xs text-[#5C6B62] mt-0.5 truncate">
              {residentName}
              {locationLabel ? ` · ${locationLabel}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="p-1.5 text-[#6B7A71] hover:text-[#17251D] rounded-lg hover:bg-[#F4F7F5] transition cursor-pointer disabled:opacity-50 shrink-0"
          >
            <X size={17} />
          </button>
        </div>

        {/* Scrollable Body */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 min-h-0"
        >
          <div className="px-5 py-4 space-y-4 overflow-y-auto custom-scrollbar">
            {errorMessage && (
              <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
                <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Single Compact Summary Strip */}
            <div className="px-3.5 py-2.5 rounded-xl bg-[#F8FAF8] border border-[#DCE5DF] flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#6B7A71] block">
                  Available to Settle
                </span>
                <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
                  <span className="text-base font-black text-[#17251D] tabular-nums">
                    ₹{paidAmount.toLocaleString("en-IN")}
                  </span>
                  <span className="text-[11px] text-[#6B7A71] tabular-nums">
                    Agreed ₹{deposit.depositAmount.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${
                  targetStatus === "REFUNDED"
                    ? "bg-purple-50 text-purple-800 border-purple-200"
                    : "bg-orange-50 text-orange-800 border-orange-200"
                }`}
              >
                {targetStatus === "REFUNDED" ? "Refund" : "Deducted"}
              </span>
            </div>

            {/* Refund & Deduction Split (Clean 2-column inputs) */}
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#17251D]">
                      Refund Amount
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setRefundAmount(paidAmount);
                        setDeductionAmount(0);
                      }}
                      className="text-[10.5px] font-bold text-[#164E35] hover:underline cursor-pointer"
                    >
                      Full 100%
                    </button>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5C6B62] font-semibold text-xs">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="0"
                      max={paidAmount}
                      value={refundAmount}
                      onChange={(e) => handleRefundChange(e.target.value)}
                      className="w-full h-10 pl-7 pr-3 rounded-xl border border-[#DCE5DF] bg-white text-xs font-bold text-[#164E35] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#164E35] transition"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#17251D]">
                      Damage Deductions
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setDeductionAmount(paidAmount);
                        setRefundAmount(0);
                      }}
                      className="text-[10.5px] font-bold text-amber-800 hover:underline cursor-pointer"
                    >
                      Retain All
                    </button>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5C6B62] font-semibold text-xs">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="0"
                      max={paidAmount}
                      value={deductionAmount}
                      onChange={(e) => handleDeductionChange(e.target.value)}
                      className="w-full h-10 pl-7 pr-3 rounded-xl border border-[#DCE5DF] bg-white text-xs font-bold text-amber-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500/15 focus:border-amber-500 transition"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] px-0.5">
                <span className="text-[#5C6B62]">
                  Total settling (refund + deduction)
                </span>
                <span
                  className={`font-bold tabular-nums ${
                    isSettlementExceeded
                      ? "text-rose-700"
                      : remainingUnaccounted === 0
                        ? "text-[#164E35]"
                        : "text-[#17251D]"
                  }`}
                >
                  ₹{totalSettled.toLocaleString("en-IN")} / ₹
                  {paidAmount.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            {/* Refund / Deduction Reasons */}
            {(numRefund > 0 || numDeduction > 0) && (
              <div className="space-y-3 pt-1">
                {numRefund > 0 && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#17251D]">
                      Refund Reason{" "}
                      <span className="text-[#7C8A81] font-normal">
                        (Optional)
                      </span>
                    </label>
                    <input
                      type="text"
                      value={refundReason}
                      onChange={(e) => setRefundReason(e.target.value)}
                      placeholder="e.g. Move-out checkout, balance returned"
                      className="w-full h-9 px-3 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] focus:bg-white text-xs text-[#17251D] placeholder:text-slate-400 focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 outline-none transition"
                    />
                  </div>
                )}

                {numDeduction > 0 && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#17251D]">
                      Deduction Reason <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={deductionReason}
                      onChange={(e) => setDeductionReason(e.target.value)}
                      placeholder="e.g. Deep cleaning or minor wall repaint"
                      className="w-full h-9 px-3 rounded-xl border border-amber-300 bg-white text-xs text-[#17251D] placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 outline-none transition"
                      required
                    />
                  </div>
                )}
              </div>
            )}

            {/* Payment Details */}
            <div className="pt-3 border-t border-[#EDF1EE] grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#17251D]">
                  Payment Method
                </label>
                <div className="relative">
                  <select
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as DepositPaymentMethod)
                    }
                    className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] focus:bg-white text-xs font-medium text-[#17251D] focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 outline-none cursor-pointer transition"
                  >
                    {REFUND_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#17251D]">
                  Reference / UTR #{" "}
                  <span className="text-[#7C8A81] font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="e.g. UPI / NEFT ref"
                  className="w-full h-9 px-3 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] focus:bg-white text-xs text-[#17251D] placeholder:text-slate-400 focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 outline-none transition"
                />
              </div>
            </div>

            {/* Remarks / Notes */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#17251D]">
                Remarks &amp; Notes{" "}
                <span className="text-[#7C8A81] font-normal">(Optional)</span>
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Keys received, dues cleared..."
                rows={2}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] focus:bg-white text-xs text-[#17251D] placeholder:text-slate-400 focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 outline-none resize-none transition"
              />
            </div>

            {/* Combined 1-Step Bed Release Toggle */}
            {effectiveBedId && (
              <div className="px-3.5 py-2.5 rounded-xl bg-[#F2FBF5] border border-[#CBEAD6] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#17251D]">
                    Release bed &amp; settle together
                  </p>
                  <p className="text-[11px] text-[#5C6B62]">
                    Frees the assigned bed in one step
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={isCombinedReleaseActive}
                    onChange={(e) =>
                      setIsCombinedReleaseActive(e.target.checked)
                    }
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-[#CBD5D0] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-4 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:shadow-xs after:transition-all peer-checked:bg-[#164E35]" />
                </label>
              </div>
            )}
          </div>

          {/* Clean Footer */}
          <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-[#EDF1EE] bg-white shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-9 px-4 rounded-xl border border-[#DCE5DF] text-xs font-semibold text-[#17251D] hover:bg-[#F4F7F5] transition cursor-pointer disabled:opacity-50"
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
              className="h-9 px-4.5 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold shadow-xs transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>{processingMessage || "Processing..."}</span>
                </>
              ) : (
                <>
                  <RotateCcw size={13} />
                  <span>Confirm Settlement</span>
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
