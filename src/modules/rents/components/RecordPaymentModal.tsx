import React, { useState, useMemo, useEffect } from "react";
import {
  X,
  CreditCard,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
} from "lucide-react";
import type {
  RentBill,
  PaymentMethod,
  RecordPaymentDTO,
} from "../../../types/rent.types";
import { recordBillPaymentAPI, downloadReceiptPdfAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showErrorAlert, showToastSuccess } from "../../../lib/sweetalert";

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (billId: string) => void;
  bill: RentBill | null;
  onViewReceipt?: (receiptIdentifier: string) => void;
}

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "UPI", label: "UPI (GPay / PhonePe / Paytm)" },
  { value: "CASH", label: "Cash" },
  { value: "BANK_TRANSFER", label: "Bank Transfer (NEFT / IMPS / RTGS)" },
  { value: "CARD", label: "Debit / Credit Card" },
  { value: "CHEQUE", label: "Cheque" },
  { value: "NET_BANKING", label: "Net Banking" },
];

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  bill,
  onViewReceipt,
}) => {
  const outstanding = useMemo(() => {
    if (!bill) return 0;
    if (typeof bill.outstandingAmount === "number") return bill.outstandingAmount;
    if (typeof bill.balanceAmount === "number") return bill.balanceAmount;
    return Math.max(0, bill.totalAmount - (bill.paidAmount || 0));
  }, [bill]);

  // Form states
  const [amount, setAmount] = useState<number | "">("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("UPI");
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Post-payment success receipt view state
  const [successReceiptId, setSuccessReceiptId] = useState<string | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);

  useEffect(() => {
    if (bill && isOpen) {
      setAmount(outstanding > 0 ? outstanding : "");
      setReferenceNumber("");
      setNotes("");
      setErrorMessage(null);
      setSuccessReceiptId(null);
      setIsDownloadingPdf(false);
    }
  }, [bill, isOpen, outstanding]);

  const numAmount = typeof amount === "number" ? amount : 0;
  const isOverpaying = numAmount > outstanding;

  const residentName =
    typeof bill?.userId === "object" && bill.userId?.profile
      ? `${bill.userId.profile.firstName || ""} ${bill.userId.profile.lastName || ""}`.trim()
      : "Resident";

  if (!isOpen || !bill) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (numAmount <= 0) {
      setErrorMessage("Payment amount must be greater than zero.");
      return;
    }

    if (numAmount > outstanding) {
      setErrorMessage(
        `Overpayment prevented: Entered amount (₹${numAmount.toLocaleString()}) cannot exceed remaining outstanding balance of ₹${outstanding.toLocaleString()}.`
      );
      return;
    }

    const payload: RecordPaymentDTO = {
      amount: numAmount,
      paymentMethod,
      referenceNumber: referenceNumber.trim() || undefined,
      paymentDate: paymentDate || undefined,
      notes: notes.trim() || undefined,
    };

    setIsSubmitting(true);
    try {
      const res = await recordBillPaymentAPI(bill._id, payload);
      if (res.success) {
        showToastSuccess(
          "Payment Recorded Successfully",
          `₹${numAmount.toLocaleString()} via ${paymentMethod}`
        );

        const receiptId =
          res.data?.receipt?.receiptNumber ||
          res.data?.receipt?._id ||
          res.data?.payment?.receiptNumber ||
          res.data?.payment?._id ||
          bill.billNumber ||
          bill._id;

        onSuccess(bill._id);
        setSuccessReceiptId(receiptId);
      } else {
        setErrorMessage(res.message || "Failed to record payment.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to record payment");
      setErrorMessage(msg);
      showErrorAlert("Payment Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadReceiptPdf = async () => {
    if (!successReceiptId) return;
    setIsDownloadingPdf(true);
    try {
      await downloadReceiptPdfAPI(
        successReceiptId,
        `Receipt-${successReceiptId}.pdf`
      );
      showToastSuccess("Receipt PDF Downloaded", "Styled A4 Document");
    } catch (err: unknown) {
      showErrorAlert(
        "PDF Download Failed",
        extractApiErrorMessage(err, "Failed to download receipt PDF")
      );
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-lg w-full overflow-hidden">
        {/* Header (White & Orange Residoz Design) */}
        <div className="px-6 py-5 bg-gradient-to-r from-orange-600 to-amber-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center text-white">
              {successReceiptId ? <FileCheck2 size={22} /> : <CreditCard size={22} />}
            </div>
            <div>
              <h2 className="text-base font-bold">
                {successReceiptId ? "Payment Settled & Receipt Ready" : "Record Rent Payment"}
              </h2>
              <p className="text-xs text-orange-100">
                {bill.monthPeriod} • {residentName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl hover:bg-white/20 text-white/90 hover:text-white transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Dynamic Content: Success View vs Form View */}
        {successReceiptId ? (
          /* Post-Payment Success Screen with Prominent Download Options */
          <div className="p-6 sm:p-8 space-y-6 text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-3xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto border border-orange-200 shadow-md shadow-orange-500/10">
              <CheckCircle2 size={36} />
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-900 tracking-tight">
                Payment Recorded Successfully!
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Official payment receipt has been generated. You can download the PDF directly below.
              </p>
            </div>

            {/* Receipt Summary Card */}
            <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200/90 text-left space-y-2 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-orange-200/70">
                <span className="text-slate-600 font-medium">Receipt Identifier:</span>
                <span className="font-mono font-bold text-orange-700 bg-white px-2 py-0.5 rounded border border-orange-200">
                  #{successReceiptId}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 font-medium">Amount Paid:</span>
                <span className="font-extrabold text-slate-900 text-sm">
                  ₹{numAmount.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 font-medium">Payment Mode:</span>
                <span className="font-semibold text-slate-800">{paymentMethod}</span>
              </div>
              {referenceNumber && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Reference / UTR:</span>
                  <span className="font-mono text-slate-800">{referenceNumber}</span>
                </div>
              )}
              <div className="flex justify-between items-center pt-1 border-t border-orange-200/50">
                <span className="text-slate-600 font-medium">Remaining Balance:</span>
                <span className="font-bold text-orange-600">
                  ₹{Math.max(0, outstanding - numAmount).toLocaleString()}
                </span>
              </div>
            </div>

            {/* Action Buttons: Direct Download PDF */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={handleDownloadReceiptPdf}
                disabled={isDownloadingPdf}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-black shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                {isDownloadingPdf ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Downloading A4 PDF Receipt...</span>
                  </>
                ) : (
                  <>
                    <Download size={16} />
                    <span>Download Receipt (PDF)</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2.5">
                {onViewReceipt && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewReceipt(successReceiptId);
                    }}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <Eye size={14} className="text-slate-500" />
                    <span>View Digital Receipt</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Payment Entry Form */
          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            {/* Bill Summary Banner */}
            <div className="p-4 bg-slate-50 border border-slate-200/90 rounded-2xl flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-slate-900 text-sm">{residentName}</p>
                <p className="text-slate-500 mt-0.5">
                  Bill #{bill.billNumber || bill._id.slice(-6)} • Total: ₹{bill.totalAmount.toLocaleString()}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Outstanding Due
                </span>
                <span className="text-base font-black text-orange-600">
                  ₹{outstanding.toLocaleString()}
                </span>
              </div>
            </div>

            {errorMessage && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Amount Input & Quick Pay Full button */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Payment Amount (₹) *
                </label>
                {outstanding > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmount(outstanding)}
                    className="text-xs text-orange-600 hover:text-orange-700 font-bold hover:underline cursor-pointer"
                  >
                    Pay Full Balance (₹{outstanding.toLocaleString()})
                  </button>
                )}
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-slate-400 font-bold text-sm">₹</span>
                <input
                  type="number"
                  min="1"
                  max={outstanding}
                  step="any"
                  value={amount}
                  onChange={(e) =>
                    setAmount(e.target.value === "" ? "" : Number(e.target.value))
                  }
                  required
                  className={`w-full pl-8 pr-4 py-2.5 rounded-xl border text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 ${
                    isOverpaying
                      ? "border-rose-400 focus:ring-rose-500/20 bg-rose-50/30"
                      : "border-slate-200 focus:ring-orange-500/20 focus:border-orange-500"
                  }`}
                />
              </div>
              {isOverpaying && (
                <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle size={12} />
                  Exceeds outstanding balance of ₹{outstanding.toLocaleString()}
                </p>
              )}
            </div>

            {/* Payment Method Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Payment Method *
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-xs font-semibold text-slate-800 bg-white"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.value} value={pm.value}>
                    {pm.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Reference Number & Payment Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Reference / Txn ID
                </label>
                <input
                  type="text"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="e.g. UPI Ref / UTR / Cheque #"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-xs font-medium text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Payment Date
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-xs font-medium text-slate-800"
                  />
                </div>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Payment Remarks / Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional payment notes or payee details"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-xs font-medium"
              />
            </div>

            {/* Audit & Receipt Notice (White & Orange) */}
            <div className="p-3 bg-orange-50/70 border border-orange-200/80 rounded-2xl text-[11px] text-orange-950 space-y-1">
              <p className="font-bold flex items-center gap-1.5 text-orange-900">
                <CheckCircle2 size={13} className="text-orange-600 shrink-0" />
                Automated Financial Audit & Receipt Generation
              </p>
              <p className="text-orange-900/90 leading-relaxed">
                Recording this payment will atomically update the rent record status to{" "}
                <strong>{numAmount >= outstanding ? "PAID" : "PARTIALLY_PAID"}</strong> and immediately produce a downloadable PDF Payment Receipt.
              </p>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || isOverpaying || numAmount <= 0}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-bold shadow-md shadow-orange-500/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Recording Payment...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={15} />
                    Confirm & Generate Receipt
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
