import React from "react";
import { AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";
import type {
  PaymentReceipt,
  RecordPaymentResponse,
  RentBillStatus,
} from "../../../types/rent.types";

/**
 * Formats "YYYY-MM" into a human-friendly month label (e.g., "December 2026").
 * Falls back safely to the raw string if not in YYYY-MM format.
 */
export function formatMonthPeriodLabel(monthPeriod?: string | null): string {
  if (!monthPeriod) return "—";
  const match = /^(\d{4})-(\d{2})$/.exec(monthPeriod.trim());
  if (!match) return monthPeriod;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11 || Number.isNaN(year)) return monthPeriod;
  const d = new Date(year, monthIdx, 1);
  return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

/**
 * Extracts a safe public PDF/download URL from receipt or payment responses if provided by backend.
 */
export function extractReceiptDownloadUrl(
  receiptObj?: PaymentReceipt | null,
  payRes?: RecordPaymentResponse | null,
): string | null {
  const candidates = [
    receiptObj?.pdfUrl,
    receiptObj?.receiptPdfUrl,
    receiptObj?.downloadUrl,
    receiptObj?.receiptUrl,
    receiptObj?.shareUrl,
    receiptObj?.fileUrl,
    payRes?.pdfUrl,
    payRes?.receiptPdfUrl,
    payRes?.downloadUrl,
    payRes?.receiptUrl,
    payRes?.shareUrl,
  ];
  const valid = candidates.find(
    (u): u is string => typeof u === "string" && /^https?:\/\//i.test(u.trim()),
  );
  return valid ? valid.trim() : null;
}

/**
 * Builds consistent WhatsApp receipt message text using verified existing receipt data.
 */
export function buildReceiptWhatsAppMessage(params: {
  residentName: string;
  propertyName: string;
  receiptCode: string;
  monthPeriod?: string;
  amountPaid: number;
  paymentMethod: string;
  referenceNumber?: string;
  paymentDate?: string;
  remainingBalance?: number;
  downloadUrl?: string | null;
}): string {
  const lines = [
    `Hello ${params.residentName},`,
    "",
    `Thank you for your rent payment at *${params.propertyName}*. Your official payment receipt is ready:`,
    "",
    `*Receipt ID:* #${params.receiptCode}`,
  ];

  if (params.monthPeriod) {
    lines.push(`*Invoice Month:* ${formatMonthPeriodLabel(params.monthPeriod)}`);
  }

  lines.push(`*Amount Paid:* ₹${params.amountPaid.toLocaleString("en-IN")}`);
  lines.push(
    `*Payment Method:* ${params.paymentMethod}${
      params.referenceNumber?.trim() ? ` (Ref: ${params.referenceNumber.trim()})` : ""
    }`,
  );

  if (params.paymentDate) {
    lines.push(`*Payment Date:* ${params.paymentDate}`);
  }

  if (typeof params.remainingBalance === "number") {
    lines.push(`*Remaining Balance:* ₹${params.remainingBalance.toLocaleString("en-IN")}`);
  }

  if (params.downloadUrl) {
    lines.push(`*Download Official PDF Receipt:* ${params.downloadUrl}`);
  }

  lines.push("", `- *${params.propertyName}* (Powered by Residoz)`);
  return lines.join("\n");
}

/**
 * Canonical status priority for unpaid-first sorting (lower = more urgent).
 */
export function getRentBillSortRank(
  status?: RentBillStatus | string,
  isOverdue?: boolean,
  balance = 0,
): number {
  const normalized = String(status || "").toUpperCase();
  if (normalized === "CANCELLED") return 5;
  if (normalized === "PAID" || balance <= 0) return 4;
  if (normalized === "OVERDUE" || isOverdue) return 0;
  if (normalized === "PARTIAL" || normalized === "PARTIALLY_PAID") return 1;
  return 2; // PENDING
}

interface RentBillStatusBadgeProps {
  status?: RentBillStatus | string;
  isOverdue?: boolean;
  size?: "sm" | "xs";
}

/**
 * Standardized plain-English rent invoice status badge used across all rent tabs and modals.
 */
export const RentBillStatusBadge: React.FC<RentBillStatusBadgeProps> = ({
  status,
  isOverdue = false,
  size = "sm",
}) => {
  const normalized = String(status || "").toUpperCase();
  const sizeClass =
    size === "xs"
      ? "px-2 py-0.5 text-[10px] gap-1"
      : "px-2.5 py-0.5 text-[10.5px] gap-1";
  const iconSize = size === "xs" ? 10 : 11;

  if (normalized === "PAID") {
    return (
      <span
        className={`inline-flex items-center rounded-full font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap ${sizeClass}`}
      >
        <CheckCircle2 size={iconSize} className="shrink-0" />
        <span>Paid</span>
      </span>
    );
  }

  if (normalized === "OVERDUE" || isOverdue) {
    return (
      <span
        className={`inline-flex items-center rounded-full font-bold bg-rose-50 text-rose-800 border border-rose-200 whitespace-nowrap ${sizeClass}`}
      >
        <AlertTriangle size={iconSize} className="shrink-0" />
        <span>Overdue</span>
      </span>
    );
  }

  if (normalized === "PARTIAL" || normalized === "PARTIALLY_PAID") {
    return (
      <span
        className={`inline-flex items-center rounded-full font-bold bg-blue-50 text-blue-800 border border-blue-200 whitespace-nowrap ${sizeClass}`}
      >
        <Clock size={iconSize} className="shrink-0" />
        <span>Partially Paid</span>
      </span>
    );
  }

  if (normalized === "CANCELLED") {
    return (
      <span
        className={`inline-flex items-center rounded-full font-bold bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap ${sizeClass}`}
      >
        <XCircle size={iconSize} className="shrink-0" />
        <span>Cancelled</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center rounded-full font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap ${sizeClass}`}
    >
      <Clock size={iconSize} className="shrink-0" />
      <span>Pending</span>
    </span>
  );
};
