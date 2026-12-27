import React from "react";
import { Building2, ChevronDown, Edit3 } from "lucide-react";
import { Modal } from "../../../components/common/Modal";
import type {
  Gender,
  UpdatePgTenantDTO,
  UpdateProfileDTO,
} from "../../../types/management.types";

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  isUpdating: boolean;
  formData: UpdateProfileDTO;
  onChange: React.Dispatch<React.SetStateAction<UpdateProfileDTO>>;
  onSubmit: (e: React.FormEvent) => void;
}

const INPUT_CLASS =
  "w-full h-10 px-3 rounded-xl bg-[#F8FAF8] border border-[#DCE5DF] text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] focus:bg-white transition";

const SUB_INPUT_CLASS =
  "w-full h-9 px-3 rounded-xl bg-white border border-[#DCE5DF] text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition";

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  isUpdating,
  formData,
  onChange,
  onSubmit,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Update Admin Profile"
      subtitle="Edit your personal and contact details"
      icon={Edit3}
      maxWidth="max-w-lg"
      preventClose={isUpdating}
    >
      <form onSubmit={onSubmit} className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#17251D]">
              First Name
            </label>
            <input
              type="text"
              required
              value={formData.firstName || ""}
              onChange={(e) =>
                onChange({ ...formData, firstName: e.target.value })
              }
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#17251D]">
              Last Name
            </label>
            <input
              type="text"
              required
              value={formData.lastName || ""}
              onChange={(e) =>
                onChange({ ...formData, lastName: e.target.value })
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#17251D]">
              Gender
            </label>
            <div className="relative">
              <select
                value={formData.gender || "MALE"}
                onChange={(e) =>
                  onChange({ ...formData, gender: e.target.value as Gender })
                }
                className={`${INPUT_CLASS} appearance-none pr-8 cursor-pointer`}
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
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#17251D]">
              Date of Birth
            </label>
            <input
              type="date"
              value={formData.dateOfBirth || ""}
              onChange={(e) =>
                onChange({ ...formData, dateOfBirth: e.target.value })
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {/* Address Details */}
        <div className="p-3.5 rounded-2xl bg-[#F8FAF8] border border-[#E5ECE7] space-y-2.5">
          <span className="text-[11px] font-bold text-[#17251D] block">
            Address Details
          </span>
          <input
            type="text"
            placeholder="Street"
            value={formData.address?.street || ""}
            onChange={(e) =>
              onChange({
                ...formData,
                address: { ...formData.address, street: e.target.value },
              })
            }
            className={SUB_INPUT_CLASS}
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <input
              type="text"
              placeholder="City"
              value={formData.address?.city || ""}
              onChange={(e) =>
                onChange({
                  ...formData,
                  address: { ...formData.address, city: e.target.value },
                })
              }
              className={SUB_INPUT_CLASS}
            />
            <input
              type="text"
              placeholder="State"
              value={formData.address?.state || ""}
              onChange={(e) =>
                onChange({
                  ...formData,
                  address: { ...formData.address, state: e.target.value },
                })
              }
              className={SUB_INPUT_CLASS}
            />
            <input
              type="text"
              placeholder="Zip Code"
              value={formData.address?.zipCode || ""}
              onChange={(e) =>
                onChange({
                  ...formData,
                  address: { ...formData.address, zipCode: e.target.value },
                })
              }
              className={`${SUB_INPUT_CLASS} col-span-2 sm:col-span-1`}
            />
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="p-3.5 rounded-2xl bg-[#F8FAF8] border border-[#E5ECE7] space-y-2.5">
          <span className="text-[11px] font-bold text-[#17251D] block">
            Emergency Contact
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <input
              type="text"
              placeholder="Contact Name"
              value={formData.emergencyContact?.name || ""}
              onChange={(e) =>
                onChange({
                  ...formData,
                  emergencyContact: {
                    ...formData.emergencyContact,
                    name: e.target.value,
                  },
                })
              }
              className={`${SUB_INPUT_CLASS} col-span-2 sm:col-span-1`}
            />
            <input
              type="tel"
              placeholder="Phone"
              value={formData.emergencyContact?.phone || ""}
              onChange={(e) =>
                onChange({
                  ...formData,
                  emergencyContact: {
                    ...formData.emergencyContact,
                    phone: e.target.value,
                  },
                })
              }
              className={SUB_INPUT_CLASS}
            />
            <input
              type="text"
              placeholder="Relationship"
              value={formData.emergencyContact?.relationship || ""}
              onChange={(e) =>
                onChange({
                  ...formData,
                  emergencyContact: {
                    ...formData.emergencyContact,
                    relationship: e.target.value,
                  },
                })
              }
              className={SUB_INPUT_CLASS}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-[#17251D]">
            Profile Photo URL (optional)
          </label>
          <input
            type="url"
            placeholder="https://example.com/photo.jpg"
            value={formData.profilePhoto || ""}
            onChange={(e) =>
              onChange({ ...formData, profilePhoto: e.target.value })
            }
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EDF1EE]">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl bg-white hover:bg-[#F4F7F5] text-[#17251D] text-xs font-semibold transition cursor-pointer border border-[#DCE5DF]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isUpdating}
            className="h-9 px-4.5 rounded-xl bg-[#164E35] hover:bg-[#103A27] disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            {isUpdating ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

interface EditPgModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSubmitting: boolean;
  formData: UpdatePgTenantDTO;
  onChange: React.Dispatch<React.SetStateAction<UpdatePgTenantDTO>>;
  onSubmit: (e: React.FormEvent) => void;
}

export const EditPgModal: React.FC<EditPgModalProps> = ({
  isOpen,
  onClose,
  isSubmitting,
  formData,
  onChange,
  onSubmit,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Organization"
      subtitle="Update organization name and contact details"
      icon={Building2}
      maxWidth="max-w-md"
      preventClose={isSubmitting}
    >
      <form onSubmit={onSubmit} className="p-5 space-y-4">
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-[#17251D]">
            Organization Name
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Alpha PG - Premium Branch"
            value={formData.name || ""}
            onChange={(e) => onChange({ ...formData, name: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-[#17251D]">
            Contact Phone Number
          </label>
          <input
            type="tel"
            required
            placeholder="9876543210"
            value={formData.contactMobile || ""}
            onChange={(e) =>
              onChange({ ...formData, contactMobile: e.target.value })
            }
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EDF1EE]">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl bg-white hover:bg-[#F4F7F5] text-[#17251D] text-xs font-semibold transition cursor-pointer border border-[#DCE5DF]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-9 px-4.5 rounded-xl bg-[#164E35] hover:bg-[#103A27] disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            {isSubmitting ? "Updating..." : "Save Changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
