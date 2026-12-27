import React, { useState } from "react";
import {
  BedDouble,
  Check,
  CheckCircle,
  Copy,
  Eye,
  EyeOff,
  Sparkles,
} from "lucide-react";
import { Modal } from "../../../components/common/Modal";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import { showToastSuccess } from "../../../lib/sweetalert";

export interface ResidentCredentialsInfo {
  name: string;
  mobile: string;
  plainPassword: string;
  whatsAppShareLink?: string;
  userId?: string;
  propertyName?: string;
}

interface ResidentCredentialsModalProps {
  credentials: ResidentCredentialsInfo;
  onClose: () => void;
  onAssignBedNow: () => void;
}

export const ResidentCredentialsModal: React.FC<
  ResidentCredentialsModalProps
> = ({ credentials, onClose, onAssignBedNow }) => {
  const [isCopiedCreds, setIsCopiedCreds] = useState(false);
  const [showCreatedPassword, setShowCreatedPassword] = useState(true);

  const handleCopyCreatedPassword = async () => {
    if (!credentials.plainPassword) return;
    try {
      await navigator.clipboard.writeText(credentials.plainPassword);
      setIsCopiedCreds(true);
      showToastSuccess("Copied!", "Password copied to clipboard");
      setTimeout(() => setIsCopiedCreds(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleShareWhatsApp = () => {
    if (credentials.whatsAppShareLink) {
      window.open(
        credentials.whatsAppShareLink,
        "_blank",
        "noopener,noreferrer",
      );
      return;
    }

    const rawMobile = credentials.mobile.replace(/\D/g, "");
    const pgLabel = credentials.propertyName?.trim() || "your PG";
    const message = `*Welcome to ${pgLabel}!*\n\nYour Residoz account has been created. Use the details below to log in:\n\n*Mobile:* ${formatPhoneDisplay(
      credentials.mobile,
    )}\n*Password:* ${credentials.plainPassword}\n\nPlease change your password after your first login.\n\n- Powered by *Residoz*`;

    window.open(
      `https://wa.me/${rawMobile}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Resident Onboarded!"
      subtitle="Account credentials ready to share with resident."
      icon={CheckCircle}
      maxWidth="max-w-md"
    >
      <div className="p-5 space-y-4">
        {/* Credential summary */}
        <div className="p-4 rounded-2xl bg-[#F8FAF8] border border-[#DCE5DF] space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#5C6B62] font-medium">Resident</span>
            <span className="font-bold text-[#17251D]">{credentials.name}</span>
          </div>
          {credentials.propertyName && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6B62] font-medium">Property</span>
              <span className="font-semibold text-[#17251D]">
                {credentials.propertyName}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#5C6B62] font-medium">Mobile Number</span>
            <span className="font-bold font-mono text-[#17251D]">
              {formatPhoneDisplay(credentials.mobile)}
            </span>
          </div>

          <div className="pt-2.5 border-t border-[#E5ECE7] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#5C6B62]">
                Generated Password
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowCreatedPassword((prev) => !prev)}
                  className="p-1 rounded text-slate-400 hover:text-slate-600 cursor-pointer"
                  title={
                    showCreatedPassword ? "Hide password" : "Show password"
                  }
                >
                  {showCreatedPassword ? (
                    <EyeOff size={13} />
                  ) : (
                    <Eye size={13} />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCopyCreatedPassword}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${
                    isCopiedCreds
                      ? "bg-[#EEF5F0] text-[#164E35]"
                      : "bg-white text-[#28513D] border border-[#DCE5DF] hover:bg-[#F4F7F5]"
                  }`}
                >
                  {isCopiedCreds ? (
                    <>
                      <Check size={11} strokeWidth={3} />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={11} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="px-3 py-2 rounded-xl bg-white border border-[#DCE5DF] font-mono text-sm font-bold text-[#17251D] tracking-wider flex items-center justify-between select-all">
              <span>
                {showCreatedPassword
                  ? credentials.plainPassword
                  : "••••••••••••"}
              </span>
            </div>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#F2FBF5] border border-[#CBEAD6] text-[11px] text-[#1E6042] flex items-start gap-2">
          <Sparkles size={14} className="text-[#164E35] shrink-0 mt-0.5" />
          <span>
            Click below to send login credentials and welcome instructions
            directly via WhatsApp.
          </span>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="w-full h-10 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.711 1.457h.004c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
            </svg>
            <span>Share Credentials on WhatsApp</span>
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-9 rounded-xl bg-white hover:bg-[#F4F7F5] text-[#17251D] text-xs font-semibold transition cursor-pointer border border-[#DCE5DF]"
            >
              Done
            </button>
            <button
              type="button"
              onClick={onAssignBedNow}
              className="flex-1 h-9 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <BedDouble size={14} />
              <span>Assign Bed Now</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
