import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  X,
  AlertCircle,
  Loader2,
  Check,
  CheckCircle2,
  FileCheck2,
  Smartphone,
  Banknote,
  Landmark,
  CreditCard,
  Wallet,
  Plus,
  ShieldCheck,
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
import { Modal } from "../../../components/common/Modal";

interface DepositPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  deposit: DepositRecord | null;
  onSuccess: (updatedDeposit?: DepositRecord) => void;
  onViewReceipt?: (receiptNumber: string) => void;
}

const PAYMENT_METHODS: {
  value: DepositPaymentMethod;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  { value: "UPI", label: "UPI (Google Pay / PhonePe / Paytm)", shortLabel: "UPI", icon: Smartphone },
  { value: "CASH", label: "Cash", shortLabel: "Cash", icon: Banknote },
  { value: "BANK_TRANSFER", label: "Bank Transfer (NEFT / IMPS / RTGS)", shortLabel: "Bank Transfer", icon: Landmark },
  { value: "CARD", label: "Debit / Credit Card", shortLabel: "Card", icon: CreditCard },
  { value: "CHEQUE", label: "Cheque", shortLabel: "Cheque", icon: FileCheck2 },
  { value: "NET_BANKING", label: "Net Banking", shortLabel: "Net Banking", icon: Wallet },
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
  const [showNoteInput, setShowNoteInput] = useState<boolean>(false);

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
      setShowNoteInput(false);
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

  if (!isOpen || !deposit) return null;

  const numAmount = typeof amount === "number" ? amount : 0;
  const isOverpaying = numAmount > pending;

  // Compute status transition preview
  const nextPaidTotal = (deposit.paidAmount || 0) + numAmount;
  const willBeFullyPaid = nextPaidTotal >= deposit.depositAmount;
  const remainingAfter = Math.max(0, pending - numAmount);
  const halfAmount = pending >= 200 ? Math.round(pending / 2) : 0;
  const todayDateStr = new Date().toISOString().split("T")[0];

  const residentName =
    deposit.resident?.fullName ||
    (deposit.resident?.profile?.firstName
      ? `${deposit.resident.profile.firstName} ${deposit.resident.profile.lastName || ""}`.trim()
      : formatPhoneDisplay(deposit.resident?.mobile) || "Resident");
  const residentInitial = residentName.trim()[0]?.toUpperCase() || "R";

  const roomBedInfo = `${
    typeof deposit.room === "object" && deposit.room?.roomNumber
      ? `Rm ${deposit.room.roomNumber}`
      : ""
  }${
    typeof deposit.bed === "object" && deposit.bed?.bedNumber
      ? ` (${deposit.bed.bedNumber})`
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
        `Overpayment prevented: Entered amount (₹${numAmount.toLocaleString("en-IN")}) cannot exceed pending balance of ₹${pending.toLocaleString("en-IN")}.`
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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      hideHeader
      maxWidth="max-w-[460px]"
      maxHeight="calc(100vh - 24px)"
      preventClose={isSubmitting}
      className="!rounded-[22px] !border-0 shadow-2xl"
    >
      {generatedReceiptNumber ? (
        /* Post-Payment Receipt Screen (Paytm / GPay / PhonePe Style) */
        <div className="animate-in fade-in zoom-in-95 duration-200 bg-white">
          <div className="relative bg-gradient-to-br from-[#1B3D2C] via-[#28513D] to-[#19382A] text-white px-5 pt-5 pb-5 text-center overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 w-32 h-32 rounded-full bg-white/5"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 -left-10 w-24 h-24 rounded-full bg-emerald-300/10"
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white/90 flex items-center justify-center transition cursor-pointer"
            >
              <X size={15} />
            </button>

            <div className="relative z-10 space-y-2">
              <div className="w-12 h-12 rounded-full bg-white text-[#28513D] flex items-center justify-center mx-auto shadow-md shadow-black/20 ring-4 ring-white/15">
                <Check size={26} strokeWidth={3} />
              </div>

              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-widest text-emerald-100/85">
                  Deposit Recorded
                </p>
                <p className="text-3xl font-black tracking-tight tabular-nums mt-0.5">
                  ₹{numAmount.toLocaleString("en-IN")}
                </p>
                <p className="text-xs text-emerald-50/85 mt-0.5">
                  Received from <span className="font-semibold text-white">{residentName}</span>
                </p>
              </div>

              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/12 border border-white/20 text-[10.5px] font-mono font-semibold text-white">
                <FileCheck2 size={11} className="text-emerald-200" />
                <span>#{generatedReceiptNumber}</span>
              </div>
            </div>
          </div>

          <div className="px-5 pt-3.5 pb-4 space-y-3">
            <div className="rounded-xl bg-[#FAF8F4] border border-[#E6E1D5] divide-y divide-[#EAE5D9] text-xs">
              {roomBedInfo && (
                <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                  <span className="text-slate-500">Location</span>
                  <span className="font-semibold text-[#17251D]">{roomBedInfo}</span>
                </div>
              )}

              <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                <span className="text-slate-500">Payment Mode</span>
                <span className="font-semibold text-[#17251D]">{paymentMethod}</span>
              </div>

              {referenceNumber.trim() && (
                <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                  <span className="text-slate-500">Ref / UTR</span>
                  <span className="font-mono font-semibold text-[#17251D] truncate max-w-[200px]">
                    {referenceNumber.trim()}
                  </span>
                </div>
              )}

              <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                <span className="text-slate-500">Payment Date</span>
                <span className="font-semibold text-[#17251D] tabular-nums">{paymentDate}</span>
              </div>

              <div className="px-3.5 py-2 flex items-center justify-between gap-3 bg-white/70 rounded-b-xl">
                <span className="text-slate-600 font-medium">Deposit Pending</span>
                <span
                  className={`font-bold tabular-nums ${
                    willBeFullyPaid ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  {willBeFullyPaid
                    ? "₹0 • Paid in full"
                    : `₹${remainingAfter.toLocaleString("en-IN")}`}
                </span>
              </div>
            </div>

            <div className={`grid gap-2 ${onViewReceipt ? "grid-cols-2" : "grid-cols-1"}`}>
              {onViewReceipt && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewReceipt(generatedReceiptNumber);
                  }}
                  className="h-10 px-3 rounded-xl bg-white hover:bg-[#FAF8F4] text-[#28513D] border border-[#28513D]/40 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <FileCheck2 size={14} />
                  <span>View Receipt</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white font-bold text-xs shadow-sm transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Collect Security Deposit Form (Paytm / GPay / PhonePe Style — Single-Screen Fit) */
        <form onSubmit={handleSubmit} className="bg-white">
          {/* Compact Deep Green Payee Header */}
          <div className="relative bg-gradient-to-br from-[#1B3D2C] via-[#28513D] to-[#19382A] text-white px-5 pt-3.5 pb-3 overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-white/5"
            />

            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-white/15 border border-white/25 text-white flex items-center justify-center font-black text-sm shrink-0">
                  {residentInitial}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium text-emerald-100/80 uppercase tracking-wider leading-none">
                    Collecting deposit from
                  </p>
                  <h2 className="text-[15px] font-bold tracking-tight truncate leading-tight mt-0.5">
                    {residentName}
                  </h2>
                  <p className="text-[10.5px] text-emerald-50/80 truncate leading-tight mt-0.5">
                    Security Deposit{roomBedInfo ? ` • ${roomBedInfo}` : ""}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                aria-label="Close dialog"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white/90 flex items-center justify-center transition cursor-pointer shrink-0 disabled:opacity-40"
              >
                <X size={15} />
              </button>
            </div>

            {/* Compact Deposit Summary Strip */}
            <div className="relative z-10 mt-2.5 pt-2 border-t border-white/15 flex items-center justify-between gap-2 text-[11px]">
              <span className="text-emerald-100/80 tabular-nums">
                Total <b className="text-white font-semibold">₹{deposit.depositAmount.toLocaleString("en-IN")}</b>
              </span>
              <span className="text-emerald-100/80 tabular-nums">
                Paid <b className="text-emerald-200 font-semibold">₹{(deposit.paidAmount || 0).toLocaleString("en-IN")}</b>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/20 font-bold text-white tabular-nums">
                Pending ₹{pending.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          <div className="px-5 pt-3.5 pb-4 space-y-3.5">
            {errorMessage && (
              <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-medium flex items-center gap-2">
                <AlertCircle size={14} className="text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Centered Hero Amount Stage */}
            <div className="text-center space-y-1.5">
              <label
                htmlFor="collect-deposit-amount"
                className="block text-[10.5px] font-semibold uppercase tracking-wider text-slate-400"
              >
                Enter Deposit Received
              </label>

              <div className="flex items-center justify-center">
                <div
                  className={`inline-flex items-baseline justify-center gap-1 border-b-2 pb-0.5 px-3 transition-colors ${
                    isOverpaying
                      ? "border-rose-400"
                      : "border-[#D9DED7] focus-within:border-[#28513D]"
                  }`}
                >
                  <span
                    className={`text-xl font-bold select-none ${
                      isOverpaying ? "text-rose-500" : "text-[#28513D]"
                    }`}
                  >
                    ₹
                  </span>
                  <input
                    id="collect-deposit-amount"
                    type="number"
                    min="1"
                    max={pending}
                    value={amount}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAmount(val === "" ? "" : Number(val));
                    }}
                    placeholder={String(pending || 0)}
                    required
                    autoFocus
                    className={`w-36 text-center text-3xl font-black tracking-tight tabular-nums bg-transparent outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                      isOverpaying ? "text-rose-600" : "text-[#17251D]"
                    }`}
                  />
                </div>
              </div>

              {/* Quick Chips + Live Outcome Inline Row */}
              <div className="flex items-center justify-center gap-1.5 flex-wrap pt-0.5">
                {pending > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setAmount(pending)}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition cursor-pointer tabular-nums ${
                        numAmount === pending
                          ? "bg-[#28513D] text-white border-[#28513D]"
                          : "bg-[#EAF4EF] hover:bg-[#dcebe3] text-[#28513D] border-[#C5DCCE]"
                      }`}
                    >
                      Full ₹{pending.toLocaleString("en-IN")}
                    </button>

                    {halfAmount > 0 && halfAmount < pending && (
                      <button
                        type="button"
                        onClick={() => setAmount(halfAmount)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition cursor-pointer tabular-nums ${
                          numAmount === halfAmount
                            ? "bg-[#28513D] text-white border-[#28513D]"
                            : "bg-white hover:bg-[#FAF8F4] text-slate-600 border-[#D9DED7]"
                        }`}
                      >
                        Half ₹{halfAmount.toLocaleString("en-IN")}
                      </button>
                    )}
                  </>
                )}

                {isOverpaying ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-[10.5px] font-semibold text-rose-700">
                    <AlertCircle size={11} />
                    <span>Exceeds ₹{pending.toLocaleString("en-IN")}</span>
                  </span>
                ) : numAmount > 0 ? (
                  willBeFullyPaid ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10.5px] font-semibold text-emerald-700">
                      <CheckCircle2 size={11} />
                      <span>Clears full deposit</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[10.5px] font-semibold text-blue-700 tabular-nums">
                      ₹{remainingAfter.toLocaleString("en-IN")} left pending
                    </span>
                  )
                ) : null}
              </div>
            </div>

            {/* Compact Tactile Payment Mode Grid (3x2) */}
            <div className="space-y-1.5">
              <label className="block text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                Paid Via
              </label>

              <div className="grid grid-cols-3 gap-1.5">
                {PAYMENT_METHODS.map((pm) => {
                  const Icon = pm.icon;
                  const isSelected = paymentMethod === pm.value;
                  return (
                    <button
                      key={pm.value}
                      type="button"
                      onClick={() => setPaymentMethod(pm.value)}
                      title={pm.label}
                      className={`h-10 px-2 rounded-xl border flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        isSelected
                          ? "bg-[#EAF4EF] border-[#28513D] ring-1 ring-[#28513D] text-[#17251D]"
                          : "bg-white border-[#E4E7E4] text-slate-600 hover:bg-[#FAFBF9] hover:border-[#28513D]/50"
                      }`}
                    >
                      <Icon
                        size={14}
                        className={isSelected ? "text-[#28513D] shrink-0" : "text-slate-400 shrink-0"}
                      />
                      <span className="text-[11px] font-bold leading-none truncate">
                        {pm.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Date & Reference Row */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="block text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                  Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  max={todayDateStr}
                  required
                  className="w-full h-9 px-2.5 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-medium text-[#17251D] bg-[#FAF8F4]/50 focus:bg-white transition"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                  Ref / UTR ID
                </label>
                <input
                  type="text"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder={
                    paymentMethod === "UPI"
                      ? "UPI Ref / UTR"
                      : paymentMethod === "CHEQUE"
                        ? "Cheque #"
                        : "Optional ref"
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-mono text-[#17251D] bg-[#FAF8F4]/50 focus:bg-white transition placeholder:font-sans placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Optional Note (expands cleanly only when needed) */}
            {(showNoteInput || notes) && (
              <div className="relative">
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Settlement notes (optional)"
                  autoFocus
                  className="w-full h-9 pl-3 pr-12 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs text-[#17251D] bg-[#FAF8F4]/50 focus:bg-white transition"
                />
                {!notes && (
                  <button
                    type="button"
                    onClick={() => setShowNoteInput(false)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10.5px] font-medium text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    Hide
                  </button>
                )}
              </div>
            )}

            {/* Primary Payment CTA + Inline Note Trigger */}
            <div className="space-y-1.5 pt-0.5">
              <button
                type="submit"
                disabled={isSubmitting || isOverpaying || numAmount <= 0}
                className="w-full h-11 rounded-xl bg-[#28513D] hover:bg-[#19382A] active:scale-[0.99] text-white text-sm font-bold shadow-md shadow-[#28513D]/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>{processingMessage || "Recording payment..."}</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={16} />
                    <span>
                      Record {numAmount > 0 ? `₹${numAmount.toLocaleString("en-IN")}` : "Deposit"} Received
                    </span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-[10.5px] px-0.5">
                {!(showNoteInput || notes) ? (
                  <button
                    type="button"
                    onClick={() => setShowNoteInput(true)}
                    className="inline-flex items-center gap-1 font-semibold text-[#28513D] hover:text-[#19382A] cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>Add note</span>
                  </button>
                ) : (
                  <span />
                )}
                <span className="text-slate-400">Saves to deposit ledger &amp; creates receipt</span>
              </div>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default DepositPaymentModal;
