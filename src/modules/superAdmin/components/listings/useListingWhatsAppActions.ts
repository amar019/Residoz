import { useState } from "react";
import {
  useApproveListingMutation,
  useLazyGetListingWhatsAppShareQuery,
} from "../../../../Redux/services/residozApi";
import {
  showConfirmDialog,
  showToastError,
  showToastSuccess,
} from "../../../../lib/sweetalert";
import { extractApiErrorMessage } from "../../../../utils/apiErrorHandler";
import { openWhatsAppShareLink } from "../../../../utils/whatsappShare";
import type { Listing } from "../../../../types/listing.types";

interface WhatsAppPromptState {
  isOpen: boolean;
  listingTitle: string;
  whatsAppShareLink: string | null;
}

/**
 * Shared hook encapsulating PG listing approval (with post-approval WhatsApp
 * prompt) and on-demand WhatsApp sharing for already-approved listings.
 */
export const useListingWhatsAppActions = () => {
  const [approveListing, { isLoading: isApproving }] = useApproveListingMutation();
  const [triggerGetWhatsAppShare] = useLazyGetListingWhatsAppShareQuery();
  const [notifyingListingId, setNotifyingListingId] = useState<string | null>(null);
  const [whatsAppPromptState, setWhatsAppPromptState] = useState<WhatsAppPromptState>({
    isOpen: false,
    listingTitle: "",
    whatsAppShareLink: null,
  });

  const closeWhatsAppPrompt = () => {
    setWhatsAppPromptState((prev) => ({ ...prev, isOpen: false }));
  };

  const approveWithWhatsAppPrompt = async ({
    listingId,
    listingTitle,
    confirmText,
    onApproved,
  }: {
    listingId: string;
    listingTitle: string;
    confirmText: string;
    onApproved?: (approvedListing?: Listing) => void;
  }) => {
    const confirmed = await showConfirmDialog({
      title: "Approve Public PG Listing?",
      text: confirmText,
      confirmButtonText: "Yes, approve",
      isDestructive: false,
    });

    if (!confirmed) return;

    try {
      const res = await approveListing(listingId).unwrap();
      const approvedListing = res?.data?.listing;
      const whatsAppShareLink = res?.data?.whatsAppShareLink || null;
      const resolvedTitle =
        approvedListing?.pgName || approvedListing?.name || listingTitle;

      showToastSuccess("Listing Approved", `"${resolvedTitle}" has been approved.`);
      onApproved?.(approvedListing);

      if (whatsAppShareLink) {
        setWhatsAppPromptState({
          isOpen: true,
          listingTitle: resolvedTitle,
          whatsAppShareLink,
        });
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to approve listing");
      showToastError("Approval Failed", msg);
    }
  };

  const notifyOwnerOnWhatsApp = async (listingId: string) => {
    if (!listingId || notifyingListingId === listingId) return;
    setNotifyingListingId(listingId);
    try {
      const res = await triggerGetWhatsAppShare(listingId, false).unwrap();
      openWhatsAppShareLink(res?.data?.whatsAppShareLink);
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(
        err,
        "Failed to generate WhatsApp share link"
      );
      showToastError("WhatsApp Share Failed", msg);
    } finally {
      setNotifyingListingId((prev) => (prev === listingId ? null : prev));
    }
  };

  return {
    isApproving,
    notifyingListingId,
    whatsAppPromptState,
    closeWhatsAppPrompt,
    approveWithWhatsAppPrompt,
    notifyOwnerOnWhatsApp,
  };
};
