import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, ArrowRight, ShieldAlert } from "lucide-react";
import type { PropertyLimitExceededDetails } from "../../../types/subscription.types";
import { Modal } from "../../../components/common/Modal";

interface PropertyLimitUpgradeModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  details?: PropertyLimitExceededDetails | null;
}

export const PropertyLimitUpgradeModal: React.FC<PropertyLimitUpgradeModalProps> = ({
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
  details: controlledDetails,
}) => {
  const navigate = useNavigate();
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const [internalDetails, setInternalDetails] = useState<PropertyLimitExceededDetails | null>(null);

  // Global event listener for 403 PLAN_PROPERTY_LIMIT_EXCEEDED
  useEffect(() => {
    const handleLimitExceeded = (e: CustomEvent<PropertyLimitExceededDetails>) => {
      setInternalDetails(e.detail);
      setInternalIsOpen(true);
    };

    window.addEventListener(
      "residoz:property_limit_exceeded",
      handleLimitExceeded as EventListener,
    );
    return () => {
      window.removeEventListener(
        "residoz:property_limit_exceeded",
        handleLimitExceeded as EventListener,
      );
    };
  }, []);

  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const details = controlledDetails !== undefined ? controlledDetails : internalDetails;

  const handleClose = () => {
    if (controlledOnClose) {
      controlledOnClose();
    } else {
      setInternalIsOpen(false);
    }
  };

  const handleUpgrade = () => {
    handleClose();
    navigate("/subscription");
  };

  if (!isOpen) return null;

  const currentProperties = details?.currentProperties ?? 1;
  const maxAllowedProperties = details?.maxAllowedProperties ?? 1;

  const modalFooter = (
    <div className="flex items-center justify-end gap-3 w-full">
      <button
        type="button"
        onClick={handleClose}
        className="px-4 py-2.5 rounded-xl border border-[#D9DED7] text-slate-700 text-xs font-semibold hover:bg-[#F5F1E8] transition cursor-pointer"
      >
        Stay on Current Plan
      </button>
      <button
        type="button"
        onClick={handleUpgrade}
        className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 flex items-center gap-1.5 transition cursor-pointer"
      >
        <span>View Plans & Upgrade</span>
        <ArrowRight size={14} />
      </button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Property Capacity Limit Reached"
      subtitle="Zero Data Loss • Upgrade your plan tier to add more properties"
      icon={Building2}
      maxWidth="max-w-lg"
      footer={modalFooter}
    >
      <div className="p-5 sm:p-6 space-y-4">
        {/* Zero Data Loss Banner */}
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-900 leading-relaxed">
            Your organization has reached the limit of <strong>{maxAllowedProperties}</strong> active properties under your current subscription tier.
            Existing properties, rooms, and beds remain <strong>100% active and accessible</strong>.
          </p>
        </div>

        {/* Capacity Details Card */}
        <div className="bg-[#F5F1E8] p-4 rounded-2xl border border-[#D9DED7] space-y-2">
          <div className="flex justify-between items-center text-xs text-slate-600 font-medium">
            <span>Active Property Quota (Rule 3)</span>
            <span className="font-bold text-slate-900">
              {currentProperties} of {maxAllowedProperties} allowed
            </span>
          </div>
          <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
            <div className="bg-amber-500 h-full w-full rounded-full transition-all duration-300" />
          </div>
          <p className="text-[11px] text-slate-400">
            Multi-property management requires an upgraded tier (e.g. Growth or Enterprise).
          </p>
        </div>
      </div>
    </Modal>
  );
};
