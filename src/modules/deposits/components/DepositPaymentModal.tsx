import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import {
  X,
  AlertCircle,
  Loader2,
  CheckCircle2,
  FileCheck2,
  Building2,
  User,
} from "lucide-react";
import type { DepositRecord, DepositPaymentMethod } from "../../../types/deposit.types";
import { useRecordDepositPaymentMutation } from "../../../Redux/services/residozApi";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import {
  describePaymentConflictError,
  executeWithIdempotency,
  generateIdempotencyKey,
} from "../../../utils/idempotency";
import { showToastSuccess } from "../../../lib/sweetalert";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface DepositPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  deposit: DepositRecord | null;
  onSuccess: (updatedDeposit?: DepositRecord) => void;
  onViewReceipt?: (receiptNumber: string) => void;
}

const PAYMENT_METHODS: { value: DepositPaymentMethod; label: string }[] = [
  { value: "UPI", label: "UPI (Google Pay / PhonePe / Paytm)" },
  { value: "BANK_TRANSFER", label: "Bank Transfer (NEFT / IMPS / RTGS)" },
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Debit / Credit Card" },
  { value: "CHEQUE", label: "Cheque" },
  { value: "NET_BANKING", label: "Net Banking" },
];

export const DepositPaymentModal: React.FC<DepositPaymentModalProps> = ({
  isOpen,
  onClose,
  deposit,
  onSuccess,
  onViewReceipt,
}) => {
  const pending = useMemo(() => {
    if (!deposit) return 0;
    if (typeof deposit.pendingAmount === "number") return deposit.pendingAmount;
    return Math.max(0, deposit.depositAmount - (deposit.paidAmount || 0));
  }, [deposit]);

  const [amount, setAmount] = useState<number | "">("");
  const [paymentMethod, setPaymentMethod] = useState<DepositPaymentMethod>("UPI");
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [processingMessage, setProcessingMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [generatedReceiptNumber, setGeneratedReceiptNumber] = useState<string | null>(null);
  const [recordDepositPayment] = useRecordDepositPaymentMutation();
  const idempotencyKeyRef = useRef<string>("");
  const isSubmittingRef = useRef<boolean>(false);

  // Form initialization
  useEffect(() => {
    if (deposit && isOpen) {
      setAmount(pending > 0 ? pending : "");
      setPaymentMethod("UPI");
      setReferenceNumber("");
      setPaymentDate(new Date().toISOString().split("T")[0]);
      setNotes("");
      setErrorMessage(null);
      setGeneratedReceiptNumber(null);
      setProcessingMessage(null);
      idempotencyKeyRef.current = generateIdempotencyKey();
      isSubmittingRef.current = false;
    } else if (!isOpen) {
      idempotencyKeyRef.current = "";
      isSubmittingRef.current = false;
    }
  }, [deposit, isOpen, pending]);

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

  const numAmount = typeof amount === "number" ? amount : 0;
  const isOverpaying = numAmount > pending;

  // Compute status transition preview
  const nextPaidTotal = (deposit.paidAmount || 0) + numAmount;
  const willBeFullyPaid = nextPaidTotal >= deposit.depositAmount;

  const residentName =
    deposit.resident?.fullName ||
    (deposit.resident?.profile?.firstName
      ? `${deposit.resident.profile.firstName} ${deposit.resident.profile.lastName || ""}`.trim()
      : formatPhoneDisplay(deposit.resident?.mobile) || "Resident");

  const roomBedInfo = `${
    typeof deposit.room === "object" && deposit.room?.roomNumber
      ? `Room ${deposit.room.roomNumber}`
      : ""
  }${
    typeof deposit.bed === "object" && deposit.bed?.bedNumber
      ? ` • ${deposit.bed.bedNumber}`
      : ""
  }`.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    setErrorMessage(null);

    if (numAmount <= 0) {
      setErrorMessage("Deposit payment amount must be greater than zero.");
      return;
    }

    if (isOverpaying) {
      setErrorMessage(
        `Overpayment prevented: Entered amount (₹${numAmount.toLocaleString()}) cannot exceed pending balance of ₹${pending.toLocaleString()}.`
      );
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
        (key) =>
          recordDepositPayment({
            depositId: deposit._id,
            payload: {
              amount: numAmount,
              paymentMethod,
              referenceNumber: referenceNumber.trim() || undefined,
              paymentDate,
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
        const receiptNo =
          res.data?.receiptNumber ||
          res.data?.deposit?.receiptNumber ||
          `DEP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}`;

        setGeneratedReceiptNumber(receiptNo);
        showToastSuccess("Deposit payment recorded successfully!");
        onSuccess(res.data?.deposit);
      } else {
        setErrorMessage(res.message || "Failed to record deposit payment.");
      }
    } catch (err: unknown) {
      const conflict = describePaymentConflictError(err);
      setErrorMessage(
        conflict
          ? conflict.message
          : extractApiErrorMessage(err, "Failed to record deposit payment"),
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
        className="relative w-full bg-white rounded-[20px] shadow-2xl shadow-slate-900/25 border border-slate-100 overflow-hidden flex flex-col"
        style={{
          width: "min(540px, calc(100vw - 32px))",
          maxHeight: "calc(100dvh - 32px)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - Clean, seamless matching the reference design */}
        <div className="flex items-center justify-between px-6 pt-6 pb-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-[#28513D] flex items-center justify-center shrink-0">
              <Building2 size={18} />
            </div>
            <h2 className="text-[17px] font-bold text-[#17251D] tracking-tight">
              Record Deposit Payment
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        {generatedReceiptNumber ? (
          /* Post-Payment Receipt State */
          <div className="p-6 space-y-5 text-center flex-1 overflow-y-auto custom-scrollbar">
            <div className="w-13 h-13 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto border border-emerald-200">
              <CheckCircle2 size={28} />
            </div>

            <div>
              <h3 className="text-base font-bold text-[#17251D]">
                Deposit Payment Recorded!
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Receipt Number:{" "}
                <span className="font-mono font-bold text-[#28513D]">
                  {generatedReceiptNumber}
                </span>
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-left space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Resident:</span>
                <span className="font-bold text-[#17251D]">{residentName}</span>
              </div>
              {roomBedInfo && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Location:</span>
                  <span className="font-semibold text-slate-700">{roomBedInfo}</span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Amount Collected:</span>
                <span className="font-bold text-emerald-700">
                  ₹{numAmount.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Remaining Balance:</span>
                <span className="font-bold text-slate-700">
                  ₹{Math.max(0, pending - numAmount).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-slate-200">
                <span className="text-slate-500">Updated Status:</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    willBeFullyPaid
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-blue-100 text-blue-800"
                  }`}
                >
                  {willBeFullyPaid ? "PAID" : "PARTIALLY_PAID"}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              {onViewReceipt && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewReceipt(generatedReceiptNumber);
                  }}
                  className="py-2.5 px-4 rounded-xl border border-[#28513D] text-[#28513D] hover:bg-[#28513D]/10 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <FileCheck2 size={14} />
                  <span>View Receipt</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white font-bold text-xs shadow-sm transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Form Layout matching Reference Structure */
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
            <div className="px-6 py-4 space-y-4 overflow-y-auto custom-scrollbar flex-1">
              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Field 1: Resident & Deposit Context (Mirrors "SELECT MEMO" from reference) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-slate-600 tracking-wider uppercase">
                    Resident & Deposit Record
                  </label>
                  <span className="text-[11px] font-bold text-amber-700">
                    Pending: ₹{pending.toLocaleString()}
                  </span>
                </div>
                <div className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2 truncate">
                    <User size={14} className="text-[#28513D] shrink-0" />
                    <span className="font-bold text-slate-900 truncate">{residentName}</span>
                    {roomBedInfo && (
                      <span className="text-slate-500 font-normal truncate">
                        • {roomBedInfo}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 shrink-0">
                    Total: ₹{deposit.depositAmount.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Fields 2 & 3: Two-Column Row - Amount to Collect & Payment Mode */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Settlement Amount */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-600 tracking-wider uppercase">
                      Settlement Amount (₹) <span className="text-rose-500">*</span>
                    </label>
                    {pending > 0 && (
                      <button
                        type="button"
                        onClick={() => setAmount(pending)}
                        className="text-[10px] font-bold text-[#28513D] hover:underline cursor-pointer"
                      >
                        Full Pending
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    min="1"
                    max={pending}
                    value={amount}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAmount(val === "" ? "" : Number(val));
                    }}
                    placeholder={`Max ₹${pending.toLocaleString()}`}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition outline-none ${
                      isOverpaying
                        ? "border-rose-300 bg-rose-50/50 text-rose-700 focus:ring-2 focus:ring-rose-200"
                        : "border-slate-200 bg-white text-slate-900 focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/10"
                    }`}
                    required
                  />
                  {numAmount > 0 && !isOverpaying && (
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Status transition:{" "}
                      <span
                        className={`font-bold ${
                          willBeFullyPaid ? "text-emerald-700" : "text-blue-700"
                        }`}
                      >
                        {willBeFullyPaid ? "PAID (Full)" : "PARTIALLY_PAID"}
                      </span>
                    </p>
                  )}
                </div>

                {/* Payment Mode */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-600 tracking-wider uppercase">
                    Payment Mode <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as DepositPaymentMethod)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/10 outline-none cursor-pointer"
                    required
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Payment Date & Reference / UTR Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-600 tracking-wider uppercase">
                    Payment Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    max={new Date().toISOString().split("T")[0]}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/10 outline-none"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-600 tracking-wider uppercase">
                    Reference Number / UTR (Optional)
                  </label>
                  <input
                    type="text"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder="e.g. UTR123456789"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/10 outline-none"
                  />
                </div>
              </div>

              {/* Remarks / Notes */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-600 tracking-wider uppercase">
                  Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Settlement notes..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/10 outline-none"
                />
              </div>
            </div>

            {/* Seamless Footer matching Reference Design (No dividing line, clean right alignment) */}
            <div className="px-6 pt-2 pb-6 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || isOverpaying || numAmount <= 0}
                className="px-6 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-sm flex items-center gap-2 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>{processingMessage || "Processing..."}</span>
                  </>
                ) : (
                  <span>
                    Record Payment{numAmount > 0 ? ` (₹${numAmount.toLocaleString()})` : ""}
                  </span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
};

export default DepositPaymentModal;
