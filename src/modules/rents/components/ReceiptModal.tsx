import React, { useState, useEffect } from "react";
import {
  Printer,
  Download,
  AlertTriangle,
  RotateCcw,
  Building2,
  User,
  ShieldCheck,
  FileCheck2,
  Loader2,
} from "lucide-react";
import type { RentReceipt } from "../../../types/rent.types";
import { getPaymentReceiptAPI, downloadReceiptPdfAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showErrorAlert, showToastSuccess } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";
import { WhatsAppIcon } from "../../../components/common/WhatsAppIcon";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import {
  buildWhatsAppChatUrl,
  openWhatsAppShareLink,
} from "../../../utils/whatsappShare";
import {
  buildReceiptWhatsAppMessage,
  extractReceiptDownloadUrl,
  formatMonthPeriodLabel,
} from "./RentBillStatusBadge";

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  receiptId?: string | null;
  identifier?: string | null;
  initialReceipt?: RentReceipt | null;
  onOpenCancelModal?: (paymentId: string, amount: number, referenceNumber?: string) => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  isOpen,
  onClose,
  receiptId,
  identifier,
  initialReceipt,
  onOpenCancelModal,
}) => {
  const effectiveReceiptId = receiptId || identifier;
  const [receipt, setReceipt] = useState<RentReceipt | null>(initialReceipt || null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  // Synchronize modal state lifecycle, avoiding race conditions and duplicate calls
  useEffect(() => {
    // 1. Reset state completely when modal is closed
    if (!isOpen) {
      setReceipt(null);
      setErrorMessage(null);
      setIsLoading(false);
      return;
    }

    // 2. If valid receipt payload is already provided upfront, use it directly without duplicate fetch
    if (initialReceipt) {
      setReceipt(initialReceipt);
      setErrorMessage(null);
      setIsLoading(false);
      return;
    }

    // 3. Otherwise fetch live by effectiveReceiptId with strict unmount/supersede protection
    if (!effectiveReceiptId) {
      return;
    }

    let isMounted = true;
    const fetchReceipt = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const res = await getPaymentReceiptAPI(effectiveReceiptId);
        if (isMounted) {
          if (res.success && res.data) {
            const raw = res.data as any;
            const parsed =
              raw?.receipt ||
              (Array.isArray(raw?.receipts) ? raw.receipts[0] : null) ||
              (Array.isArray(raw) ? raw[0] : null) ||
              raw?.data?.receipt ||
              raw?.data ||
              raw;
            setReceipt(parsed);
          } else {
            setErrorMessage(res.message || "Receipt not found");
          }
        }
      } catch (err: unknown) {
        if (isMounted) {
          setErrorMessage(
            extractApiErrorMessage(err, "Receipt not found")
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchReceipt();
    return () => {
      isMounted = false;
    };
  }, [isOpen, effectiveReceiptId, initialReceipt]);

  if (!isOpen) return null;

  const handleDownloadPdf = async () => {
    if (!receipt && !effectiveReceiptId) return;
    const identifier = receipt?.receiptNumber || receipt?._id || effectiveReceiptId;
    if (!identifier) return;
    setIsDownloading(true);
    try {
      await downloadReceiptPdfAPI(identifier, `Receipt-${identifier}.pdf`);
      showToastSuccess("Receipt PDF Downloaded", "Styled A4 Document");
    } catch (err: unknown) {
      showErrorAlert(
        "PDF Download Unavailable",
        "Backend PDF generator is unavailable for this record. Please use the Print button to print or 'Save as PDF' directly from your browser."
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
    formatPhoneDisplay(receipt?.resident?.mobile) ||
    (typeof receipt?.userId === "object" ? formatPhoneDisplay(receipt.userId?.mobile) || "—" : "—");

  const rawResidentPhone =
    receipt?.resident?.mobile ||
    (typeof receipt?.userId === "object" ? receipt.userId?.mobile : undefined);

  const propertyName =
    receipt?.property?.name ||
    (typeof receipt?.propertyId === "object" ? receipt.propertyId?.name : "PG Property");

  const receiptMonthPeriod =
    typeof receipt?.billId === "object"
      ? receipt.billId.monthPeriod
      : typeof (receipt as any)?.bill === "object"
        ? (receipt as any).bill.monthPeriod
        : undefined;

  const receiptRemainingBalance =
    typeof receipt?.billId === "object"
      ? receipt.billId.outstandingAmount
      : typeof (receipt as any)?.bill === "object"
        ? (receipt as any).bill.outstandingAmount ?? (receipt as any).bill.remainingBalance
        : undefined;

  const handleShareWhatsApp = () => {
    if (!receipt || !rawResidentPhone) {
      showErrorAlert(
        "Resident Phone Unavailable",
        "No registered mobile number was found on this receipt to share via WhatsApp.",
      );
      return;
    }

    const receiptCode =
      receipt.receiptNumber || receipt._id.slice(-8).toUpperCase();
    const downloadUrl = extractReceiptDownloadUrl(receipt);
    const paymentDateLabel = receipt.paymentDate
      ? new Date(receipt.paymentDate).toLocaleDateString("en-IN")
      : receipt.createdAt
        ? new Date(receipt.createdAt).toLocaleDateString("en-IN")
        : "";

    const msg = buildReceiptWhatsAppMessage({
      residentName,
      propertyName,
      receiptCode,
      monthPeriod: receiptMonthPeriod,
      amountPaid: receipt.amount || 0,
      paymentMethod: receipt.paymentMethod,
      referenceNumber: receipt.referenceNumber,
      paymentDate: paymentDateLabel,
      remainingBalance:
        typeof receiptRemainingBalance === "number"
          ? receiptRemainingBalance
          : undefined,
      downloadUrl,
    });

    const whatsappUrl = buildWhatsAppChatUrl(rawResidentPhone, msg);
    if (!whatsappUrl) {
      showErrorAlert(
        "Invalid Phone Number",
        "The resident's registered mobile number is invalid for WhatsApp.",
      );
      return;
    }

    openWhatsAppShareLink(whatsappUrl);
  };

  const paymentIdStr =
    typeof receipt?.paymentId === "object"
      ? receipt.paymentId?._id
      : receipt?.paymentId || receipt?._id;

  const isReversed =
    receipt?.status === "REVERSED" ||
    (typeof receipt?.paymentId === "object" && receipt.paymentId?.status === "REVERSED");

  const headerActions = (
    <div className="flex items-center gap-2 print:hidden mr-1">
      <button
        onClick={handlePrint}
        className="px-2.5 py-1.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 transition text-xs flex items-center gap-1 cursor-pointer font-medium"
        title="Print document"
      >
        <Printer size={13} /> <span>Print</span>
      </button>
      <button
        onClick={handleDownloadPdf}
        disabled={isDownloading || !receipt}
        className="px-3 py-1.5 rounded-lg bg-[#28513D] hover:bg-[#19382A] text-white transition text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 font-bold shadow-xs"
        title="Download A4 PDF"
      >
        {isDownloading ? (
          <Loader2 size={13} className="animate-spin" />
        ) : (
          <Download size={13} />
        )}
        <span>PDF</span>
      </button>
    </div>
  );

  const modalFooter = (
    <div className="w-full flex items-center justify-between gap-2 flex-wrap print:hidden">
      {!isReversed && receipt && onOpenCancelModal ? (
        <button
          onClick={() => {
            onClose();
            onOpenCancelModal(paymentIdStr || "", receipt.amount, receipt.referenceNumber);
          }}
          className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
        >
          <RotateCcw size={14} /> Reverse Payment
        </button>
      ) : (
        <div />
      )}
      <div className="flex items-center gap-2 ml-auto">
        {!isReversed && receipt && rawResidentPhone && (
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <WhatsAppIcon size={14} />
            <span>Send on WhatsApp</span>
          </button>
        )}
        <button
          onClick={onClose}
          className="px-4 py-2 rounded-xl border border-[#D9DED7] text-slate-700 hover:bg-[#F5F1E8] text-xs font-semibold transition cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Payment Receipt Details"
      subtitle="Official transaction record and payment breakdown"
      icon={FileCheck2}
      maxWidth="max-w-xl"
      headerExtra={headerActions}
      footer={modalFooter}
    >
      <div className="p-6 md:p-8 space-y-6 text-slate-800 print:p-0">
        {isLoading && !receipt && (
          <div className="py-16 text-center text-slate-400 space-y-3">
            <Loader2 size={32} className="animate-spin mx-auto text-[#28513D]" />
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
            {/* Reversal Alert Banner */}
            {isReversed && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-3">
                <RotateCcw size={20} className="text-rose-600 shrink-0" />
                <div>
                  <p className="font-bold">Transaction Reversed / Cancelled</p>
                  <p className="text-rose-700">
                    This payment was voided and the corresponding amount has been restored to the bill balance.
                  </p>
                </div>
              </div>
            )}

            {/* Receipt Header Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-[#D9DED7] gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  OFFICIAL PAYMENT RECEIPT
                </span>
                <h1 className="text-xl font-black text-[#17251D]">
                  {receipt.receiptNumber || `RCPT-${receipt._id.slice(-8).toUpperCase()}`}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Issued on:{" "}
                  <strong>
                    {receipt.paymentDate
                      ? new Date(receipt.paymentDate).toLocaleDateString()
                      : receipt.createdAt
                      ? new Date(receipt.createdAt).toLocaleDateString()
                      : "—"}
                  </strong>
                </p>
              </div>

              <div className="sm:text-right">
                <span className="text-xs text-slate-500 block mb-1">Amount Paid</span>
                <span className="text-2xl font-black text-[#28513D]">
                  ₹{(receipt.amount || 0).toLocaleString()}
                </span>
                <div className="mt-1">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F5F1E8] text-slate-700 border border-[#D9DED7]">
                    {receipt.paymentMethod}
                  </span>
                </div>
              </div>
            </div>

            {/* Resident & Property 2-Column Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Resident Card */}
              <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-1 text-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <User size={12} className="text-[#28513D]" /> Resident
                </span>
                <p className="font-bold text-sm text-[#17251D]">{residentName}</p>
                <p className="text-slate-600 font-mono text-[11px]">{residentPhone}</p>
                {receipt.roomNumber && (
                  <p className="text-[#28513D] font-medium text-[11px] pt-1 border-t border-[#D9DED7]">
                    Room {receipt.roomNumber} {receipt.bedNumber ? `• Bed ${receipt.bedNumber}` : ""}
                  </p>
                )}
              </div>

              {/* Property Card */}
              <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-1 text-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Building2 size={12} className="text-[#28513D]" /> PG Facility
                </span>
                <p className="font-bold text-sm text-[#17251D]">{propertyName}</p>
                {receipt.referenceNumber && (
                  <p className="text-slate-600 text-[11px] pt-1 border-t border-[#D9DED7]">
                    Txn Ref / UTR: <strong className="font-mono">{receipt.referenceNumber}</strong>
                  </p>
                )}
              </div>
            </div>

            {/* Associated Invoice Summary */}
            {Boolean(receipt.billId || (receipt as any).bill) && (
              <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-slate-500 text-[10px] block">
                  Associated Rent Invoice
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-500 text-[11px]">Period:</span>
                    <p className="font-bold text-slate-900">
                      {formatMonthPeriodLabel(receiptMonthPeriod)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px]">Total Invoice:</span>
                    <p className="font-bold text-slate-900">
                      ₹
                      {(
                        (typeof receipt.billId === "object"
                          ? receipt.billId.totalAmount
                          : typeof (receipt as any).bill === "object"
                          ? (receipt as any).bill.totalAmount
                          : 0) || 0
                      ).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px]">Balance Remaining:</span>
                    <p className="font-bold text-amber-700">
                      ₹
                      {(
                        (typeof receipt.billId === "object"
                          ? receipt.billId.outstandingAmount ?? 0
                          : typeof (receipt as any).bill === "object"
                          ? (receipt as any).bill.outstandingAmount ?? (receipt as any).bill.remainingBalance ?? 0
                          : 0) || 0
                      ).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Notes */}
            {receipt.notes && (
              <div className="p-3 bg-[#F5F1E8] rounded-xl border border-[#D9DED7] text-xs text-slate-600">
                <span className="font-bold text-[#17251D] block mb-0.5">Remarks / Notes:</span>
                {receipt.notes}
              </div>
            )}

            {/* Digital Verification Footer */}
            <div className="pt-4 border-t border-[#D9DED7] flex items-center justify-between text-[11px] text-slate-400">
              <div className="flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-emerald-600" />
                <span>Computer-generated authenticated receipt.</span>
              </div>
              <span className="font-mono font-medium text-slate-500">Residoz PG Finance</span>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
