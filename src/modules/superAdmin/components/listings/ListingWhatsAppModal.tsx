import React from "react";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { Modal } from "../../../../components/common/Modal";
import { WhatsAppIcon } from "../../../../components/common/WhatsAppIcon";
import { openWhatsAppShareLink } from "../../../../utils/whatsappShare";

interface ListingWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  listingTitle: string;
  whatsAppShareLink: string | null;
}

/**
 * Post-approval dialog prompting the Super Admin to notify the listing creator
 * on WhatsApp with the pre-filled approval message and public listing link.
 */
export const ListingWhatsAppModal: React.FC<ListingWhatsAppModalProps> = ({
  isOpen,
  onClose,
  listingTitle,
  whatsAppShareLink,
}) => {
  if (!isOpen) return null;

  const handleSendOnWhatsApp = () => {
    if (openWhatsAppShareLink(whatsAppShareLink)) {
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="max-w-md"
      title={
        <div className="flex items-center gap-2.5 text-[#17251D]">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200 shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#17251D]">
              Listing Approved
            </h3>
            <p className="text-xs text-slate-500 font-normal">
              Notify the PG owner on WhatsApp
            </p>
          </div>
        </div>
      }
    >
      <div className="p-5 sm:p-6 space-y-5 font-sans text-xs">
        <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-1.5">
          <p className="text-slate-700 leading-relaxed">
            <strong className="text-[#17251D]">{listingTitle}</strong> has been
            approved and is now live on the public Residoz directory.
          </p>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Send the pre-filled WhatsApp notification with the public listing
            link and Residoz onboarding contact directly to the listing creator.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#D9DED7] text-slate-700 hover:bg-slate-50 font-bold text-xs transition-all cursor-pointer"
          >
            Close
          </button>

          {whatsAppShareLink && (
            <button
              type="button"
              onClick={handleSendOnWhatsApp}
              className="px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#1FB858] text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-[#25D366]/25 transition-all cursor-pointer"
            >
              <WhatsAppIcon size={15} />
              <span>Send on WhatsApp</span>
              <ExternalLink size={12} className="opacity-85" />
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};
