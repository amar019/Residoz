import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  CreditCard,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Download,
  FileCheck2,
  Smartphone,
  Banknote,
  Landmark,
  Wallet,
  Building2,
} from "lucide-react";
import type {
  RentBill,
  PaymentMethod,
  RecordPaymentDTO,
  RecordPaymentResponse,
  PaymentReceipt,
} from "../../../types/rent.types";
import {
  recordBillPaymentAPI,
  downloadReceiptPdfAPI,
  getReceiptByIdentifierAPI,
} from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import {
  describePaymentConflictError,
  executeWithIdempotency,
  generateIdempotencyKey,
} from "../../../utils/idempotency";
import {
  showErrorAlert,
  showToastInfo,
  showToastSuccess,
} from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";
import { WhatsAppIcon } from "../../../components/common/WhatsAppIcon";
import { useAppSelector } from "../../../Redux/store";
import { useTenantWorkspace } from "../../../utils/useTenantWorkspace";
import {
  buildWhatsAppChatUrl,
  openWhatsAppShareLink,
} from "../../../utils/whatsappShare";
import {
  buildReceiptWhatsAppMessage,
  extractReceiptDownloadUrl,
  formatMonthPeriodLabel,
} from "./RentBillStatusBadge";

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (billId: string) => void;
  bill: RentBill | null;
  onViewReceipt?: (receiptIdentifier: string, receiptData?: any) => void;
}

