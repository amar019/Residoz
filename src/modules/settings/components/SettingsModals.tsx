import React from "react";
import { Building2, Edit3 } from "lucide-react";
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
  "w-full h-11 sm:h-10 px-3 rounded-xl bg-slate-50/80 border border-[#D9DED7] text-sm sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#28513D] focus:bg-white transition";

const SUB_INPUT_CLASS =
  "w-full h-10 sm:h-9 px-3 rounded-xl bg-white border border-[#D9DED7] text-sm sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#28513D] transition";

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
      <form onSubmit={onSubmit} className="p-4 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-700">First Name</label>
            <input
              type="text"
              required
              value={formData.firstName || ""}
              onChange={(e) => onChange({ ...formData, firstName: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-700">Last Name</label>
            <input
              type="text"
              required
              value={formData.lastName || ""}
              onChange={(e) => onChange({ ...formData, lastName: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-700">Gender</label>
            <select
              value={formData.gender || "MALE"}
              onChange={(e) => onChange({ ...formData, gender: e.target.value as Gender })}
              className={INPUT_CLASS}
            >
              <option value="MALE">MALE</option>
              <option value="FEMALE">FEMALE</option>
              <option value="OTHER">OTHER</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-700">Date of Birth</label>
            <input
              type="date"
              value={formData.dateOfBirth || ""}
              onChange={(e) => onChange({ ...formData, dateOfBirth: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {/* Address Fields */}
        <div className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-2.5">
          <span className="text-[11px] font-bold text-slate-700 block">Address Details</span>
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
        <div className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-2.5">
          <span className="text-[11px] font-bold text-slate-700 block">Emergency Contact</span>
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

        {/* Profile Photo URL */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-700">
            Profile Photo URL (optional)
          </label>
          <input
            type="url"
            placeholder="https://example.com/photo.jpg"
            value={formData.profilePhoto || ""}
            onChange={(e) => onChange({ ...formData, profilePhoto: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 sm:h-10 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold transition cursor-pointer border border-[#D9DED7]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isUpdating}
            className="flex-1 h-11 sm:h-10 rounded-xl bg-[#28513D] hover:bg-[#19382A] disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-[#28513D]/20 transition cursor-pointer flex items-center justify-center gap-1.5"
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
      title="Update PG Details"
      subtitle="Update organization contact details"
      icon={Building2}
      maxWidth="max-w-md"
      preventClose={isSubmitting}
    >
      <form onSubmit={onSubmit} className="p-4 sm:p-6 space-y-4">
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-700">PG Tenant Name</label>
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
          <label className="text-[11px] font-semibold text-slate-700">Contact Phone Number</label>
          <input
            type="tel"
            required
            placeholder="+919876543210"
            value={formData.contactMobile || ""}
            onChange={(e) => onChange({ ...formData, contactMobile: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 sm:h-10 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold transition cursor-pointer border border-[#D9DED7]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 h-11 sm:h-10 rounded-xl bg-[#28513D] hover:bg-[#19382A] disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-[#28513D]/20 transition cursor-pointer"
          >
            {isSubmitting ? "Updating..." : "Save PG Details"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
