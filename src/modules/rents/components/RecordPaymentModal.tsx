import React, { useState, useMemo, useEffect } from "react";
import {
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
import { Modal } from "../../../components/common/Modal";

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (billId: string) => void;
  bill: RentBill | null;
  onViewReceipt?: (receiptIdentifier: string, receiptData?: any) => void;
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

  const [amount, setAmount] = useState<number | "">("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("UPI");
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successReceiptId, setSuccessReceiptId] = useState<string | null>(null);
  const [successReceiptObject, setSuccessReceiptObject] = useState<any | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);

  // Initialize form when bill changes
  useEffect(() => {
    if (bill && isOpen) {
      setAmount(outstanding > 0 ? outstanding : "");
      setPaymentMethod("UPI");
      setReferenceNumber("");
      setPaymentDate(new Date().toISOString().split("T")[0]);
      setNotes("");
      setErrorMessage(null);
      setSuccessReceiptId(null);
      setSuccessReceiptObject(null);
    }
  }, [bill, isOpen, outstanding]);

  if (!isOpen || !bill) return null;

  const numAmount = typeof amount === "number" ? amount : 0;
  const isOverpaying = numAmount > outstanding;

  const residentName =
    typeof bill.userId === "object" && bill.userId?.profile
      ? `${bill.userId.profile.firstName || ""} ${bill.userId.profile.lastName || ""}`.trim()
      : "Resident";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (numAmount <= 0) {
      setErrorMessage("Payment amount must be greater than zero.");
      return;
    }

    if (isOverpaying) {
      setErrorMessage(
        `Overpayment prevented: Entered amount (₹${numAmount.toLocaleString()}) exceeds outstanding balance of ₹${outstanding.toLocaleString()}.`
      );
      return;
    }

    const payload: RecordPaymentDTO = {
      amount: numAmount,
      paymentMethod,
      referenceNumber: referenceNumber.trim() || undefined,
      paymentDate,
      notes: notes.trim() || undefined,
    };

    setIsSubmitting(true);
    try {
      const res = await recordBillPaymentAPI(bill._id, payload);
      if (res.success) {
        const receiptId =
          res.data?.receiptId ||
          res.data?.receipt?.receiptNumber ||
          res.data?.receipt?._id ||
          (typeof res.data?.payment?.receiptId === "object"
            ? (res.data?.payment?.receiptId as any)?.receiptNumber ||
            (res.data?.payment?.receiptId as any)?._id
            : res.data?.payment?.receiptId) ||
          res.data?.payment?._id ||
          bill._id;

        setSuccessReceiptId(receiptId);
        setSuccessReceiptObject(res.data?.receipt || null);
        showToastSuccess("Payment Recorded", `₹${numAmount.toLocaleString()} via ${paymentMethod}`);
        onSuccess(bill._id);
      } else {
        setErrorMessage(res.message || "Failed to record payment.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to record rent payment");
      setErrorMessage(msg);
      showErrorAlert("Payment Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!successReceiptId) return;
    setIsDownloadingPdf(true);
    try {
      await downloadReceiptPdfAPI(
        successReceiptId,
        `Receipt-${successReceiptId}.pdf`
      );
      showToastSuccess("Receipt PDF Downloaded", "Styled A4 Document");
    } catch (err: unknown) {
      if (onViewReceipt && successReceiptId) {
        onClose();
        onViewReceipt(successReceiptId, successReceiptObject);
        showToastSuccess("Receipt Opened", "You can print or save as PDF from the receipt preview.");
      } else {
        showErrorAlert(
          "PDF Download Failed",
          extractApiErrorMessage(err, "Failed to download receipt PDF")
        );
      }
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={successReceiptId ? "Payment Settled & Receipt Ready" : "Record Rent Payment"}
      subtitle={`${bill.monthPeriod} • ${residentName}`}
      icon={successReceiptId ? FileCheck2 : CreditCard}
      maxWidth="max-w-lg"
      preventClose={isSubmitting}
    >
      {successReceiptId ? (
        /* Post-Payment Success Screen with Prominent Download Options */
        <div className="p-6 sm:p-8 space-y-6 text-center animate-in fade-in zoom-in-95 duration-200">
          <div className="w-16 h-16 rounded-3xl bg-[#F5F1E8] text-[#28513D] flex items-center justify-center mx-auto border border-[#D9DED7] shadow-md shadow-[#28513D]/10">
            <CheckCircle2 size={36} />
          </div>

          <div>
            <h3 className="text-lg font-black text-[#17251D] tracking-tight">
              Payment Recorded Successfully!
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Official payment receipt has been generated. You can download the PDF directly below.
            </p>
          </div>

          {/* Receipt Summary Card */}
          <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-left space-y-2 text-xs">
            <div className="flex justify-between items-center pb-2 border-b border-[#D9DED7]">
              <span className="text-slate-600 font-medium">Receipt Identifier:</span>
              <span className="font-mono font-bold text-[#28513D] bg-white px-2 py-0.5 rounded border border-[#D9DED7]">
                #{successReceiptId}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-medium">Amount Paid:</span>
              <span className="font-extrabold text-[#17251D] text-sm">
                ₹{numAmount.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-medium">Method / Mode:</span>
              <span className="font-semibold text-slate-800">{paymentMethod}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-medium">Payment Date:</span>
              <span className="font-semibold text-slate-800">{paymentDate}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-[#D9DED7]">
              <span className="text-slate-600 font-medium">Remaining Outstanding:</span>
              <span className="font-bold text-amber-700">
                ₹{Math.max(0, outstanding - numAmount).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="w-full py-3 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-[#28513D]/20 transition cursor-pointer disabled:opacity-50"
            >
              {isDownloadingPdf ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Generating A4 PDF Receipt...
                </>
              ) : (
                <>
                  <Download size={16} />
                  Download Official PDF Receipt
                </>
              )}
            </button>

            <div className="flex items-center gap-3">
              {onViewReceipt && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewReceipt(successReceiptId, successReceiptObject);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-[#28513D] text-[#28513D] hover:bg-[#28513D]/10 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Eye size={15} />
                  <span>View On Screen</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Form View */
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMessage && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle size={16} className="text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Balance Overview Card */}
          <div className="p-4 bg-[#F5F1E8] border border-[#D9DED7] rounded-2xl space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-medium">Total Bill Amount:</span>
              <span className="font-bold text-[#17251D]">
                ₹{bill.totalAmount.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-medium">Already Paid:</span>
              <span className="font-semibold text-emerald-700">
                ₹{(bill.paidAmount || 0).toLocaleString()}
              </span>
            </div>
            <div className="pt-2 border-t border-[#D9DED7] flex justify-between items-center">
              <span className="font-bold text-slate-800">Outstanding Balance:</span>
              <span className="font-extrabold text-amber-700 text-sm">
                ₹{outstanding.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Amount to Pay */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Amount to Collect (INR) <span className="text-rose-500">*</span>
              </label>
              {outstanding > 0 && (
                <button
                  type="button"
                  onClick={() => setAmount(outstanding)}
                  className="text-xs font-bold text-[#28513D] hover:underline cursor-pointer"
                >
                  Pay Full Balance (₹{outstanding.toLocaleString()})
                </button>
              )}
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-sm">
                ₹
              </span>
              <input
                type="number"
                min="1"
                max={outstanding}
                value={amount}
                onChange={(e) => {
                  const val = e.target.value;
                  setAmount(val === "" ? "" : Number(val));
                }}
                placeholder={`e.g. ${outstanding}`}
                required
                className={`w-full pl-8 pr-3.5 py-2.5 rounded-xl border text-sm font-semibold transition outline-none ${isOverpaying
                    ? "border-rose-400 bg-rose-50/50 text-rose-700 focus:ring-2 focus:ring-rose-200"
                    : "border-[#D9DED7] focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 text-slate-900 bg-white"
                  }`}
              />
            </div>
            {isOverpaying && (
              <p className="text-xs text-rose-600 font-medium mt-1">
                Exceeds outstanding balance of ₹{outstanding.toLocaleString()}
              </p>
            )}
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Payment Method <span className="text-rose-500">*</span>
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-semibold text-slate-800 bg-white"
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-medium text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Payment Date <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-medium text-slate-800"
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
              className="w-full px-3.5 py-2 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-medium"
            />
          </div>

          {/* Audit & Receipt Notice */}
          <div className="p-3 bg-[#F5F1E8] border border-[#D9DED7] rounded-2xl text-[11px] text-slate-800 space-y-1">
            <p className="font-bold flex items-center gap-1.5 text-[#28513D]">
              <CheckCircle2 size={13} className="text-[#28513D] shrink-0" />
              Automated Financial Audit & Receipt Generation
            </p>
            <p className="text-slate-600 leading-relaxed">
              Recording this payment will atomically update the rent record status to{" "}
              <strong>{numAmount >= outstanding ? "PAID" : "PARTIALLY_PAID"}</strong> and immediately produce a downloadable PDF Payment Receipt.
            </p>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D9DED7]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-[#D9DED7] text-slate-700 hover:bg-[#F5F1E8] text-xs font-semibold transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isOverpaying || numAmount <= 0}
              className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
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
    </Modal>
  );
};
