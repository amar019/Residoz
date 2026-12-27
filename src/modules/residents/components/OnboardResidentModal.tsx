import React from "react";
import { AlertCircle, ChevronDown, Sparkles, UserPlus } from "lucide-react";
import { Modal } from "../../../components/common/Modal";
import { getPropertyCode } from "../../properties/propertyUtils";
import type { Property } from "../../../types/property.types";
import type { CreatePgUserDTO } from "../../../types/management.types";

interface OnboardResidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  formData: CreatePgUserDTO;
  setFormData: React.Dispatch<React.SetStateAction<CreatePgUserDTO>>;
  formErrors: { mobile?: string };
  clearMobileError: () => void;
  properties: Property[];
  isSubmitting: boolean;
  error: string | null;
}

export const OnboardResidentModal: React.FC<OnboardResidentModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  formData,
  setFormData,
  formErrors,
  clearMobileError,
  properties,
  isSubmitting,
  error,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Onboard New Resident"
      subtitle="Add a resident and generate their login details automatically."
      icon={UserPlus}
      maxWidth="max-w-lg"
      maxHeight="calc(100vh - 24px)"
      preventClose={isSubmitting}
    >
      <form onSubmit={onSubmit} className="p-5 space-y-4">
        {error && (
          <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1 text-[11px] leading-snug">
              <strong className="font-semibold text-rose-900 mr-1">
                {error.includes("occupying a bed") ||
                error.includes("RESIDENT_CURRENTLY_OCCUPIED")
                  ? "Resident Occupied Elsewhere:"
                  : "Could not onboard:"}
              </strong>
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Basic Details */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#17251D] block">
                First Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Rahul"
                value={formData.firstName}
                onChange={(e) =>
                  setFormData({ ...formData, firstName: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl bg-white border border-[#DCE5DF] text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#17251D] block">
                Last Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Sharma"
                value={formData.lastName}
                onChange={(e) =>
                  setFormData({ ...formData, lastName: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl bg-white border border-[#DCE5DF] text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-8 space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#17251D]">
                  Mobile Number <span className="text-rose-500">*</span>
                </label>
                <span
                  className={`text-[10.5px] font-mono ${
                    formData.mobile.length === 10
                      ? "text-[#164E35] font-bold"
                      : "text-slate-400"
                  }`}
                >
                  {formData.mobile.length}/10
                </span>
              </div>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs font-semibold text-slate-400 select-none">
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={10}
                  required
                  placeholder="9876543210"
                  value={formData.mobile}
                  onChange={(e) => {
                    const numeric = e.target.value.replace(/\D/g, "");
                    const digits =
                      numeric.length > 10 && numeric.startsWith("91")
                        ? numeric.slice(2, 12)
                        : numeric.slice(0, 10);
                    setFormData({ ...formData, mobile: digits });
                    if (formErrors.mobile) clearMobileError();
                  }}
                  className={`w-full h-10 pl-10 pr-3 rounded-xl bg-white border text-xs text-[#17251D] placeholder:text-slate-400 font-mono tabular-nums focus:outline-none focus:ring-2 transition ${
                    formErrors.mobile
                      ? "border-rose-400 focus:ring-rose-100 focus:border-rose-500"
                      : "border-[#DCE5DF] focus:ring-[#28513D]/15 focus:border-[#28513D]"
                  }`}
                />
              </div>
              {formErrors.mobile && (
                <p className="text-[10.5px] font-medium text-rose-600 flex items-center gap-1">
                  <AlertCircle size={11} className="shrink-0" />
                  <span>{formErrors.mobile}</span>
                </p>
              )}
            </div>

            <div className="sm:col-span-4 space-y-1">
              <label className="text-xs font-semibold text-[#17251D] block">
                Gender
              </label>
              <div className="relative">
                <select
                  value={formData.gender}
                  onChange={(e) =>
                    setFormData({ ...formData, gender: e.target.value as any })
                  }
                  className="w-full h-10 appearance-none pl-3 pr-8 rounded-xl bg-white border border-[#DCE5DF] text-xs font-medium text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
                <ChevronDown
                  size={14}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Optional Details */}
        <div className="pt-3.5 border-t border-[#EDF1EE] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B62]">
              Additional Details
            </span>
            <span className="text-[10.5px] text-slate-400">Optional</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#17251D] block">
                Date of Birth
              </label>
              <input
                type="date"
                value={formData.dateOfBirth || ""}
                onChange={(e) =>
                  setFormData({ ...formData, dateOfBirth: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl bg-[#F8FAF8] focus:bg-white border border-[#DCE5DF] text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#17251D] block">
                Joining Date
              </label>
              <input
                type="date"
                value={formData.joiningDate || ""}
                onChange={(e) =>
                  setFormData({ ...formData, joiningDate: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl bg-[#F8FAF8] focus:bg-white border border-[#DCE5DF] text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#17251D] block">
              Pre-assign Property
            </label>
            <div className="relative">
              <select
                value={formData.propertyCode || ""}
                onChange={(e) =>
                  setFormData({ ...formData, propertyCode: e.target.value })
                }
                className="w-full h-10 appearance-none pl-3 pr-8 rounded-xl bg-[#F8FAF8] focus:bg-white border border-[#DCE5DF] text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
              >
                <option value="">None (Assign later)</option>
                {properties.map((prop) => {
                  const code = getPropertyCode(prop);
                  return (
                    <option key={prop._id || code} value={code}>
                      {prop.name} ({code})
                    </option>
                  );
                })}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
              />
            </div>
          </div>
        </div>

        <p className="px-3 py-2 rounded-xl bg-[#F8FAF8] border border-[#DCE5DF] text-[11px] text-[#5C6B62] flex items-center gap-2">
          <Sparkles size={13} className="text-[#164E35] shrink-0" />
          <span>
            A login password and WhatsApp invite link are created automatically.
          </span>
        </p>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EDF1EE]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-9 px-4 rounded-xl bg-white hover:bg-[#F4F7F5] text-[#17251D] text-xs font-semibold transition cursor-pointer border border-[#DCE5DF] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-9 px-4.5 rounded-xl bg-[#164E35] hover:bg-[#103A27] disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <UserPlus size={14} />
            <span>{isSubmitting ? "Onboarding..." : "Onboard Resident"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
