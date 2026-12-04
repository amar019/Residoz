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
