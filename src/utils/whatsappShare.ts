import { showToastError } from "../lib/sweetalert";

/**
 * Validates that a share link uses a safe protocol before opening externally.
 */
export const isSafeWhatsAppShareUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "whatsapp:"
    );
  } catch {
    return false;
  }
};

/**
 * Opens a pre-filled WhatsApp share link in a new browser tab/external app.
 * Note: window.open with "noopener,noreferrer" returns null per spec even when
 * successful, so we validate the URL beforehand and surface errors on invalid URLs.
 */
export const openWhatsAppShareLink = (
  whatsAppShareLink?: string | null
): boolean => {
  if (!whatsAppShareLink || !isSafeWhatsAppShareUrl(whatsAppShareLink)) {
    showToastError(
      "WhatsApp Link Unavailable",
      "Could not retrieve a valid WhatsApp share link."
    );
    return false;
  }

  window.open(whatsAppShareLink, "_blank", "noopener,noreferrer");
  return true;
};

/**
 * Formats a phone number for wa.me URLs with Indian +91 country code normalization.
 * Returns empty string if no valid >= 10-digit number is available.
 */
export const formatIndianWhatsAppPhone = (phone?: string | null): string => {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (!digits || digits.length < 10) return "";

  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return `91${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits;
  }
  return digits;
};

/**
 * Builds a pre-filled https://wa.me/<phone>?text=... URL if phone is valid.
 */
export const buildWhatsAppChatUrl = (
  phone?: string | null,
  message?: string,
): string | null => {
  const normalizedPhone = formatIndianWhatsAppPhone(phone);
  if (!normalizedPhone) return null;
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${normalizedPhone}${query}`;
};