const PAYMENT_METHODS: {
  value: PaymentMethod;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  { value: "UPI", label: "UPI (GPay / PhonePe / Paytm)", shortLabel: "UPI", icon: Smartphone },
  { value: "CASH", label: "Cash", shortLabel: "Cash", icon: Banknote },
  { value: "BANK_TRANSFER", label: "Bank Transfer (NEFT / IMPS / RTGS)", shortLabel: "Bank Transfer", icon: Landmark },
  { value: "CHEQUE", label: "Cheque", shortLabel: "Cheque", icon: FileCheck2 },
  { value: "CARD", label: "Debit / Credit Card", shortLabel: "Card", icon: CreditCard },
  { value: "NET_BANKING", label: "Net Banking", shortLabel: "Net Banking", icon: Wallet },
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
  const [processingMessage, setProcessingMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const idempotencyKeyRef = useRef<string>("");
  const isSubmittingRef = useRef<boolean>(false);
  const [successReceiptId, setSuccessReceiptId] = useState<string | null>(null);
  const [successReceiptObject, setSuccessReceiptObject] = useState<PaymentReceipt | null>(null);
  const [paymentResponse, setPaymentResponse] = useState<RecordPaymentResponse | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [isSharingWhatsApp, setIsSharingWhatsApp] = useState<boolean>(false);

  const residents = useAppSelector((state) => state.pgAdmin.residents);
  const properties = useAppSelector((state) => state.property.properties);
  const { tenantName } = useTenantWorkspace();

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
      setPaymentResponse(null);
      setProcessingMessage(null);
      idempotencyKeyRef.current = generateIdempotencyKey();
      isSubmittingRef.current = false;
    } else if (!isOpen) {
      idempotencyKeyRef.current = "";
      isSubmittingRef.current = false;
    }
  }, [bill, isOpen, outstanding]);

  if (!isOpen || !bill) return null;

  const numAmount = typeof amount === "number" ? amount : 0;
  const isOverpaying = numAmount > outstanding;

  const billUserId = typeof bill.userId === "object" ? bill.userId?._id : bill.userId;
  const matchedResidentFromStore = billUserId
    ? residents.find((r) => r._id === billUserId)
    : undefined;

  const residentName =
    (successReceiptObject?.resident?.firstName
      ? `${successReceiptObject.resident.firstName} ${successReceiptObject.resident.lastName || ""}`.trim()
      : "") ||
    (typeof bill.userId === "object" && bill.userId?.profile
      ? `${bill.userId.profile.firstName || ""} ${bill.userId.profile.lastName || ""}`.trim()
      : "") ||
    bill.residentFullName ||
    bill.residentName ||
    (matchedResidentFromStore?.profile
      ? `${matchedResidentFromStore.profile.firstName || ""} ${matchedResidentFromStore.profile.lastName || ""}`.trim()
      : "") ||
    "Resident";

  const hasSavedReceipt = Boolean(
    successReceiptObject?._id ||
      successReceiptObject?.receiptNumber ||
      paymentResponse?.receipt ||
      paymentResponse?.receiptId ||
      paymentResponse?.payment?.receiptId ||
      paymentResponse?.payment?._id,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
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

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateIdempotencyKey();
    }

    const payload: RecordPaymentDTO = {
      amount: numAmount,
      paymentMethod,
      referenceNumber: referenceNumber.trim() || undefined,
      paymentDate,
      notes: notes.trim() || undefined,
    };

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setProcessingMessage(null);
    try {
      const res = await executeWithIdempotency(
        (key) => recordBillPaymentAPI(bill._id, payload, key),
        {
          key: idempotencyKeyRef.current,
          onProcessingRetry: () => {
            setProcessingMessage("Processing payment...");
          },
          onRotateKey: () => {
            idempotencyKeyRef.current = generateIdempotencyKey();
          },
          onConcurrentConflict: () => {
            onSuccess(bill._id);
          },
        },
      );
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
        setPaymentResponse(res.data || null);
        showToastSuccess("Payment Recorded", `₹${numAmount.toLocaleString()} via ${paymentMethod}`);
        onSuccess(bill._id);
      } else {
        setErrorMessage(res.message || "Failed to record payment.");
      }
    } catch (err: unknown) {
      const conflict = describePaymentConflictError(err);
      if (conflict) {
        setErrorMessage(conflict.message);
        showErrorAlert(conflict.title, conflict.message);
      } else {
        const msg = extractApiErrorMessage(err, "Failed to record rent payment");
        setErrorMessage(msg);
        showErrorAlert("Payment Failed", msg);
      }
    } finally {
      isSubmittingRef.current = false;
      setProcessingMessage(null);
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

  const remainingBalance =
    paymentResponse?.bill?.outstandingAmount ??
    paymentResponse?.bill?.balanceAmount ??
    successReceiptObject?.bill?.outstandingAmount ??
    successReceiptObject?.bill?.remainingBalance ??
    Math.max(0, outstanding - numAmount);

  const handleShareOnWhatsApp = async () => {
    if (!successReceiptId) return;
    setIsSharingWhatsApp(true);

    try {
      let receiptData = successReceiptObject;
      let downloadUrl = extractReceiptDownloadUrl(receiptData, paymentResponse);

      // Fetch populated receipt details if URL or resident metadata is missing
      if (!receiptData || !downloadUrl) {
        try {
          const receiptRes = await getReceiptByIdentifierAPI(successReceiptId);
          if (receiptRes.success && receiptRes.data) {
            const raw = receiptRes.data as any;
            const parsed: PaymentReceipt =
              raw?.receipt ||
              (Array.isArray(raw?.receipts) ? raw.receipts[0] : null) ||
              (Array.isArray(raw) ? raw[0] : null) ||
              raw?.data?.receipt ||
              raw?.data ||
              raw;
            if (parsed && typeof parsed === "object") {
              receiptData = parsed;
              setSuccessReceiptObject(parsed);
              downloadUrl = extractReceiptDownloadUrl(parsed, paymentResponse);
            }
          }
        } catch {
          // Continue gracefully with available local/Redux data
        }
      }

      const billUserId =
        typeof bill.userId === "object" ? bill.userId?._id : bill.userId;
      const matchedResident = billUserId
        ? residents.find((r) => r._id === billUserId)
        : undefined;

      const residentPhone =
        receiptData?.resident?.mobile ||
        (typeof receiptData?.userId === "object" ? receiptData.userId?.mobile : undefined) ||
        (typeof bill.userId === "object" ? bill.userId?.mobile : undefined) ||
        (typeof paymentResponse?.bill?.userId === "object"
          ? paymentResponse.bill.userId?.mobile
          : undefined) ||
        matchedResident?.mobile;

      if (!residentPhone) {
        showErrorAlert(
          "Resident Phone Unavailable",
          "No registered mobile number was found for this resident. Please add their mobile number in Resident Directory to share via WhatsApp.",
        );
        return;
      }

      const billPropertyId =
        typeof bill.propertyId === "object" ? bill.propertyId?._id : bill.propertyId;
      const matchedProperty = billPropertyId
        ? properties.find((p) => p._id === billPropertyId)
        : undefined;

      const propertyName =
        receiptData?.property?.name ||
        (typeof receiptData?.propertyId === "object"
          ? receiptData.propertyId?.name
          : undefined) ||
        (typeof bill.propertyId === "object" ? bill.propertyId?.name : undefined) ||
        matchedProperty?.name ||
        receiptData?.tenant?.name ||
        tenantName ||
        "Residoz PG";

      const resolvedName =
        (receiptData?.resident?.firstName
          ? `${receiptData.resident.firstName} ${receiptData.resident.lastName || ""}`.trim()
          : "") ||
        residentName;

      const resolvedAmount =
        paymentResponse?.payment?.amount ?? receiptData?.amount ?? numAmount;
      const resolvedMethod =
        paymentResponse?.payment?.paymentMethod || receiptData?.paymentMethod || paymentMethod;
      const resolvedDate = paymentDate || receiptData?.paymentDate || "";
      const receiptCode = receiptData?.receiptNumber || successReceiptId;

      if (!downloadUrl) {
        showToastInfo(
          "Receipt Download Link Unavailable",
          "Server did not return a public PDF URL. Sharing complete payment receipt details via WhatsApp.",
        );
      }

      const message = buildReceiptWhatsAppMessage({
        residentName: resolvedName,
        propertyName,
        receiptCode,
        monthPeriod: bill.monthPeriod,
        amountPaid: resolvedAmount,
        paymentMethod: resolvedMethod,
        referenceNumber: referenceNumber.trim() || undefined,
        paymentDate: resolvedDate,
        remainingBalance,
        downloadUrl,
      });

      const whatsappUrl = buildWhatsAppChatUrl(residentPhone, message);
      if (!whatsappUrl) {
        showErrorAlert(
          "Invalid Phone Number",
          "The resident's registered mobile number is invalid for WhatsApp. Please verify it in Resident Directory.",
        );
        return;
      }

      openWhatsAppShareLink(whatsappUrl);
    } finally {
      setIsSharingWhatsApp(false);
    }
  };

  const projectedRemaining = Math.max(0, outstanding - numAmount);
  const roomNum = typeof bill.roomId === "object" ? bill.roomId?.roomNumber : undefined;
  const bedNum = typeof bill.bedId === "object" ? bill.bedId?.bedNumber : undefined;
  const propNameFromBill = typeof bill.propertyId === "object" ? bill.propertyId?.name : undefined;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={successReceiptId ? "Payment Settled & Receipt Ready" : "Collect Rent Payment"}
      subtitle={`${formatMonthPeriodLabel(bill.monthPeriod)} • ${residentName}${roomNum ? ` • Rm ${roomNum}` : ""}${bedNum ? ` (${bedNum})` : ""}`}
      icon={successReceiptId ? FileCheck2 : CreditCard}
      maxWidth="max-w-xl"
      preventClose={isSubmitting}
    >
      {successReceiptId ? (
        /* Post-Payment Success Screen */
        <div className="p-5 sm:p-7 space-y-5 text-center animate-in fade-in zoom-in-95 duration-200">
          <div className="space-y-2.5">
            <div className="w-14 h-14 rounded-2xl bg-[#EAF4EF] text-[#28513D] flex items-center justify-center mx-auto border border-[#C5DCCE] shadow-sm shadow-[#28513D]/10">
              <CheckCircle2 size={30} />
            </div>

            <div>
              <h3 className="text-lg font-black text-[#17251D] tracking-tight">
                Payment Recorded Successfully!
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Official payment receipt has been generated and saved to the ledger.
              </p>
            </div>
          </div>

          {/* Receipt Summary Card */}
          <div className="rounded-2xl bg-gradient-to-b from-[#FAF8F3] to-[#F5F1E8] border border-[#D9DED7] overflow-hidden text-left shadow-2xs">
            <div className="px-4 py-3 bg-white/80 border-b border-[#D9DED7] flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Receipt Identifier
              </span>
              <span className="font-mono font-bold text-xs text-[#28513D] bg-[#EAF4EF] px-2.5 py-1 rounded-lg border border-[#C5DCCE]">
                #{successReceiptId}
              </span>
            </div>

            <div className="p-4 grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-xl bg-white/90 border border-[#D9DED7]/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Amount Paid
                </span>
                <span className="font-black text-[#28513D] text-base mt-0.5 block">
                  ₹{numAmount.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-white/90 border border-[#D9DED7]/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Remaining Balance
                </span>
                <span
                  className={`font-black text-base mt-0.5 block ${
                    remainingBalance > 0 ? "text-amber-700" : "text-emerald-700"
                  }`}
                >
                  ₹{remainingBalance.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="px-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Method / Mode
                </span>
                <span className="font-bold text-slate-800 mt-0.5 block">
                  {paymentMethod}
                  {referenceNumber.trim() ? (
                    <span className="font-mono text-[10.5px] text-slate-500 font-medium block truncate">
                      Ref: {referenceNumber.trim()}
                    </span>
                  ) : null}
                </span>
              </div>

              <div className="px-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Payment Date
                </span>
                <span className="font-bold text-slate-800 mt-0.5 block">{paymentDate}</span>
              </div>
            </div>
          </div>

          {/* Informational Resident App Availability Banner */}
          {hasSavedReceipt && (
            <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 text-emerald-900 text-left flex items-start gap-2.5">
              <Smartphone size={16} className="text-emerald-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5 min-w-0">
                <p className="text-[11px] font-bold text-emerald-950 leading-tight">
                  Resident App Notification
                </p>
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  This payment receipt is automatically available in {residentName}&apos;s Residoz application. The resident can view and download it anytime from their payment history.
                </p>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="w-full py-3 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-[#28513D]/20 transition cursor-pointer disabled:opacity-50"
            >
              {isDownloadingPdf ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Generating A4 PDF Receipt...</span>
                </>
              ) : (
                <>
                  <Download size={16} />
                  <span>Download Official PDF Receipt</span>
                </>
              )}
            </button>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                onClick={handleShareOnWhatsApp}
                disabled={isSharingWhatsApp}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#25D366]/12 hover:bg-[#25D366]/20 text-[#128C7E] border border-[#25D366]/40 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
              >
                {isSharingWhatsApp ? (
                  <>
                    <Loader2 size={15} className="animate-spin text-[#128C7E]" />
                    <span>Preparing WhatsApp...</span>
                  </>
                ) : (
                  <>
                    <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                    <span>Share on WhatsApp</span>
                  </>
                )}
              </button>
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
        /* Collect Rent Payment Form View */
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-medium flex items-center gap-2">
              <AlertCircle size={15} className="text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* 3-Tile Financial Summary Strip */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#F5F1E8] via-[#FAF7F1] to-white border border-[#D9DED7] space-y-2.5">
            {(propNameFromBill || bill.billNumber) && (
              <div className="flex items-center justify-between text-[11px] text-slate-500 pb-2 border-b border-[#D9DED7]/80">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 truncate">
                  <Building2 size={12} className="text-[#28513D] shrink-0" />
                  <span className="truncate">{propNameFromBill || "PG Property"}</span>
                </span>
                {bill.billNumber && (
                  <span className="font-mono text-[10.5px] font-bold text-slate-600 bg-white px-2 py-0.5 rounded-md border border-[#D9DED7]">
                    {bill.billNumber}
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5 text-center sm:text-left">
              <div className="p-2.5 rounded-xl bg-white/80 border border-[#D9DED7]/70">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Bill Total
                </span>
                <span className="font-bold text-[#17251D] text-xs sm:text-sm mt-0.5 block">
                  ₹{bill.totalAmount.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-white/80 border border-[#D9DED7]/70">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                  Already Paid
                </span>
                <span className="font-bold text-emerald-700 text-xs sm:text-sm mt-0.5 block">
                  ₹{(bill.paidAmount || 0).toLocaleString("en-IN")}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                  Due Balance
                </span>
                <span className="font-black text-amber-800 text-xs sm:text-sm mt-0.5 block">
                  ₹{outstanding.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>

          {/* Hero Amount Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Amount to Collect (INR) <span className="text-rose-500">*</span>
              </label>
              {outstanding > 0 && (
                <button
                  type="button"
                  onClick={() => setAmount(outstanding)}
                  className="px-2.5 py-0.5 rounded-full bg-[#EAF4EF] hover:bg-[#d8ece1] text-[#28513D] border border-[#C5DCCE] text-[11px] font-bold transition cursor-pointer"
                >
                  Collect Full (₹{outstanding.toLocaleString("en-IN")})
                </button>
              )}
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-black text-base">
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
                className={`w-full pl-8 pr-4 py-2.5 rounded-xl border text-base font-black tracking-tight transition outline-none ${
                  isOverpaying
                    ? "border-rose-400 bg-rose-50/50 text-rose-700 focus:ring-2 focus:ring-rose-200"
                    : "border-[#D9DED7] focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 text-[#17251D] bg-white"
                }`}
              />
            </div>

            {isOverpaying ? (
              <p className="text-[11px] text-rose-600 font-semibold">
                Exceeds outstanding balance of ₹{outstanding.toLocaleString("en-IN")}
              </p>
            ) : numAmount > 0 ? (
              <div className="flex items-center justify-between text-[11px] pt-0.5">
                <span className="text-slate-500">Projected status after collection:</span>
                {projectedRemaining === 0 ? (
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    Fully Paid
                  </span>
                ) : (
                  <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                    Partially Paid • ₹{projectedRemaining.toLocaleString("en-IN")} left
                  </span>
                )}
              </div>
            ) : null}
          </div>

          {/* Interactive Payment Method Selector */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              Payment Method <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((pm) => {
                const Icon = pm.icon;
                const isSelected = paymentMethod === pm.value;
                return (
                  <button
                    key={pm.value}
                    type="button"
                    onClick={() => setPaymentMethod(pm.value)}
                    title={pm.label}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                      isSelected
                        ? "bg-[#28513D] text-white border-[#28513D] shadow-sm shadow-[#28513D]/20"
                        : "bg-white text-slate-700 border-[#D9DED7] hover:bg-[#F5F1E8]"
                    }`}
                  >
                    <Icon
                      size={14}
                      className={isSelected ? "text-white shrink-0" : "text-[#28513D] shrink-0"}
                    />
                    <span className="truncate">{pm.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reference Number & Payment Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Reference / Txn ID
              </label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="e.g. UPI Ref / UTR / Cheque #"
                className="w-full px-3.5 py-2 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-medium text-slate-800 bg-white"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Payment Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-medium text-slate-800 bg-white"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              Payment Remarks / Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional payment notes or payee details"
              className="w-full px-3.5 py-2 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-medium text-slate-800 bg-white"
            />
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#D9DED7]">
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
              className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>{processingMessage || "Collecting Payment..."}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} />
                  <span>
                    Confirm & Collect {numAmount > 0 ? `₹${numAmount.toLocaleString("en-IN")}` : ""}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
