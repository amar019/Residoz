import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  CreditCard,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Download,
  Eye,
  Layers,
  ArrowRight,
} from "lucide-react";
import type {
  ResidentGroupedDues,
  PaymentMethod,
  RecordResidentPaymentDTO,
  RecordResidentPaymentResponse,
} from "../../../types/rent.types";
import { recordResidentPaymentAPI, downloadReceiptPdfAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import {
  describePaymentConflictError,
  executeWithIdempotency,
  generateIdempotencyKey,
  getPaymentErrorCode,
} from "../../../utils/idempotency";
import { showErrorAlert, showToastSuccess } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";
import { WhatsAppIcon } from "../../../components/common/WhatsAppIcon";
import { formatDueDate } from "../../../utils/dateUtils";
import {
  buildWhatsAppChatUrl,
  openWhatsAppShareLink,
} from "../../../utils/whatsappShare";
import {
  RentBillStatusBadge,
  buildReceiptWhatsAppMessage,
  extractReceiptDownloadUrl,
  formatMonthPeriodLabel,
} from "./RentBillStatusBadge";

interface ResidentPayModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  residentDues: ResidentGroupedDues | null;
  propertyId?: string;
  onViewReceipt?: (identifier: string, receiptData?: any) => void;
}

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "UPI", label: "UPI" },
  { value: "CASH", label: "Cash" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CHEQUE", label: "Cheque" },
  { value: "CARD", label: "Card" },
  { value: "NET_BANKING", label: "Net Banking" },
];

