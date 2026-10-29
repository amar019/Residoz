import React from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import type { Property } from "../../../types/property.types";
import { Modal } from "../../../components/common/Modal";

interface DeletePropertyModalProps {
  isOpen: boolean;
  property: Property | null;
  onClose: () => void;
  onConfirmDelete: (propertyId: string) => Promise<boolean>;
  isSubmitting: boolean;
}

export const DeletePropertyModal: React.FC<DeletePropertyModalProps> = ({
  isOpen,
  property,
  onClose,
  onConfirmDelete,
  isSubmitting,
}) => {
  if (!isOpen || !property) return null;

  const handleDelete = async () => {
    const success = await onConfirmDelete(property._id);
    if (success) {
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Delete Property"
      subtitle="Permanent removal of property records"
      icon={Trash2}
      maxWidth="max-w-md"
      preventClose={isSubmitting}
    >
      <div className="p-6 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-xs">
          <Trash2 size={26} />
        </div>

        <div className="space-y-1">
          <h3 className="text-base font-bold text-[#111827]">
            Delete "{property.name}"?
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Are you sure you want to permanently delete this property and its associated records?
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-700 text-xs text-left flex items-start gap-2">
          <AlertTriangle size={16} className="shrink-0 mt-0.5 text-rose-600" />
          <span className="text-[11px] leading-relaxed">
            This action will permanently delete all associated room allocations, resident assignments,
            and clean up hosted photos. This action cannot be reversed.
          </span>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E8E0D8]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1 h-10 rounded-xl border border-[#E8E0D8] text-slate-700 hover:bg-[#FAF7F2] text-xs font-semibold transition cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleDelete}
            disabled={isSubmitting}
            className="flex-1 h-10 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-rose-600/20 transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 size={14} />
                <span>Yes, Delete</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default DeletePropertyModal;
