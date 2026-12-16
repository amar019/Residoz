/**
 * WhatsApp Click-to-Chat helper for prospective residents & PG hosts
 */

export interface WhatsAppInquiryParams {
  phone?: string;
  propertyName?: string;
  propertyCode?: string;
  city?: string;
  startingRent?: number;
  sharingType?: string;
}

/**
 * Normalizes phone numbers for WhatsApp API.
 * Handles Indian 10-digit formats (adds 91), strips spaces, dashes, parentheses and plus signs.
 */
export function formatWhatsAppPhone(phone?: string): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";

  // 10 digits starting with 6, 7, 8, or 9 (standard Indian mobile format)
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `91${digits}`;
  }

  // 11 digits starting with 0 (e.g. 09876543210)
  if (digits.length === 11 && digits.startsWith("0")) {
    return `91${digits.slice(1)}`;
  }

  // Already prefixed with 91 and 12 digits
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits;
  }

  return digits;
}

/**
 * Constructs a friendly, pre-filled WhatsApp inquiry link with property details.
 */
export function getWhatsAppInquiryUrl({
  phone,
  propertyName,
  propertyCode,
  city,
  startingRent,
  sharingType,
}: WhatsAppInquiryParams): string | null {
  const formattedPhone = formatWhatsAppPhone(phone);
  if (!formattedPhone) return null;

  const name = propertyName ? propertyName.trim() : "your PG property";
  const rentStr =
    typeof startingRent === "number" && startingRent > 0
      ? ` (Starting ₹${startingRent.toLocaleString("en-IN")}/mo)`
      : "";
  const cityStr = city ? ` in ${city.trim()}` : "";
  const sharingStr = sharingType ? ` for ${sharingType.trim()}` : "";
  const codeStr = propertyCode ? ` [Code: ${propertyCode.trim()}]` : "";

  const text = `Hi! I found ${name}${codeStr}${cityStr} on Residoz. I'm interested in checking bed availability${sharingStr}${rentStr}. Could you please share more details or arrange an in-person visit? Thank you!`;

  return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(text)}`;
}

