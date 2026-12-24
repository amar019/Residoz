import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  CreditCard,
  AlertCircle,
  Loader2,
  Check,
  CheckCircle2,
  Download,
  FileCheck2,
  Smartphone,
  Banknote,
  Landmark,
  Wallet,
  X,
  Plus,
  ShieldCheck,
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
  const [showNoteInput, setShowNoteInput] = useState<boolean>(false);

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
      setShowNoteInput(false);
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
  const residentInitial = residentName.trim()[0]?.toUpperCase() || "R";
  const halfAmount = outstanding >= 200 ? Math.round(outstanding / 2) : 0;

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
      {successReceiptId ? (
        /* Post-Payment Receipt Screen (Paytm / GPay / PhonePe Style) */
        <div className="animate-in fade-in zoom-in-95 duration-200 bg-white">
          {/* Celebratory Green Header */}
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
                  Payment Recorded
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
                <span>#{successReceiptId}</span>
              </div>
            </div>
          </div>

          {/* Receipt Ticket Details */}
          <div className="px-5 pt-3.5 pb-4 space-y-3">
            <div className="rounded-xl bg-[#FAF8F4] border border-[#E6E1D5] divide-y divide-[#EAE5D9] text-xs">
              <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                <span className="text-slate-500">Billing Period</span>
                <span className="font-semibold text-[#17251D] text-right">
                  {formatMonthPeriodLabel(bill.monthPeriod)}
                  {roomNum ? ` • Rm ${roomNum}` : ""}
                  {bedNum ? ` (${bedNum})` : ""}
                </span>
              </div>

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
                <span className="text-slate-600 font-medium">Balance Remaining</span>
                <span
                  className={`font-bold tabular-nums ${
                    remainingBalance > 0 ? "text-amber-700" : "text-emerald-700"
                  }`}
                >
                  {remainingBalance === 0
                    ? "₹0 • Paid in full"
                    : `₹${remainingBalance.toLocaleString("en-IN")}`}
                </span>
              </div>
            </div>

            {hasSavedReceipt && (
              <div className="px-3 py-2 rounded-xl bg-[#EAF4EF]/70 border border-[#C5DCCE] text-[#1E4733] flex items-center gap-2 text-[11px]">
                <Smartphone size={13} className="text-[#28513D] shrink-0" />
                <span className="leading-snug truncate">
                  Available in <b className="font-semibold">{residentName}&apos;s</b> Residoz app history.
                </span>
              </div>
            )}

            {/* Primary Share & Receipt Actions */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleShareOnWhatsApp}
                disabled={isSharingWhatsApp}
                className="h-10 px-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm shadow-[#25D366]/20 transition cursor-pointer disabled:opacity-60"
              >
                {isSharingWhatsApp ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <WhatsAppIcon size={14} />
                )}
                <span>{isSharingWhatsApp ? "Opening..." : "WhatsApp"}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isDownloadingPdf}
                className="h-10 px-3 rounded-xl bg-white hover:bg-[#FAF8F4] text-[#17251D] border border-[#D9DED7] font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                {isDownloadingPdf ? (
                  <Loader2 size={14} className="animate-spin text-[#28513D]" />
                ) : (
                  <Download size={14} className="text-[#28513D]" />
                )}
                <span>{isDownloadingPdf ? "Saving..." : "PDF Receipt"}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full h-10 rounded-xl bg-[#F2F4F2] hover:bg-[#E5EAE5] text-[#17251D] font-bold text-xs transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        /* Collect Rent Payment Form (Paytm / GPay / PhonePe Style — Single-Screen Fit) */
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
                    Collecting rent from
                  </p>
                  <h2 className="text-[15px] font-bold tracking-tight truncate leading-tight mt-0.5">
                    {residentName}
                  </h2>
                  <p className="text-[10.5px] text-emerald-50/80 truncate leading-tight mt-0.5">
                    {formatMonthPeriodLabel(bill.monthPeriod)}
                    {roomNum ? ` • Rm ${roomNum}` : ""}
                    {bedNum ? ` (${bedNum})` : ""}
                    {propNameFromBill ? ` • ${propNameFromBill}` : ""}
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

            {/* Compact Bill Summary Strip */}
            <div className="relative z-10 mt-2.5 pt-2 border-t border-white/15 flex items-center justify-between gap-2 text-[11px]">
              <span className="text-emerald-100/80 tabular-nums">
                Bill <b className="text-white font-semibold">₹{bill.totalAmount.toLocaleString("en-IN")}</b>
              </span>
              <span className="text-emerald-100/80 tabular-nums">
                Paid <b className="text-emerald-200 font-semibold">₹{(bill.paidAmount || 0).toLocaleString("en-IN")}</b>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/20 font-bold text-white tabular-nums">
                Due ₹{outstanding.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          <div className="px-5 pt-3.5 pb-4 space-y-3.5">
            {errorMessage && (
              <div className="px-3 py-2 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-[11px] font-medium flex items-center gap-2">
                <AlertCircle size={14} className="text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Centered Hero Amount Stage */}
            <div className="text-center space-y-1.5">
              <label
                htmlFor="collect-rent-amount"
                className="block text-[10.5px] font-semibold uppercase tracking-wider text-slate-400"
              >
                Enter Amount Received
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
                    id="collect-rent-amount"
                    type="number"
                    min="1"
                    max={outstanding}
                    value={amount}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAmount(val === "" ? "" : Number(val));
                    }}
                    placeholder={String(outstanding || 0)}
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
                {outstanding > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setAmount(outstanding)}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition cursor-pointer tabular-nums ${
                        numAmount === outstanding
                          ? "bg-[#28513D] text-white border-[#28513D]"
                          : "bg-[#EAF4EF] hover:bg-[#dcebe3] text-[#28513D] border-[#C5DCCE]"
                      }`}
                    >
                      Full ₹{outstanding.toLocaleString("en-IN")}
                    </button>

                    {halfAmount > 0 && halfAmount < outstanding && (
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
                    <span>Exceeds ₹{outstanding.toLocaleString("en-IN")}</span>
                  </span>
                ) : numAmount > 0 ? (
                  projectedRemaining === 0 ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10.5px] font-semibold text-emerald-700">
                      <CheckCircle2 size={11} />
                      <span>Clears full due</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[10.5px] font-semibold text-blue-700 tabular-nums">
                      ₹{projectedRemaining.toLocaleString("en-IN")} left due
                    </span>
                  )
                ) : null}
              </div>
            </div>

            {/* Compact Tactile Payment Mode Grid (3x2) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                  Paid Via
                </label>
                {bill.billNumber && (
                  <span className="font-mono text-[10px] font-semibold text-slate-400">
                    {bill.billNumber}
                  </span>
                )}
              </div>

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
                      className={`relative h-10 px-2 rounded-xl border flex items-center justify-center gap-1.5 transition cursor-pointer ${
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
            {showNoteInput || notes ? (
              <div className="relative">
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add payment note or remark (optional)"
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
            ) : null}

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
                      Record {numAmount > 0 ? `₹${numAmount.toLocaleString("en-IN")}` : "Payment"} Received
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
                <span className="text-slate-400">Generates instant shareable receipt</span>
              </div>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
};
