/**
 * Strips any leading "+91" country code prefix (and optional separator) for clean UI display.
 */
export const formatPhoneDisplay = (phone?: string | null): string => {
  if (!phone) return "";
  return phone.trim().replace(/^\+91[\s-]*/, "");
};
