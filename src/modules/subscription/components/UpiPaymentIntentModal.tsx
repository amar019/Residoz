import React, { useState, useEffect } from "react";
import {
  CreditCard,
  QrCode,
  Copy,
  Check,
  Upload,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Loader2,
  Smartphone,
  CheckCircle2,
  Layers,
  Building2,
  BedDouble,
  X,
  Sparkles,
  HelpCircle,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchPaymentIntentThunk,
  submitSubscriptionPaymentThunk,
  resetPaymentIntent,
} from "../subscriptionSlice";
import type { SubscriptionPlan, SubscriptionUsage } from "../../../types/subscription.types";
import { showToastSuccess, showToastError, showSuccessAlert } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";

interface UpiPaymentIntentModalProps {
  plan: SubscriptionPlan | null;
  isOpen: boolean;
  onClose: () => void;
  usage?: SubscriptionUsage;
}

export const UpiPaymentIntentModal: React.FC<UpiPaymentIntentModalProps> = ({
  plan,
  isOpen,
  onClose,
  usage: propsUsage,
}) => {
  const dispatch = useAppDispatch();
  const { paymentIntent, statusData, isLoading, isSubmittingPayment } = useAppSelector(
    (state) => state.subscription,
  );

  const usage = propsUsage || statusData?.usage;

  // Form states
  const [utrNumber, setUtrNumber] = useState("");
  const [paymentDate, setPaymentDate] = useState("");
  const [notes, setNotes] = useState("");
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);

  // Copy status indicators
  const [copiedVpa, setCopiedVpa] = useState(false);
  const [copiedNote, setCopiedNote] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);

  // Edge Case 4: Downgrade Resource Check
  const isDowngradeBlocked = Boolean(
    usage &&
      plan &&
      (usage.configuredBeds > plan.maxBeds || usage.activeProperties > plan.maxProperties),
  );

  const proration = paymentIntent?.proration;
  const paymentDetails = paymentIntent?.paymentDetails;

  // Edge Case 2: Zero-payable switch when credit exceeds price
  const isZeroPayable = Boolean(
    proration && (proration.payableAmount === 0 || paymentDetails?.amount === 0),
  );

  useEffect(() => {
    if (isOpen && plan?._id) {
      setUtrNumber("");
      setPaymentDate("");
      setNotes("");
      setScreenshotFile(null);
      setScreenshotPreview(null);
      setFormError(null);
      setShowInstructions(false);
      dispatch(fetchPaymentIntentThunk(plan._id));
    } else if (!isOpen) {
      dispatch(resetPaymentIntent());
    }
  }, [isOpen, plan, dispatch]);

  useEffect(() => {
    return () => {
      if (screenshotPreview) {
        URL.revokeObjectURL(screenshotPreview);
      }
    };
  }, [screenshotPreview]);

  useEffect(() => {
    // If it's a zero-payable plan switch, automatically populate UTR identifier
    if (isZeroPayable && !utrNumber) {
      setUtrNumber("CREDIT_APPLIED");
    }
  }, [isZeroPayable, utrNumber]);

  if (!isOpen || !plan) return null;

  const payableAmount = paymentDetails?.amount ?? (proration?.payableAmount ?? plan.price);

  const handleCopy = (text: string, type: "vpa" | "note") => {
    navigator.clipboard.writeText(text);
    if (type === "vpa") {
      setCopiedVpa(true);
      setTimeout(() => setCopiedVpa(false), 2000);
      showToastSuccess("UPI ID copied to clipboard!");
    } else {
      setCopiedNote(true);
      setTimeout(() => setCopiedNote(false), 2000);
      showToastSuccess("Transaction Reference Note copied to clipboard!");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
      if (!allowedTypes.includes(file.type)) {
        setFormError("Receipt screenshot must be a JPEG, PNG, or WebP image.");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setFormError("Receipt file size must be less than 5 MB.");
        return;
      }
      setScreenshotFile(file);
      setScreenshotPreview(URL.createObjectURL(file));
      setFormError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (isDowngradeBlocked) {
      setFormError("Downgrade blocked: configured capacity exceeds target tier limits.");
      return;
    }

    const cleanUtr = isZeroPayable
      ? utrNumber.trim() || "CREDIT_APPLIED"
      : utrNumber.trim().toUpperCase();

    if (!isZeroPayable && cleanUtr && (cleanUtr.length < 8 || cleanUtr.length > 40)) {
      setFormError("UTR number must be between 8 and 40 alphanumeric characters.");
      return;
    }

    let resolvedPaymentDate: string | undefined;
    if (paymentDate.trim()) {
      const parsedDate = new Date(paymentDate);
      if (isNaN(parsedDate.getTime())) {
        setFormError("Please enter a valid payment date.");
        return;
      }
      resolvedPaymentDate = parsedDate.toISOString();
    }

    try {
      await dispatch(
        submitSubscriptionPaymentThunk({
          planId: plan._id,
          utrNumber: cleanUtr || undefined,
          paymentDate: resolvedPaymentDate,
          notes: notes.trim() || undefined,
          screenshot: screenshotFile || undefined,
        }),
      ).unwrap();

      const successHtml = isZeroPayable
        ? `<div class="text-left space-y-2.5 mt-2">
            <p class="text-slate-800 text-xs">Your plan switch to <strong>${plan.name}</strong> has been submitted using accumulated account credit (<strong>₹${proration?.unusedCredit?.toFixed(2) || "0.00"}</strong>).</p>
            <div class="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 text-xs">
              <strong>Rule 5 Protected:</strong> Zero-downtime verified. Super Admin will finalize the account tier update immediately.
            </div>
          </div>`
        : `<div class="text-left space-y-2.5 mt-2">
            <p class="text-slate-800 text-xs">Your UPI payment for <strong>₹${payableAmount}</strong> has been submitted${cleanUtr ? ` with UTR: <strong class="font-mono text-[#28513D] font-bold">${cleanUtr}</strong>` : " for Super Admin verification"}.</p>
            <div class="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 text-xs">
              <strong>Rule 5 Protected:</strong> Your management operations remain 100% active while Super Admin reconciles the payment with the bank statement.
            </div>
          </div>`;

      showSuccessAlert(
        isZeroPayable ? "Plan Switch Request Submitted!" : "Payment Verification Submitted!",
        successHtml,
      );
      onClose();
    } catch (err: any) {
      setFormError(err || "Failed to submit payment details.");
      showToastError("Payment Submission Failed", err || "Please verify your payment details.");
    }
  };

  const qrImageUrl = paymentDetails?.upiUri
    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(paymentDetails.upiUri)}`
    : null;

  const trimmedUtr = utrNumber.trim();
  const isUtrValid =
    isZeroPayable || !trimmedUtr || (trimmedUtr.length >= 8 && trimmedUtr.length <= 40);

  // Standard modal footer
  const modalFooter = (
    <div className="flex items-center justify-between w-full gap-3">
      <div className="text-[11px] text-slate-500 hidden sm:flex items-center gap-1.5">
        <ShieldCheck size={14} className="text-[#28513D]" />
        <span>Rule 5: Zero-Downtime Guarantee</span>
      </div>
      <div className="flex items-center gap-2.5 ml-auto">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmittingPayment}
          className="px-4 py-2.5 rounded-xl border border-[#D9DED7] text-xs font-semibold text-slate-700 hover:bg-[#F5F1E8] transition cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmittingPayment || !isUtrValid || isDowngradeBlocked}
          className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition shadow-md shadow-[#28513D]/20 cursor-pointer ${
            !isSubmittingPayment && isUtrValid && !isDowngradeBlocked
              ? "bg-[#28513D] hover:bg-[#19382A] text-white"
              : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
          }`}
        >
          {isSubmittingPayment ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              <span>Submitting...</span>
            </>
          ) : isZeroPayable ? (
            <>
              <CheckCircle2 size={15} />
              <span>Confirm Zero-Payable Plan Switch</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={15} />
              <span>Submit Payment Verification</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isZeroPayable ? "Switch Plan with Account Credit" : "Subscribe & Pay via UPI"}
      subtitle={`${plan.name} • ${plan.durationDays} Days Access`}
      icon={CreditCard}
      maxWidth="max-w-3xl"
      preventClose={isSubmittingPayment}
      footer={modalFooter}
    >
      <div className="p-5 sm:p-6 space-y-5">
        {/* Top Plan Overview Card */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#28513D] text-white flex items-center justify-center font-bold shadow-2xs shrink-0">
              <Layers size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-sm text-[#17251D]">{plan.name}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7]">
                  {plan.billingCycle}
                </span>
                {proration?.isUpgrade && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                    <Sparkles size={10} /> Tier Upgrade
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                <span className="flex items-center gap-1">
                  <BedDouble size={12} className="text-[#28513D]" /> Up to {plan.maxBeds} Beds
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Building2 size={12} className="text-[#28513D]" /> {plan.maxProperties}{" "}
                  {plan.maxProperties === 1 ? "Property" : "Properties"}
                </span>
              </div>
            </div>
          </div>

          <div className="text-right ml-auto">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Payable Amount
            </span>
            <div className="flex items-baseline justify-end gap-1.5">
              {proration?.isUpgrade && proration.unusedCredit > 0 && (
                <span className="text-xs text-slate-400 line-through">
                  ₹{proration.originalPrice}
                </span>
              )}
              <span className="text-lg font-black text-[#28513D]">
                ₹{payableAmount}
              </span>
            </div>
          </div>
        </div>

        {/* EDGE CASE 4: Downgrade Resource Limit Check Block */}
        {isDowngradeBlocked && usage && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-rose-800">
              <AlertCircle size={18} className="shrink-0 text-rose-600" />
              <span>Downgrade Blocked (Resource Limit Ceiling)</span>
            </div>
            <p className="text-xs text-rose-700 leading-relaxed">
              Your organization currently has <strong>{usage.configuredBeds} beds</strong> and{" "}
              <strong>{usage.activeProperties} properties</strong> configured. This tier allows a
              maximum of <strong>{plan.maxBeds} beds</strong> and <strong>{plan.maxProperties} properties</strong>.
            </p>
            <p className="text-[11px] text-rose-600 font-semibold bg-rose-100/60 p-2 rounded-xl">
              To prevent accidental operational disruptions, you must deallocate beds or remove properties before switching to this lower tier.
            </p>
          </div>
        )}

        {/* PRORATION BREAKDOWN CARD (Edge Case 1 & 2) */}
        {!isDowngradeBlocked && proration && proration.isUpgrade && proration.unusedCredit > 0 && (
          <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-600">
              <span>{plan.name} Base Price</span>
              <span className="font-semibold text-slate-800">₹{proration.originalPrice.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-emerald-800 font-medium">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-emerald-600" />
                <span>
                  Unused Credit ({proration.daysRemaining} days left on {proration.currentPlan?.name || "current tier"})
                </span>
              </span>
              <span className="font-bold">-₹{proration.unusedCredit.toFixed(2)}</span>
            </div>
            <div className="pt-2 border-t border-emerald-200 flex items-center justify-between font-bold">
              <span className="text-slate-900">Net Payable Amount</span>
              <span className="text-[#28513D] text-base font-black">₹{proration.payableAmount.toFixed(2)}</span>
            </div>
          </div>
        )}

        {/* Loading Spinner */}
        {isLoading && !paymentDetails ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-500 space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#28513D]" />
            <p className="text-xs font-semibold">Generating Dynamic UPI Payment Intent...</p>
          </div>
        ) : !isDowngradeBlocked && paymentDetails ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Step 1 Scan & Pay (5 columns) */}
            <div className="lg:col-span-5 space-y-4">
              {isZeroPayable ? (
                /* Zero Payable Credit State */
                <div className="bg-[#F5F1E8] p-5 rounded-2xl border border-[#D9DED7] text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-2xs">
                    <CheckCircle2 size={24} />
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-[#17251D]">
                      100% Credit Covered
                    </h4>
                    <p className="text-xs text-slate-500 mt-1">
                      Your unused subscription credit fully covers this plan tier. No UPI transfer is needed.
                    </p>
                  </div>
                  {proration && proration.unusedCredit > proration.originalPrice && (
                    <div className="p-2.5 rounded-xl bg-white border border-[#D9DED7] text-[11px] text-slate-600">
                      Remaining credit carry-forward:{" "}
                      <strong className="text-[#28513D]">
                        ₹{(proration.unusedCredit - proration.originalPrice).toFixed(2)}
                      </strong>
                    </div>
                  )}
                </div>
              ) : (
                /* Standard UPI Scan & Pay */
                <div className="bg-[#F5F1E8] p-4.5 rounded-2xl border border-[#D9DED7] text-center space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <span>Step 1: Scan & Pay</span>
                    <span className="text-[#28513D] font-extrabold">Instant QR</span>
                  </div>

                  {/* QR Code Container */}
                  <div className="bg-white p-3 rounded-2xl shadow-2xs border border-[#D9DED7] inline-block mx-auto">
                    {qrImageUrl ? (
                      <img
                        src={qrImageUrl}
                        alt="Residoz UPI QR Code"
                        className="w-40 h-40 object-contain rounded-lg"
                      />
                    ) : (
                      <div className="w-40 h-40 flex items-center justify-center bg-slate-50 rounded-lg">
                        <QrCode className="w-10 h-10 text-slate-400" />
                      </div>
                    )}
                  </div>

                  <div className="text-xs font-extrabold text-[#17251D]">
                    Exact Amount: <span className="text-[#28513D] text-sm">₹{paymentDetails.amount}.00</span>
                  </div>

                  {/* Supported Apps Pills */}
                  <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] text-slate-600 font-semibold pt-0.5">
                    <span className="bg-white px-2 py-0.5 rounded-md border border-[#D9DED7] shadow-2xs">GPay</span>
                    <span className="bg-white px-2 py-0.5 rounded-md border border-[#D9DED7] shadow-2xs">PhonePe</span>
                    <span className="bg-white px-2 py-0.5 rounded-md border border-[#D9DED7] shadow-2xs">Paytm</span>
                    <span className="bg-white px-2 py-0.5 rounded-md border border-[#D9DED7] shadow-2xs">BHIM</span>
                    <span className="bg-white px-2 py-0.5 rounded-md border border-[#D9DED7] shadow-2xs">Cred</span>
                  </div>

                  {/* One-Tap Mobile Deep Link */}
                  <div className="pt-1">
                    <a
                      href={paymentDetails.upiUri}
                      className="w-full py-2.5 px-3 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
                    >
                      <Smartphone size={15} />
                      <span>One-Tap Pay via UPI App</span>
                      <ExternalLink size={13} />
                    </a>
                  </div>
                </div>
              )}

              {/* Payee VPA & Note Copy Cards */}
              {!isZeroPayable && (
                <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] space-y-2.5 text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block mb-1">
                      Payee UPI ID (VPA)
                    </span>
                    <div className="flex items-center justify-between bg-[#F5F1E8] px-3 py-1.5 rounded-xl border border-[#D9DED7]">
                      <span className="font-mono font-bold text-slate-900 text-xs">{paymentDetails.upiId}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(paymentDetails.upiId, "vpa")}
                        className="p-1 rounded-lg hover:bg-white text-slate-600 transition cursor-pointer"
                        title="Copy UPI ID"
                      >
                        {copiedVpa ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block mb-1">
                      Transaction Note (Required)
                    </span>
                    <div className="flex items-center justify-between bg-[#F5F1E8] px-3 py-1.5 rounded-xl border border-[#D9DED7]">
                      <span className="font-mono text-[11px] font-bold text-[#28513D] truncate max-w-[170px]">
                        {paymentDetails.transactionNote}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(paymentDetails.transactionNote, "note")}
                        className="p-1 rounded-lg hover:bg-white text-slate-600 transition cursor-pointer shrink-0"
                        title="Copy Reference Note"
                      >
                        {copiedNote ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Step 2 Submit Reference (7 columns) */}
            <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-4">
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  {isZeroPayable ? "Step 2: Confirm Account Transition" : "Step 2: Confirm & Submit Payment"}
                </span>
                <h3 className="text-sm font-extrabold text-[#17251D]">
                  {isZeroPayable ? "Confirm Plan Switch" : "Submit Payment Verification Details"}
                </h3>
                <p className="text-xs text-slate-500">
                  {isZeroPayable
                    ? "Confirm your transition to the new tier. Your credit covers this billing period entirely."
                    : "After payment, optionally add your 12-digit UTR or receipt screenshot to request activation."}
                </p>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{formError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormError(null)}
                    className="text-rose-500 hover:text-rose-700 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* UTR Input Field */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  {isZeroPayable
                    ? "Reference Identifier"
                    : "12-Digit UPI Transaction Reference (UTR) (Optional)"}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly={isZeroPayable}
                    maxLength={40}
                    placeholder="e.g. 432109876543 (optional)"
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value.replace(/[^a-zA-Z0-9]/g, ""))}
                    className={`w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] font-mono text-xs uppercase tracking-wider text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition shadow-2xs ${
                      isZeroPayable ? "bg-slate-100 cursor-not-allowed text-slate-600 font-bold" : "bg-white"
                    }`}
                  />
                  {trimmedUtr.length >= 8 && trimmedUtr.length <= 40 && (
                    <CheckCircle2
                      size={17}
                      className="absolute right-3 top-2.5 text-emerald-600 pointer-events-none"
                    />
                  )}
                </div>
                <span className="text-[11px] text-slate-400 block">
                  {isZeroPayable
                    ? "Recorded as a credit-covered transition for audit reconciliation."
                    : "If provided, enter 8–40 alphanumeric characters from your GPay/PhonePe/Paytm receipt."}
                </span>
              </div>

              {/* Payment Date (Optional) */}
              {!isZeroPayable && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Transaction Date (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D9DED7] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white transition shadow-2xs"
                  />
                  <span className="text-[10px] text-slate-400 block">
                    Defaults to current date & time if left blank.
                  </span>
                </div>
              )}

              {/* Screenshot Upload Dropzone (Optional) */}
              {!isZeroPayable && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Payment Receipt Screenshot (Optional)
                  </label>
                  <div className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-dashed border-[#D9DED7] space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="cursor-pointer px-3.5 py-1.5 bg-white border border-[#D9DED7] rounded-xl hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-2 shadow-2xs transition">
                        <Upload size={14} />
                        <span>{screenshotFile ? "Change File" : "Upload Receipt"}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>

                      {screenshotFile && (
                        <button
                          type="button"
                          onClick={() => {
                            setScreenshotFile(null);
                            setScreenshotPreview(null);
                          }}
                          className="text-xs font-bold text-rose-600 hover:text-rose-800 cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    {screenshotPreview && (
                      <div className="w-full h-24 rounded-xl overflow-hidden border border-[#D9DED7] bg-white">
                        <img
                          src={screenshotPreview}
                          alt="Receipt Preview"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                    <span className="text-[10px] text-slate-400 block">
                      Supported: JPEG, PNG, WebP (max 5 MB).
                    </span>
                  </div>
                </div>
              )}

              {/* Additional Owner Notes */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Additional Notes (Optional)
                </label>
                <input
                  type="text"
                  maxLength={250}
                  placeholder={
                    isZeroPayable
                      ? "e.g. Switched mid-cycle from Annual tier"
                      : "e.g. Paid from HDFC Bank account at 07:30 PM"
                  }
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D9DED7] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white transition shadow-2xs"
                />
              </div>

              {/* Rule 5 Assurance Banner */}
              <div className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-emerald-950 text-xs flex items-start gap-2.5">
                <ShieldCheck size={16} className="text-emerald-700 shrink-0 mt-0.5" />
                <span className="text-[11px] leading-relaxed">
                  <strong>Zero-Downtime Guarantee (Rule 5):</strong> Submitting this reference transitions your account to <em>PENDING_VERIFICATION</em> without interrupting management access.
                </span>
              </div>

              {/* Toggleable Instructions Drawer */}
              {paymentIntent.instructions && paymentIntent.instructions.length > 0 && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowInstructions(!showInstructions)}
                    className="text-[11px] font-semibold text-[#28513D] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <HelpCircle size={13} />
                    <span>{showInstructions ? "Hide payment instructions" : "View payment instructions"}</span>
                  </button>
                  {showInstructions && (
                    <div className="mt-2 p-3 bg-slate-50 border border-[#D9DED7] rounded-xl space-y-1.5 text-[11px] text-slate-600">
                      {paymentIntent.instructions.map((inst, i) => (
                        <p key={i} className="leading-snug">
                          {inst}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </form>
          </div>
        ) : !isDowngradeBlocked ? (
          <div className="py-12 text-center text-xs text-rose-600 font-semibold">
            Failed to load UPI intent details. Please try again.
          </div>
        ) : null}
      </div>
    </Modal>
  );
};