import React, { useState, useEffect, useMemo } from "react";
import { BedDouble, Loader2, LayoutGrid } from "lucide-react";
import type { Room, Bed } from "../../../types/roomBed.types";
import { useCreateBedMutation } from "../../../Redux/services/residozApi";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";

interface CreateBedModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: Room | null;
  existingBeds?: Bed[];
  existingBedNumbers?: string[];
  defaultSectionId?: string;
  onSuccess: () => void;
}

export const CreateBedModal: React.FC<CreateBedModalProps> = ({
  isOpen,
  onClose,
  room,
  existingBeds = [],
  existingBedNumbers: providedBedNumbers,
  defaultSectionId,
  onSuccess,
}) => {
  const [bedNumber, setBedNumber] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createBed] = useCreateBedMutation();

  const existingBedNumbers = useMemo(
    () =>
      providedBedNumbers
        ? providedBedNumbers.map((s) => s.toLowerCase().trim())
        : existingBeds.map((b) => b.bedNumber.toLowerCase().trim()),
    [providedBedNumbers, existingBeds],
  );

  const sections = useMemo(
    () => (room && Array.isArray(room.sections) ? room.sections : []),
    [room],
  );
  const hasSections = sections.length > 0;

  const sectionMetaList = useMemo(() => {
    return sections.map((sec) => {
      const cap = sec.totalBeds ?? sec.sharingCount ?? 1;
      const fromExisting = existingBeds.filter((b) => b.sectionId === sec._id).length;
      const created =
        sec.createdBeds ??
        (fromExisting > 0
          ? fromExisting
          : Array.isArray(sec.beds)
            ? sec.beds.length
            : 0);
      return {
        ...sec,
        capacity: cap,
        created,
        isFull: created >= cap,
      };
    });
  }, [sections, existingBeds]);

  const roomCapacity = room
    ? hasSections
      ? (room.totalBeds ??
        sections.reduce((sum, s) => sum + (s.totalBeds ?? s.sharingCount ?? 0), 0))
      : Math.max(room.totalBeds ?? 0, room.sharingCount ?? 0, 1)
    : 1;
  const roomCreatedCount = room
    ? (room.createdBeds ?? existingBedNumbers.length)
    : 0;
  const isRoomFull = roomCreatedCount >= roomCapacity;
  const selectedSectionMeta = sectionMetaList.find((s) => s._id === sectionId) || null;

  useEffect(() => {
    if (isOpen && room) {
      // Propose next unused bed number e.g. "Bed 1", "Bed 2"
      let candidate = 1;
      while (existingBedNumbers.includes(`bed ${candidate}`) || existingBedNumbers.includes(`${candidate}`)) {
        candidate += 1;
      }
      setBedNumber(`Bed ${candidate}`);

      if (sectionMetaList.length > 0) {
        const preferred = defaultSectionId
          ? sectionMetaList.find((s) => s._id === defaultSectionId && !s.isFull)
          : undefined;
        const firstAvailable = sectionMetaList.find((s) => !s.isFull);
        setSectionId(preferred?._id || firstAvailable?._id || defaultSectionId || sectionMetaList[0]._id);
      } else {
        setSectionId("");
      }

      setFormError(null);
    }
  }, [isOpen, room, defaultSectionId, existingBedNumbers, sectionMetaList]);

  if (!isOpen || !room) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (isRoomFull) {
      setFormError(
        `Room bed limit reached (${roomCreatedCount}/${roomCapacity}). Increase room capacity before adding more beds.`,
      );
      return;
    }

    const trimmed = bedNumber.trim();
    if (!trimmed) {
      setFormError("Bed number is required.");
      return;
    }

    if (existingBedNumbers.includes(trimmed.toLowerCase())) {
      setFormError(`A bed named "${trimmed}" already exists in this room.`);
      return;
    }

    if (hasSections) {
      if (!sectionId) {
        setFormError("Please select a sharing section for this bed.");
        return;
      }
      if (selectedSectionMeta?.isFull) {
        setFormError(
          `Section "${selectedSectionMeta.name}" is already full (${selectedSectionMeta.created}/${selectedSectionMeta.capacity}).`,
        );
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const res = await createBed({
        roomId: room._id,
        bedNumber: trimmed,
        ...(hasSections ? { sectionId } : {}),
      }).unwrap();

      if (res.success) {
        showToastSuccess(`Bed "${res.data.bedNumber}" created in Room ${room.roomNumber}!`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to create bed.");
      }
    } catch (err: any) {
      const code =
        err?.data?.error?.code ||
        err?.data?.code ||
        err?.response?.data?.error?.code ||
        err?.response?.data?.code;
      if (code === "PLAN_BED_LIMIT_EXCEEDED") {
        onClose();
        return;
      }
      const msg = extractApiErrorMessage(err, "Failed to create bed");
      setFormError(msg);
      showErrorAlert("Bed Creation Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Bed to Room"
      subtitle={`Room ${room.roomNumber} (${room.roomType})`}
      icon={BedDouble}
      maxWidth="max-w-md"
      preventClose={isSubmitting}
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {formError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {formError}
          </div>
        )}

        {isRoomFull && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
            This room is already at maximum capacity ({roomCreatedCount}/{roomCapacity} beds). Edit the room to increase capacity before adding more beds.
          </div>
        )}

        {hasSections && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <LayoutGrid size={13} className="text-[#28513D]" />
              <span>
                Sharing Section <span className="text-rose-500">*</span>
              </span>
            </label>
            <select
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white cursor-pointer"
            >
              {sectionMetaList.map((sec) => (
                <option key={sec._id} value={sec._id} disabled={sec.isFull}>
                  {sec.name} ({sec.created}/{sec.capacity} beds){sec.isFull ? " — Full" : ""}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">
            Bed Number / Identifier <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            placeholder="e.g. Bed 1, Bed A, B-1"
            value={bedNumber}
            onChange={(e) => setBedNumber(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white"
          />
        </div>

        {/* Room info note */}
        <div className="p-3 rounded-xl bg-[#F5F1E8] border border-[#D9DED7] text-[11px] text-slate-600 space-y-1">
          <div className="flex justify-between">
            <span className="font-semibold">Room Bed Capacity (totalBeds):</span>
            <span className="font-bold text-[#17251D]">{roomCapacity} beds</span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold">Created Beds in Room:</span>
            <span className="font-bold text-[#17251D]">
              {roomCreatedCount} / {roomCapacity} beds
            </span>
          </div>
          {hasSections && selectedSectionMeta && (
            <div className="flex justify-between pt-1 border-t border-[#D9DED7]">
              <span className="font-semibold">Section ({selectedSectionMeta.name}):</span>
              <span className="font-bold text-[#28513D]">
                {selectedSectionMeta.created} / {selectedSectionMeta.capacity} beds
              </span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#D9DED7]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2.5 rounded-xl border border-[#D9DED7] text-xs font-semibold text-slate-700 hover:bg-[#F5F1E8] transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || isRoomFull || Boolean(hasSections && selectedSectionMeta?.isFull)}
            className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Adding...</span>
              </>
            ) : (
              <span>Add Bed</span>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
