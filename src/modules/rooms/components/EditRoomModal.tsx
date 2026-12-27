import React, { useState, useEffect, useMemo } from "react";
import {
  DoorOpen,
  Loader2,
  Check,
  AlertTriangle,
  Building as BuildingIcon,
  Layers,
  Plus,
  Trash2,
  LayoutGrid,
} from "lucide-react";
import type { Room, Building, Floor, RoomSectionInput } from "../../../types/roomBed.types";
import { COMMON_ROOM_TYPES, COMMON_AMENITIES } from "../../../types/roomBed.types";
import { updateRoomAPI } from "../roomsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";

interface EditSectionDraft {
  localId: string;
  _id?: string;
  name: string;
  sharingCount: number;
  existingBedsCount: number;
}

interface EditRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: Room | null;
  buildings?: Building[];
  floors?: Floor[];
  onSuccess: () => void;
}

export const EditRoomModal: React.FC<EditRoomModalProps> = ({
  isOpen,
  onClose,
  room,
  buildings = [],
  floors = [],
  onSuccess,
}) => {
  const [buildingId, setBuildingId] = useState("");
  const [floorId, setFloorId] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [roomType, setRoomType] = useState<string>("DOUBLE");
  const [sharingCount, setSharingCount] = useState<number>(2);
  const [totalBeds, setTotalBeds] = useState<number>(2);
  const [useSections, setUseSections] = useState<boolean>(false);
  const [sections, setSections] = useState<EditSectionDraft[]>([]);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [customAmenity, setCustomAmenity] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Available floors filtered by building
  const filteredFloors = floors.filter((f) => {
    if (!buildingId) return true;
    const bId = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
    return bId === buildingId;
  });

  useEffect(() => {
    if (isOpen && room) {
      const bId =
        typeof room.buildingId === "object"
          ? room.buildingId._id
          : room.buildingId || (buildings.length > 0 ? buildings[0]._id : "");
      const fId =
        typeof room.floorId === "object"
          ? room.floorId._id
          : room.floorId || (floors.length > 0 ? floors[0]._id : "");

      setBuildingId(bId);
      setFloorId(fId);
      setRoomNumber(room.roomNumber || "");
      setRoomType(room.roomType || "DOUBLE");
      setSharingCount(room.sharingCount || 2);
      setTotalBeds(room.totalBeds ?? room.sharingCount ?? 2);

      const initialSections: EditSectionDraft[] = Array.isArray(room.sections)
        ? room.sections.map((sec, idx) => ({
            localId: sec._id || `existing-${idx}`,
            _id: sec._id,
            name: sec.name || "",
            sharingCount: sec.sharingCount || sec.totalBeds || 1,
            existingBedsCount:
              sec.createdBeds ?? (Array.isArray(sec.beds) ? sec.beds.length : 0),
          }))
        : [];
      setSections(initialSections);
      setUseSections(initialSections.length > 0 || room.roomType === "MIXED_SHARING");
      setSelectedAmenities(Array.isArray(room.amenities) ? room.amenities : []);
      setFormError(null);
    }
  }, [isOpen, room, buildings, floors]);

  const existingRoomBedsCount = useMemo(() => {
    if (!room) return 0;
    return room.createdBeds ?? (Array.isArray(room.beds) ? room.beds.length : 0);
  }, [room]);

  const sectionsTotalBeds = useMemo(
    () => sections.reduce((sum, s) => sum + Math.max(0, Number(s.sharingCount) || 0), 0),
    [sections],
  );

  const hasAnySectionWithBeds = useMemo(
    () => sections.some((s) => s.existingBedsCount > 0),
    [sections],
  );

  if (!isOpen || !room) return null;

  const isKnownRoomType = COMMON_ROOM_TYPES.some((t) => t.value === roomType);

  const handleRoomTypeChange = (typeVal: string) => {
    setRoomType(typeVal);
    if (typeVal === "MIXED_SHARING") {
      setUseSections(true);
      if (sections.length === 0) {
        setSections([
          { localId: `new-${Date.now()}-1`, name: "2 Sharing", sharingCount: 2, existingBedsCount: 0 },
          { localId: `new-${Date.now()}-2`, name: "1 Sharing", sharingCount: 1, existingBedsCount: 0 },
        ]);
      }
    }
  };

  const handleToggleSections = (enabled: boolean) => {
    if (!enabled && hasAnySectionWithBeds) {
      setFormError(
        "Cannot remove sharing sections while beds are assigned to them. Reassign or delete those beds first.",
      );
      return;
    }
    setFormError(null);
    setUseSections(enabled);
    if (enabled && sections.length === 0) {
      setSections([
        { localId: `new-${Date.now()}-1`, name: "2 Sharing", sharingCount: 2, existingBedsCount: 0 },
      ]);
      if (roomType !== "MIXED_SHARING") {
        setRoomType("MIXED_SHARING");
      }
    }
  };

  const handleAddSection = () => {
    setSections((prev) => [
      ...prev,
      {
        localId: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: "",
        sharingCount: 2,
        existingBedsCount: 0,
      },
    ]);
  };

  const handleUpdateSection = (
    localId: string,
    patch: Partial<Pick<EditSectionDraft, "name" | "sharingCount">>,
  ) => {
    setSections((prev) =>
      prev.map((s) => (s.localId === localId ? { ...s, ...patch } : s)),
    );
  };

  const handleRemoveSection = (localId: string) => {
    const target = sections.find((s) => s.localId === localId);
    if (target && target.existingBedsCount > 0) {
      setFormError(
        `Cannot remove section "${target.name}" because it has ${target.existingBedsCount} bed(s) assigned.`,
      );
      return;
    }
    setSections((prev) => prev.filter((s) => s.localId !== localId));
  };

  // Check if room number suggests a different floor than currently selected
  const roomNumMatch = roomNumber.trim().match(/^(\d)/);
  const leadingDigit = roomNumMatch ? parseInt(roomNumMatch[1], 10) : null;
  const currentFloor = floors.find((f) => f._id === floorId);
  const suggestedFloor =
    leadingDigit !== null &&
    currentFloor &&
    currentFloor.floorNumber !== leadingDigit
      ? filteredFloors.find((f) => f.floorNumber === leadingDigit)
      : null;

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity],
    );
  };

  const addCustomAmenity = () => {
    if (customAmenity.trim() && !selectedAmenities.includes(customAmenity.trim())) {
      setSelectedAmenities((prev) => [...prev, customAmenity.trim()]);
      setCustomAmenity("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!roomNumber.trim()) {
      setFormError("Room number is required.");
      return;
    }

    let payloadSections: RoomSectionInput[] | undefined;
    let resolvedTotalBeds: number;

    if (useSections) {
      if (sections.length === 0) {
        setFormError("Please keep at least one sharing section or disable nested sections.");
        return;
      }

      const seenNames = new Set<string>();
      for (const sec of sections) {
        const trimmedName = sec.name.trim();
        if (!trimmedName) {
          setFormError("Every sharing section must have a name.");
          return;
        }
        const key = trimmedName.toLowerCase();
        if (seenNames.has(key)) {
          setFormError(`Duplicate section name "${trimmedName}". Section names must be unique within the room.`);
          return;
        }
        seenNames.add(key);

        if (!sec.sharingCount || sec.sharingCount < 1) {
          setFormError(`Section "${trimmedName}" must have at least 1 bed.`);
          return;
        }
        if (sec.sharingCount < sec.existingBedsCount) {
          setFormError(
            `Section "${trimmedName}" already has ${sec.existingBedsCount} bed(s). Capacity cannot be lower than existing beds.`,
          );
          return;
        }
      }

      // Preserve existing _id so backend keeps bed -> section links intact
      payloadSections = sections.map((s) => ({
        ...(s._id ? { _id: s._id } : {}),
        name: s.name.trim(),
        sharingCount: Number(s.sharingCount),
      }));
      resolvedTotalBeds = payloadSections.reduce((sum, s) => sum + s.sharingCount, 0);
    } else {
      if (!sharingCount || sharingCount < 1) {
        setFormError("Sharing count must be at least 1.");
        return;
      }
      if (!totalBeds || totalBeds < 1) {
        setFormError("Total bed capacity must be at least 1.");
        return;
      }
      resolvedTotalBeds = Number(totalBeds);
    }

    if (resolvedTotalBeds < existingRoomBedsCount) {
      setFormError(
        `Room already has ${existingRoomBedsCount} bed(s). Total bed capacity cannot be lower than existing beds.`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const hadSectionsInitially = Array.isArray(room.sections) && room.sections.length > 0;
      const res = await updateRoomAPI(room._id, {
        buildingId: buildingId || undefined,
        floorId: floorId || undefined,
        roomNumber: roomNumber.trim(),
        roomType,
        ...(useSections
          ? { totalBeds: resolvedTotalBeds, sections: payloadSections }
          : {
              sharingCount: Number(sharingCount),
              totalBeds: resolvedTotalBeds,
              ...(hadSectionsInitially ? { sections: [] } : {}),
            }),
        amenities: selectedAmenities,
      });

      if (res.success) {
        showToastSuccess(`Room "${res.data.roomNumber}" updated successfully!`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to update room.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to update room");
      setFormError(msg);
      showErrorAlert("Update Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Room"
      subtitle="Update floor assignment, room number, type, beds, and amenities"
      icon={DoorOpen}
      maxWidth="max-w-2xl"
      preventClose={isSubmitting}
    >
      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {formError}
            </div>
          )}

          {/* Building & Floor Assignment */}
          <div className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {buildings.length > 0 && (
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                    <BuildingIcon size={12} className="text-[#28513D]" />
                    Building
                  </label>
                  <select
                    value={buildingId}
                    onChange={(e) => {
                      const newBId = e.target.value;
                      setBuildingId(newBId);
                      const bFloors = floors.filter((f) => {
                        const b = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
                        return b === newBId;
                      });
                      if (bFloors.length > 0) {
                        setFloorId(bFloors[0]._id);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/10 focus:border-[#28513D] font-medium"
                  >
                    {buildings.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {floors.length > 0 && (
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers size={12} className="text-[#28513D]" />
                    Floor Level
                  </label>
                  <select
                    value={floorId}
                    onChange={(e) => setFloorId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/10 focus:border-[#28513D] font-medium"
                  >
                    {filteredFloors.map((f) => (
                      <option key={f._id} value={f._id}>
                        {f.name} (FL {f.floorNumber})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Smart Floor Detection Banner */}
            {suggestedFloor && (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs animate-in fade-in">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                  <span>
                    Room number <b>{roomNumber}</b> starts with <b>{leadingDigit}</b>. Did you mean <b>{suggestedFloor.name}</b>?
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFloorId(suggestedFloor._id)}
                  className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold transition cursor-pointer shrink-0"
                >
                  Switch to {suggestedFloor.name}
                </button>
              </div>
            )}
          </div>

          {/* Room Number, Type, Sharing, Total Beds */}
          <div className={`grid grid-cols-1 gap-3 ${useSections ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4"}`}>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Room Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/10 focus:border-[#28513D] font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Room Type</label>
              <select
                value={roomType}
                onChange={(e) => handleRoomTypeChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/10 focus:border-[#28513D]"
              >
                {!isKnownRoomType && roomType && (
                  <option value={roomType}>{roomType.replace(/_/g, " ")}</option>
                )}
                {COMMON_ROOM_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {!useSections && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Sharing Count <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={sharingCount}
                  onChange={(e) => setSharingCount(parseInt(e.target.value, 10) || 1)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/10 focus:border-[#28513D]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between gap-1">
                <span>Total Beds</span>
                {existingRoomBedsCount > 0 && (
                  <span className="text-[10px] font-semibold text-slate-500">
                    Min {existingRoomBedsCount}
                  </span>
                )}
              </label>
              <input
                type="number"
                min={Math.max(1, existingRoomBedsCount)}
                max={50}
                value={useSections ? sectionsTotalBeds : totalBeds}
                disabled={useSections}
                onChange={(e) => setTotalBeds(parseInt(e.target.value, 10) || 1)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] disabled:bg-[#F5F1E8]/80 disabled:text-[#28513D] disabled:font-bold text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/10 focus:border-[#28513D]"
              />
            </div>
          </div>

          {/* Nested Sharing Sections Editor */}
          <div className="rounded-2xl border border-[#D9DED7] bg-[#F5F1E8]/45 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <LayoutGrid size={14} className="text-[#28513D]" />
                <div>
                  <p className="text-xs font-bold text-[#17251D]">Sharing Sections</p>
                  <p className="text-[10.5px] text-slate-500">
                    Created beds: <strong>{existingRoomBedsCount}</strong> / Capacity:{" "}
                    <strong>{useSections ? sectionsTotalBeds : totalBeds}</strong>
                  </p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={useSections}
                  disabled={useSections && hasAnySectionWithBeds}
                  onChange={(e) => handleToggleSections(e.target.checked)}
                  className="w-4 h-4 accent-[#28513D] cursor-pointer disabled:opacity-50"
                />
                <span className="text-xs font-semibold text-[#17251D]">
                  {useSections ? "Enabled" : "Enable"}
                </span>
              </label>
            </div>

            {useSections && (
              <div className="space-y-2 pt-2 border-t border-[#D9DED7]">
                {sections.map((sec) => {
                  const hasBeds = sec.existingBedsCount > 0;
                  const belowExisting = sec.sharingCount < sec.existingBedsCount;
                  return (
                    <div
                      key={sec.localId}
                      className={`p-2.5 rounded-xl border bg-white space-y-1.5 ${
                        belowExisting ? "border-rose-300" : "border-[#D9DED7]"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          placeholder="Section name (e.g. 3 Sharing)"
                          value={sec.name}
                          onChange={(e) =>
                            handleUpdateSection(sec.localId, { name: e.target.value })
                          }
                          className="flex-1 h-9 px-3 rounded-lg border border-[#D9DED7] text-xs font-medium text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D]"
                        />
                        <div className="flex items-center gap-2">
                          <span className="text-[10.5px] font-semibold text-slate-500 whitespace-nowrap">
                            Beds:
                          </span>
                          <input
                            type="number"
                            min={Math.max(1, sec.existingBedsCount)}
                            max={30}
                            value={sec.sharingCount}
                            onChange={(e) =>
                              handleUpdateSection(sec.localId, {
                                sharingCount: parseInt(e.target.value, 10) || 1,
                              })
                            }
                            className="w-18 h-9 px-2.5 rounded-lg border border-[#D9DED7] text-xs font-bold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D]"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveSection(sec.localId)}
                            disabled={hasBeds || sections.length <= 1}
                            title={
                              hasBeds
                                ? `Cannot remove: ${sec.existingBedsCount} bed(s) assigned`
                                : sections.length <= 1
                                  ? "At least one section is required"
                                  : "Remove section"
                            }
                            className="w-9 h-9 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition cursor-pointer shrink-0"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-500 px-0.5">
                        <span>
                          {sec._id ? (
                            <span className="text-[#28513D] font-semibold">
                              Existing • {sec.existingBedsCount} bed{sec.existingBedsCount === 1 ? "" : "s"} linked
                            </span>
                          ) : (
                            <span className="text-amber-700 font-semibold">New section</span>
                          )}
                        </span>
                        {belowExisting && (
                          <span className="text-rose-600 font-bold">
                            Min {sec.existingBedsCount} required
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleAddSection}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#F5F1E8] border border-[#D9DED7] text-xs font-bold text-[#28513D] transition cursor-pointer"
                  >
                    <Plus size={13} />
                    <span>Add Section</span>
                  </button>
                  <span className="text-[11px] font-semibold text-slate-600">
                    Sum Capacity:{" "}
                    <strong className="text-[#28513D]">{sectionsTotalBeds} beds</strong>
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Amenities Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700">Amenities & Features</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {COMMON_AMENITIES.map((amenity) => {
                const isSelected = selectedAmenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => toggleAmenity(amenity)}
                    className={`flex items-center gap-2 p-2 rounded-xl text-left text-xs transition border cursor-pointer ${
                      isSelected
                        ? "bg-[#F5F1E8] border-[#28513D]/40 text-[#28513D] font-semibold"
                        : "bg-[#F5F1E8] border-[#D9DED7] text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? "bg-[#28513D] border-[#28513D] text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {isSelected && <Check size={11} strokeWidth={3} />}
                    </div>
                    <span className="truncate">{amenity}</span>
                  </button>
                );
              })}
            </div>

            {/* Custom Amenity Input */}
            <div className="flex gap-2 pt-2">
              <input
                type="text"
                placeholder="Add other amenity"
                value={customAmenity}
                onChange={(e) => setCustomAmenity(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomAmenity();
                  }
                }}
                className="flex-1 px-3 py-2 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/10 focus:border-[#28513D]"
              />
              <button
                type="button"
                onClick={addCustomAmenity}
                className="px-3 py-2 rounded-xl border border-[#D9DED7] bg-[#F5F1E8] hover:bg-slate-100 text-xs font-semibold text-slate-700 transition cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>
        </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 bg-[#F5F1E8]/60 border-t border-[#D9DED7] shrink-0">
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
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </form>
    </Modal>
  );
};
