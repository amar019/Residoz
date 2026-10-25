import React, { useEffect, useState } from "react";
import {
  X,
  FileCheck2,
  Download,
  Printer,
  Building2,
  User,
  CreditCard,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import type { PaymentReceipt } from "../../../types/rent.types";
import { getReceiptByIdentifierAPI, downloadReceiptPdfAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  identifier: string | null;
  onOpenCancelModal?: (paymentId: string, amount: number, ref?: string) => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  isOpen,
  onClose,
  identifier,
  onOpenCancelModal,
}) => {
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !identifier) return;

    const fetchReceipt = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const res = await getReceiptByIdentifierAPI(identifier);
        if (res.success && res.data) {
          setReceipt(res.data);
        } else {
          setErrorMessage(res.message || "Failed to load receipt record.");
        }
      } catch (err: unknown) {
        setErrorMessage(
          extractApiErrorMessage(err, "Failed to load payment receipt record")
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchReceipt();
  }, [isOpen, identifier]);

  if (!isOpen) return null;

  const handleDownloadPdf = async () => {
    if (!identifier) return;
    setIsDownloading(true);
    try {
      await downloadReceiptPdfAPI(
        identifier,
        `Receipt-${receipt?.receiptNumber || identifier}.pdf`
      );
      showToastSuccess("Receipt PDF Downloaded", "Styled A4 Document");
    } catch (err: unknown) {
      showErrorAlert(
        "PDF Download Failed",
        extractApiErrorMessage(err, "Failed to download receipt PDF")
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const residentName =
    receipt?.resident
      ? `${receipt.resident.firstName || ""} ${receipt.resident.lastName || ""}`.trim()
      : typeof receipt?.userId === "object" && receipt.userId?.profile
      ? `${receipt.userId.profile.firstName || ""} ${receipt.userId.profile.lastName || ""}`.trim()
      : "Resident";

  const residentPhone =
    receipt?.resident?.mobile ||
    (typeof receipt?.userId === "object" ? receipt.userId?.mobile : "—");

  const propertyName =
    receipt?.property?.name ||
    (typeof receipt?.propertyId === "object" ? receipt.propertyId?.name : "PG Property");

  const paymentIdStr =
    typeof receipt?.paymentId === "object"
      ? receipt.paymentId?._id
      : receipt?.paymentId || receipt?._id;

  const isReversed =
    receipt?.status === "REVERSED" ||
    (typeof receipt?.paymentId === "object" && receipt.paymentId?.status === "REVERSED");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-xl w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Top Action Header (Hidden on Print) */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <FileCheck2 size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold">Payment Receipt Details</h2>
              <p className="text-xs text-slate-400">
                Official transaction record and payment breakdown
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition text-xs flex items-center gap-1 px-2.5 cursor-pointer"
              title="Print document"
            >
              <Printer size={14} /> Print
            </button>
            <button
              onClick={handleDownloadPdf}
              disabled={isDownloading || !receipt}
              className="p-1.5 rounded-lg bg-[#285F49] hover:bg-[#1e4837] text-white transition text-xs flex items-center gap-1 px-2.5 cursor-pointer disabled:opacity-50 font-bold"
              title="Download A4 PDF"
            >
              {isDownloading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Download size={14} />
              )}
              Download PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Receipt Body / Printable Document */}
        <div className="p-6 md:p-8 overflow-y-auto space-y-6 flex-1 text-slate-800 print:p-0">
          {isLoading && !receipt && (
            <div className="py-16 text-center text-slate-400 space-y-3">
              <Loader2 size={32} className="animate-spin mx-auto text-emerald-600" />
              <p className="text-xs font-semibold">Loading receipt details...</p>
            </div>
          )}

          {errorMessage && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle size={18} className="text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {receipt && (
            <div className="space-y-6">
              {/* Receipt Header Banner */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[#E8E0D8]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-xl text-[#285F49] tracking-tight">
                      RESIDOZ
                    </span>
                    <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8]">
                      OFFICIAL RECEIPT
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-1 font-semibold">
                    Receipt #: {receipt.receiptNumber || receipt._id}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Date:{" "}
                    <span className="font-semibold text-slate-800">
                      {receipt.paymentDate
                        ? new Date(receipt.paymentDate).toLocaleDateString()
                        : "—"}
                    </span>
                  </p>
                </div>

                <div className="sm:text-right">
                  {isReversed ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold bg-rose-100 text-rose-800 border border-rose-300">
                      <AlertTriangle size={12} /> REVERSED
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <CheckCircle2 size={12} /> PAYMENT RECEIVED
                    </span>
                  )}
                  <p className="text-[11px] text-slate-400 mt-1 font-mono">
                    Txn ID: {paymentIdStr}
                  </p>
                </div>
              </div>

              {/* Amount Card */}
              <div
                className={`p-5 rounded-2xl border flex items-center justify-between ${
                  isReversed
                    ? "bg-rose-50/70 border-rose-200 text-rose-950"
                    : "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                }`}
              >
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider block opacity-70">
                    Total Amount Paid
                  </span>
                  <p className="text-2xl font-black tracking-tight mt-0.5">
                    ₹{receipt.amount.toLocaleString()}
                  </p>
                  <p className="text-xs mt-1 font-medium">
                    via <strong>{receipt.paymentMethod}</strong>
                    {receipt.referenceNumber && (
                      <span className="font-mono ml-1.5 opacity-80">
                        (Ref: {receipt.referenceNumber})
                      </span>
                    )}
                  </p>
                </div>

                <div className="w-12 h-12 rounded-2xl bg-white/70 flex items-center justify-center shadow-xs">
                  <CreditCard size={24} className={isReversed ? "text-rose-600" : "text-emerald-600"} />
                </div>
              </div>

              {/* Resident & Property Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Received From
                  </span>
                  <p className="font-bold text-[#111827] text-sm flex items-center gap-1.5">
                    <User size={14} className="text-slate-400" />
                    {residentName}
                  </p>
                  <p className="text-slate-600 font-mono mt-1 ml-5">Phone: {residentPhone}</p>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Property Location
                  </span>
                  <p className="font-bold text-[#111827] text-sm flex items-center gap-1.5">
                    <Building2 size={14} className="text-[#285F49]" />
                    {propertyName}
                  </p>
                  {receipt.bill && (
                    <p className="text-slate-600 mt-1 ml-5">
                      Period: {receipt.bill.monthPeriod || "Rent Invoice"}
                    </p>
                  )}
                </div>
              </div>

              {/* Associated Bill Statement */}
              {receipt.bill && (
                <div className="p-4 rounded-2xl border border-[#E8E0D8] text-xs space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Associated Rent Bill Status
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-slate-700">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Invoiced Total</span>
                      <span className="font-bold text-[#111827]">
                        ₹{(receipt.bill.totalAmount || 0).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Paid in this Txn</span>
                      <span className="font-bold text-emerald-700">
                        ₹{receipt.amount.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Remaining Balance</span>
                      <span className="font-bold text-[#285F49]">
                        ₹{(receipt.bill.remainingBalance ?? receipt.bill.outstandingAmount ?? 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Notes */}
              {receipt.notes && (
                <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#E8E0D8] text-xs text-slate-600">
                  <span className="font-bold text-[#111827] block mb-0.5">Remarks / Notes:</span>
                  {receipt.notes}
                </div>
              )}

              {/* Digital Verification Footer */}
              <div className="pt-4 border-t border-[#E8E0D8] flex items-center justify-between text-[11px] text-slate-400">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-600" />
                  <span>Computer-generated authenticated receipt.</span>
                </div>
                <span className="font-mono">Residoz PG Finance</span>
              </div>
            </div>
          )}
        </div>

        {/* Modal Bottom Footer (Hidden on Print) */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0 print:hidden">
          {!isReversed && receipt && onOpenCancelModal ? (
            <button
              onClick={() => {
                onClose();
                onOpenCancelModal(paymentIdStr || "", receipt.amount, receipt.referenceNumber);
              }}
              className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <RotateCcw size={14} /> Cancel / Reverse Payment
            </button>
          ) : (
            <div />
          )}
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-white text-xs font-semibold transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
