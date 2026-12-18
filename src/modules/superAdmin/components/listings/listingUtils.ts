import type { Listing } from "../../../../types/listing.types";
import { formatPhoneDisplay } from "../../../../utils/phoneUtils";

/**
 * Resolve the primary contact mobile number across backend listing shapes.
 */
export const getListingMobile = (listing?: Listing | null): string => {
  if (!listing) return "";
  return formatPhoneDisplay(
    listing.contactMobile ||
    listing.mobileNumber ||
    listing.mobile ||
    listing.phone ||
    listing.contact?.contactMobile ||
    listing.contact?.mobile ||
    listing.contact?.phone ||
    ""
  );
};
