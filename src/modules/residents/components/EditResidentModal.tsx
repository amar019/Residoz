import React from "react";
import { ChevronDown, Edit } from "lucide-react";
import { Modal } from "../../../components/common/Modal";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import type {
  PgResidentUser,
  UpdateProfileDTO,
} from "../../../types/management.types";

interface EditResidentModalProps {
  resident: PgResidentUser;
  formData: UpdateProfileDTO;
  setFormData: React.Dispatch<React.SetStateAction<UpdateProfileDTO>>;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  isSubmitting: boolean;
}

export const EditResidentModal: React.FC<EditResidentModalProps> = ({
  resident,
  formData,
  setFormData,
  onSubmit,
  onClose,
  isSubmitting,
}) => {
  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Edit Resident Profile"
      subtitle={formatPhoneDisplay(resident.mobile)}
      icon={Edit}
      maxWidth="max-w-lg"
      preventClose={isSubmitting}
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
                setFormData({ ...formData, firstName: e.target.value })
              }
              className="w-full h-10 px-3 rounded-xl bg-[#F8FAF8] border border-[#DCE5DF] text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] focus:bg-white transition"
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
                setFormData({ ...formData, lastName: e.target.value })
              }
              className="w-full h-10 px-3 rounded-xl bg-[#F8FAF8] border border-[#DCE5DF] text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] focus:bg-white transition"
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
                  setFormData({ ...formData, gender: e.target.value as any })
                }
                className="w-full h-10 appearance-none pl-3 pr-8 rounded-xl bg-[#F8FAF8] border border-[#DCE5DF] text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] focus:bg-white cursor-pointer transition"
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
                setFormData({ ...formData, dateOfBirth: e.target.value })
              }
              className="w-full h-10 px-3 rounded-xl bg-[#F8FAF8] border border-[#DCE5DF] text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] focus:bg-white transition"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-[#17251D]">
            Joining Date
          </label>
          <input
            type="date"
            value={formData.joiningDate || ""}
            onChange={(e) =>
              setFormData({ ...formData, joiningDate: e.target.value })
            }
            className="w-full h-10 px-3 rounded-xl bg-[#F8FAF8] border border-[#DCE5DF] text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] focus:bg-white transition"
          />
        </div>

        <div className="p-3.5 rounded-2xl bg-[#F8FAF8] border border-[#DCE5DF] space-y-2.5">
          <span className="text-[11px] font-bold text-[#17251D] block">
            Emergency Contact
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              placeholder="Name"
              value={formData.emergencyContact?.name || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  emergencyContact: {
                    ...formData.emergencyContact,
                    name: e.target.value,
                  },
                })
              }
              className="w-full h-9 px-3 rounded-xl bg-white border border-[#DCE5DF] text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:border-[#28513D]"
            />
            <input
              type="tel"
              placeholder="Phone"
              value={formData.emergencyContact?.phone || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  emergencyContact: {
                    ...formData.emergencyContact,
                    phone: e.target.value,
                  },
                })
              }
              className="w-full h-9 px-3 rounded-xl bg-white border border-[#DCE5DF] text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:border-[#28513D]"
            />
            <input
              type="text"
              placeholder="Relationship"
              value={formData.emergencyContact?.relationship || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  emergencyContact: {
                    ...formData.emergencyContact,
                    relationship: e.target.value,
                  },
                })
              }
              className="w-full h-9 px-3 rounded-xl bg-white border border-[#DCE5DF] text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:border-[#28513D]"
            />
          </div>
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
            {isSubmitting ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
