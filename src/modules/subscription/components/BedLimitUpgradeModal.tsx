import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BedDouble, ArrowRight, ShieldAlert, Sparkles, CheckCircle2 } from "lucide-react";
import type { BedLimitExceededDetails } from "../../../types/subscription.types";
import { Modal } from "../../../components/common/Modal";

interface BedLimitUpgradeModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  details?: BedLimitExceededDetails | null;
}

export const BedLimitUpgradeModal: React.FC<BedLimitUpgradeModalProps> = ({
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
  details: controlledDetails,
}) => {
  const navigate = useNavigate();
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const [internalDetails, setInternalDetails] = useState<BedLimitExceededDetails | null>(null);

  // Global event listener for 403 PLAN_BED_LIMIT_EXCEEDED
  useEffect(() => {
    const handleLimitExceeded = (e: CustomEvent<BedLimitExceededDetails>) => {
      setInternalDetails(e.detail);
      setInternalIsOpen(true);
    };

    window.addEventListener(
      "residoz:bed_limit_exceeded",
      handleLimitExceeded as EventListener,
    );
    return () => {
      window.removeEventListener(
        "residoz:bed_limit_exceeded",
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

  const currentBeds = details?.currentBeds ?? 25;
  const maxAllowedBeds = details?.maxAllowedBeds ?? 25;
  const recommendedPlan = details?.recommendedPlan;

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
      title="Bed Capacity Limit Reached"
      subtitle="Zero Data Loss • Upgrade your plan tier to add more beds"
      icon={BedDouble}
      maxWidth="max-w-lg"
      footer={modalFooter}
    >
      <div className="p-5 sm:p-6 space-y-4">
        {/* Zero Data Loss Banner */}
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-900 leading-relaxed">
            You have configured all <strong>{maxAllowedBeds}</strong> rentable beds allowed under your current tier.
            Your existing beds, resident stays, and rent invoices remain <strong>100% active and unblocked</strong>.
          </p>
        </div>

        {/* Capacity Meter */}
        <div className="bg-[#F5F1E8] p-4 rounded-2xl border border-[#D9DED7] space-y-2">
          <div className="flex justify-between items-center text-xs text-slate-600 font-medium">
            <span>Rentable Bed Allocation</span>
            <span className="font-bold text-slate-900">
              {currentBeds} / {maxAllowedBeds} Beds (100% capacity)
            </span>
          </div>
          <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
            <div className="bg-amber-500 h-full w-full rounded-full transition-all duration-300" />
          </div>
          <p className="text-[11px] text-slate-400">
            Rule 1: Rentable bed count engine counts all Available, Occupied, Reserved, and Maintenance beds.
          </p>
        </div>

        {/* Smart Recommended Upgrade Plan */}
        {recommendedPlan && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                <Sparkles size={12} className="text-[#28513D]" /> Recommended Upgrade
              </span>
              <span className="text-xs font-bold text-[#28513D] bg-white px-2 py-0.5 rounded-md border border-emerald-200">
                ₹{recommendedPlan.price}/month
              </span>
            </div>
            <h4 className="text-sm font-extrabold text-slate-900">{recommendedPlan.name}</h4>
            <p className="text-xs text-slate-600 flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-[#28513D] shrink-0" />
              <span>Expands your capacity up to <strong>{recommendedPlan.maxBeds} rentable beds</strong></span>
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
};