export const ResidentPayModal: React.FC<ResidentPayModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  residentDues,
  propertyId,
  onViewReceipt,
}) => {
  const [amount, setAmount] = useState<number | "">("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("UPI");
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const [notes, setNotes] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [processingMessage, setProcessingMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const idempotencyKeyRef = useRef<string>("");
  const isSubmittingRef = useRef<boolean>(false);
  const [resultData, setResultData] = useState<RecordResidentPaymentResponse | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const totalOutstanding = residentDues?.totalOutstanding ?? 0;

  useEffect(() => {
    if (residentDues && isOpen) {
      setAmount(totalOutstanding > 0 ? totalOutstanding : "");
      setPaymentMethod("UPI");
      setReferenceNumber("");
      setPaymentDate(new Date().toISOString().split("T")[0]);
      setNotes("");
      setErrorMessage(null);
      setResultData(null);
      setProcessingMessage(null);
      idempotencyKeyRef.current = generateIdempotencyKey();
      isSubmittingRef.current = false;
    } else if (!isOpen) {
      idempotencyKeyRef.current = "";
      isSubmittingRef.current = false;
    }
  }, [residentDues, isOpen, totalOutstanding]);

  // Chronological unpaid bills (oldest first) for FIFO simulation
  const fifoPreview = useMemo(() => {
    const bills = residentDues?.bills || [];
    let remaining = typeof amount === "number" && amount > 0 ? amount : 0;

    return bills
      .map((b) => {
        const billOut =
          b.outstandingAmount ??
          b.balanceAmount ??
          Math.max(0, (b.totalAmount || 0) - (b.paidAmount || 0));
        if (billOut <= 0) return null;

        const applied = Math.min(billOut, remaining);
        remaining = Math.max(0, remaining - applied);
        const allocationStatus =
          applied >= billOut ? "FULL" : applied > 0 ? "PARTIAL" : "UNPAID";

        return {
          bill: b,
          outstanding: billOut,
          applied,
          allocationStatus,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [residentDues?.bills, amount]);

  if (!isOpen || !residentDues) return null;

  const userObj =
    residentDues.user ||
    (typeof residentDues.userId === "object" ? residentDues.userId : null);
  const resolvedUserId =
    userObj?._id ||
    (typeof residentDues.userId === "string" ? residentDues.userId : "") ||
    residentDues._id ||
    "";

  const residentName =
    (userObj?.profile
      ? `${userObj.profile.firstName || ""} ${userObj.profile.lastName || ""}`.trim()
      : "") ||
    userObj?.fullName ||
    userObj?.name ||
    residentDues.residentFullName ||
    residentDues.residentName ||
    userObj?.mobile ||
    residentDues.mobile ||
    "Resident";

  const numAmount = typeof amount === "number" ? amount : 0;
  const isOverpaying = numAmount > totalOutstanding;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    setErrorMessage(null);

    if (!resolvedUserId) {
      setErrorMessage("Could not identify resident user ID.");
      return;
    }

    if (totalOutstanding <= 0) {
      setErrorMessage("This resident has no outstanding dues to settle.");
      return;
    }

    if (numAmount <= 0) {
      setErrorMessage("Payment amount must be greater than zero.");
      return;
    }

    if (isOverpaying) {
      setErrorMessage(
        `Overpayment prevented: Entered amount (₹${numAmount.toLocaleString("en-IN")}) exceeds resident's total outstanding balance of ₹${totalOutstanding.toLocaleString("en-IN")}.`,
      );
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateIdempotencyKey();
    }

    const resolvedPropertyId =
      propertyId ||
      residentDues.property?._id ||
      (typeof residentDues.propertyId === "object"
        ? residentDues.propertyId?._id
        : residentDues.propertyId);

    const payload: RecordResidentPaymentDTO = {
      amount: numAmount,
      paymentMethod,
      propertyId: resolvedPropertyId || undefined,
      referenceNumber: referenceNumber.trim() || undefined,
      paymentDate: paymentDate || undefined,
      notes: notes.trim() || undefined,
    };

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setProcessingMessage(null);
    try {
      const res = await executeWithIdempotency(
        (key) => recordResidentPaymentAPI(resolvedUserId, payload, key),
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
      if (res.success && res.data) {
        setResultData(res.data);
        showToastSuccess(
          "Lump-Sum Payment Recorded",
          `₹${numAmount.toLocaleString("en-IN")} applied across ${res.data.settledCount} bill(s)`,
        );
        onSuccess();
      } else {
        setErrorMessage(res.message || "Failed to record resident payment.");
      }
    } catch (err: unknown) {
      const conflict = describePaymentConflictError(err);
      const code = getPaymentErrorCode(err);
      if (conflict) {
        setErrorMessage(conflict.message);
        showErrorAlert(conflict.title, conflict.message);
      } else if (code === "OVERPAYMENT_NOT_ALLOWED") {
        const msg = "Overpayment is not allowed: amount exceeds total outstanding dues.";
        setErrorMessage(msg);
        showErrorAlert("Overpayment Blocked", msg);
      } else if (code === "NO_OUTSTANDING_DUES") {
        const msg = "This resident has no outstanding dues remaining.";
        setErrorMessage(msg);
        showErrorAlert("No Outstanding Dues", msg);
      } else {
        const msg = extractApiErrorMessage(err, "Failed to record resident lump-sum payment");
        setErrorMessage(msg);
        showErrorAlert("Payment Failed", msg);
      }
    } finally {
      isSubmittingRef.current = false;
      setProcessingMessage(null);
      setIsSubmitting(false);
    }
  };

  const handleDownloadPdf = async (identifier: string) => {
    setDownloadingId(identifier);
    try {
      await downloadReceiptPdfAPI(identifier, `Receipt-${identifier}.pdf`);
      showToastSuccess("Receipt PDF Downloaded");
    } catch (err: unknown) {
      showErrorAlert(
        "PDF Download Failed",
        extractApiErrorMessage(err, "Could not generate PDF receipt"),
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const residentPhone = userObj?.mobile || residentDues.mobile || "";
  const propertyName = residentDues.property?.name || "PG Property";

  const handleShareSettlementWhatsApp = (
    receiptCode: string,
    appliedAmt: number,
    monthPeriod?: string,
    remainingBal?: number,
    receiptObj?: any,
  ) => {
    if (!residentPhone) {
      showErrorAlert(
        "Resident Phone Unavailable",
        "No registered mobile number was found for this resident.",
      );
      return;
    }

    const msg = buildReceiptWhatsAppMessage({
      residentName,
      propertyName,
      receiptCode,
      monthPeriod,
      amountPaid: appliedAmt,
      paymentMethod,
      referenceNumber: referenceNumber.trim() || undefined,
      paymentDate,
      remainingBalance: remainingBal,
      downloadUrl: extractReceiptDownloadUrl(receiptObj),
    });

    const url = buildWhatsAppChatUrl(residentPhone, msg);
    if (!url) {
      showErrorAlert("Invalid Phone Number", "Resident mobile number is invalid for WhatsApp.");
      return;
    }
    openWhatsAppShareLink(url);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={resultData ? "Payment Complete" : "Collect Total Dues"}
      subtitle={
        resultData
          ? `Applied across ${resultData.settledCount} bill(s) for ${residentName}`
          : `Oldest unpaid bills are settled first for ${residentName}`
      }
      icon={resultData ? CheckCircle2 : CreditCard}
      maxWidth="max-w-xl"
      preventClose={isSubmitting}
    >
      {resultData ? (
        <div className="p-6 space-y-4">
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 grid grid-cols-3 gap-3 text-center">
            <div>
              <span className="text-[10px] font-bold uppercase text-emerald-700 block">
                Total Paid
              </span>
              <span className="text-base font-black text-emerald-900">
                ₹{(resultData.totalPaid || 0).toLocaleString("en-IN")}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-emerald-700 block">
                Bills Settled
              </span>
              <span className="text-base font-black text-emerald-900">
                {resultData.settledCount}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 block">
                Remaining Due
              </span>
              <span className="text-base font-black text-slate-800">
                ₹{(resultData.remainingOutstanding || 0).toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Settled Invoices Breakdown (Oldest First)
            </span>
            {(resultData.settlements || []).map((s, idx) => {
              const appliedAmt = s.appliedAmount ?? s.amountPaid ?? s.amount ?? 0;
              const rcptId =
                s.receiptNumber ||
                s.receipt?.receiptNumber ||
                s.receiptId ||
                s.receipt?._id ||
                s.paymentId ||
                s.payment?._id ||
                s.billId;
              const remBal = s.remainingBalance ?? s.outstandingAmount;

              return (
                <div
                  key={s.billId || idx}
                  className="p-3 rounded-xl bg-[#F5F1E8]/70 border border-[#D9DED7] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-[#17251D]">
                        {s.monthPeriod
                          ? formatMonthPeriodLabel(s.monthPeriod)
                          : s.billNumber || `Bill #${idx + 1}`}
                      </span>
                      {s.status && <RentBillStatusBadge status={s.status} size="xs" />}
                    </div>
                    <span className="text-[11px] text-slate-500">
                      Applied: <strong className="text-[#28513D]">₹{appliedAmt.toLocaleString("en-IN")}</strong>
                      {s.receiptNumber ? ` • ${s.receiptNumber}` : ""}
                    </span>
                  </div>

                  {rcptId && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {residentPhone && (
                        <button
                          type="button"
                          onClick={() =>
                            handleShareSettlementWhatsApp(
                              rcptId,
                              appliedAmt,
                              s.monthPeriod,
                              remBal,
                              s.receipt,
                            )
                          }
                          className="p-1.5 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-white cursor-pointer"
                          title="Send receipt on WhatsApp"
                        >
                          <WhatsAppIcon size={13} />
                        </button>
                      )}
                      {onViewReceipt && (
                        <button
                          type="button"
                          onClick={() => onViewReceipt(rcptId, s.receipt)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-slate-50 text-[11px] font-bold text-[#28513D] flex items-center gap-1 cursor-pointer"
                        >
                          <Eye size={12} />
                          <span>Receipt</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownloadPdf(rcptId)}
                        disabled={downloadingId === rcptId}
                        className="p-1.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-slate-50 text-slate-600 hover:text-[#28513D] cursor-pointer disabled:opacity-50"
                        title="Download PDF"
                      >
                        {downloadingId === rcptId ? (
                          <Loader2 size={13} className="animate-spin text-[#28513D]" />
                        ) : (
                          <Download size={13} />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#D9DED7] flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Summary Header */}
          <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Resident
              </span>
              <span className="text-sm font-black text-[#17251D] block">{residentName}</span>
              <span className="text-[11px] text-slate-500">
                {residentDues.unpaidMonthsCount} unpaid bill(s)
                {residentDues.overdueCount > 0
                  ? ` • ${residentDues.overdueCount} overdue`
                  : ""}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Total Outstanding
              </span>
              <span className="text-xl font-black text-[#28513D]">
                ₹{totalOutstanding.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          {/* Amount & Quick Fill */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">
                Amount to Collect (₹) <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setAmount(totalOutstanding)}
                className="text-[11px] font-bold text-[#28513D] hover:underline cursor-pointer"
              >
                Fill Full Due (₹{totalOutstanding.toLocaleString("en-IN")})
              </button>
            </div>
            <input
              type="number"
              min={1}
              max={totalOutstanding}
              step="any"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value === "" ? "" : Number(e.target.value))}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-bold text-[#17251D] focus:outline-none focus:ring-2 transition ${
                isOverpaying
                  ? "border-rose-400 bg-rose-50/40 focus:ring-rose-200"
                  : "border-[#D9DED7] bg-white focus:ring-[#28513D]/15 focus:border-[#28513D]"
              }`}
            />
            {isOverpaying && (
              <p className="text-[11px] font-semibold text-rose-600">
                Cannot exceed total outstanding balance of ₹{totalOutstanding.toLocaleString("en-IN")}.
              </p>
            )}
          </div>

          {/* Live FIFO Allocation Preview */}
          {fifoPreview.length > 0 && (
            <div className="p-3 rounded-2xl bg-slate-50 border border-[#D9DED7] space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                <Layers size={13} className="text-[#28513D]" />
                <span>How this payment will apply (Oldest Due First)</span>
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar">
                {fifoPreview.map((item) => (
                  <div
                    key={item.bill._id}
                    className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-slate-800">
                        {formatMonthPeriodLabel(item.bill.monthPeriod)}
                      </span>
                      <span className="text-slate-400 truncate">
                        Due {formatDueDate(item.bill.dueDate)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-slate-500">
                        ₹{item.outstanding.toLocaleString("en-IN")}
                      </span>
                      <ArrowRight size={11} className="text-slate-400" />
                      <span
                        className={`font-bold px-1.5 py-0.5 rounded ${
                          item.allocationStatus === "FULL"
                            ? "bg-emerald-50 text-emerald-700"
                            : item.allocationStatus === "PARTIAL"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {item.applied > 0
                          ? `₹${item.applied.toLocaleString("en-IN")} (${
                              item.allocationStatus === "FULL" ? "Paid" : "Partial"
                            })`
                          : "Unchanged"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Method & Date (Quick-tap chips ordered by PG frequency) */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Payment Method
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {PAYMENT_METHODS.map((m) => {
                  const selected = paymentMethod === m.value;
                  return (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => setPaymentMethod(m.value)}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                        selected
                          ? "bg-[#28513D] text-white border-[#28513D] shadow-2xs"
                          : "bg-white text-slate-700 border-[#D9DED7] hover:bg-[#F5F1E8]"
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Payment Date</label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] text-xs font-semibold text-[#17251D] bg-white focus:outline-none focus:border-[#28513D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">
                Reference / UTR (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. UPI ref #"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] bg-white focus:outline-none focus:border-[#28513D]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Notes (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Settled 2 months via UPI"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] bg-white focus:outline-none focus:border-[#28513D]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#D9DED7] flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-[#D9DED7] text-xs font-semibold text-slate-700 hover:bg-[#F5F1E8] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || numAmount <= 0 || isOverpaying}
              className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-[#28513D]/20 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>{processingMessage || "Settling..."}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={14} />
                  <span>Collect ₹{numAmount.toLocaleString("en-IN")}</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default ResidentPayModal;
