import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import type { Property } from "../../../types/property.types";
import type { Bed, Building, Floor, Room } from "../../../types/roomBed.types";
import { formatBedLabel, getEffectiveRoomSharingLabel } from "../../../types/roomBed.types";
import type { PgResidentUser } from "../../../types/management.types";
import { useAllocateBedMutation } from "../../../Redux/services/residozApi";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import { AssignResidentModal } from "../../bedAllocation/components/AssignResidentModal";

interface AssignBedModalWrapperProps {
  isOpen: boolean;
  onClose: () => void;
  bed: Bed | null;
  room: Room | null;
  properties: Property[];
  buildings: Building[];
  floors: Floor[];
  allBeds: Bed[];
  users: PgResidentUser[];
  defaultUserId?: string;
  onUserCreated?: (newUser: PgResidentUser) => void;
  onSuccess: () => void;
}

export const AssignBedModalWrapper: React.FC<AssignBedModalWrapperProps> = ({
  isOpen,
  onClose,
  bed,
  room,
  properties,
  buildings,
  floors,
  allBeds,
  users,
  defaultUserId = "",
  onUserCreated,
  onSuccess,
}) => {
  const navigate = useNavigate();
  const [allocateBed] = useAllocateBedMutation();

  const [selectedUserId, setSelectedUserId] = useState(defaultUserId);
  const [rentAmount, setRentAmount] = useState<number | "">("");
  const [depositAmount, setDepositAmount] = useState<number | "">("");
  const [maintenanceAmount, setMaintenanceAmount] = useState<number | "">("");
  const [dueDayOfMonth, setDueDayOfMonth] = useState<number | "">(() => new Date().getDate());
  const [remarks, setRemarks] = useState("");
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [showAllocatedUsers, setShowAllocatedUsers] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Reset form cleanly whenever opened for a new bed
  useEffect(() => {
    if (!isOpen || !bed) return;
    setSelectedUserId(defaultUserId || "");
    setRentAmount(
      bed.rentAmount && bed.rentAmount > 0 ? Number(bed.rentAmount) : "",
    );
    setDepositAmount(
      bed.depositAmount && bed.depositAmount > 0 ? Number(bed.depositAmount) : "",
    );
    setMaintenanceAmount(
      bed.maintenanceAmount && bed.maintenanceAmount > 0
        ? Number(bed.maintenanceAmount)
        : "",
    );
    setDueDayOfMonth(bed.dueDayOfMonth || new Date().getDate());
    setRemarks("");
    setUserSearchQuery("");
    setShowAllocatedUsers(false);
    setFormError(null);
  }, [isOpen, bed, defaultUserId]);

  const allocatedUserIdSet = useMemo(() => {
    const set = new Set<string>();
    for (const b of allBeds) {
      if (b.status !== "OCCUPIED") continue;
      const rawId =
        (typeof b.allocation?.userId === "object"
          ? b.allocation.userId?._id
          : b.allocation?.userId) ||
        (typeof b.allocatedTo === "object" ? b.allocatedTo?._id : b.allocatedTo) ||
        (typeof b.userId === "object" ? b.userId?._id : b.userId);
      if (rawId) set.add(String(rawId));
    }
    for (const u of users) {
      if (u.currentAllocation?.bed?._id) {
        set.add(String(u._id));
      }
    }
    return set;
  }, [allBeds, users]);

  const filteredUsers = useMemo(() => {
    const q = userSearchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (!showAllocatedUsers && allocatedUserIdSet.has(String(u._id)) && String(u._id) !== String(selectedUserId)) {
        return false;
      }
      if (!q) return true;
      const fullName = `${u.profile?.firstName || ""} ${u.profile?.lastName || ""} ${(u as any).fullName || ""}`.toLowerCase();
      const mobile = (u.mobile || "").toLowerCase();
      return fullName.includes(q) || mobile.includes(q);
    });
  }, [users, userSearchQuery, showAllocatedUsers, allocatedUserIdSet, selectedUserId]);

  const selectedUser = useMemo(
    () => users.find((u) => String(u._id) === String(selectedUserId)) || null,
    [users, selectedUserId],
  );

  const selectedBedDetails = useMemo(() => {
    if (!bed) return null;
    const propId =
      (typeof bed.propertyId === "object" ? bed.propertyId?._id : bed.propertyId) ||
      (room && typeof room.propertyId === "object" ? room.propertyId?._id : room?.propertyId);
    const bldgId =
      (typeof bed.buildingId === "object" ? bed.buildingId?._id : bed.buildingId) ||
      (room && typeof room.buildingId === "object" ? room.buildingId?._id : room?.buildingId);
    const flrId =
      (typeof bed.floorId === "object" ? bed.floorId?._id : bed.floorId) ||
      (room && typeof room.floorId === "object" ? room.floorId?._id : room?.floorId);

    const prop = properties.find((p) => p._id === propId);
    const bldg = buildings.find((b) => b._id === bldgId);
    const flr = floors.find((f) => f._id === flrId);

    return {
      propertyName:
        prop?.name ||
        (typeof bed.propertyId === "object" ? bed.propertyId?.name : "") ||
        "PG Property",
      buildingName:
        bldg?.name ||
        (typeof bed.buildingId === "object" ? bed.buildingId?.name : "") ||
        "Building",
      floorName:
        flr?.name ||
        (flr?.floorNumber !== undefined ? `Floor ${flr.floorNumber}` : "Floor"),
      roomNumber:
        room?.roomNumber ||
        (typeof bed.roomId === "object" ? bed.roomId?.roomNumber : "") ||
        "—",
      roomType:
        bed.sectionName ||
        (room ? getEffectiveRoomSharingLabel(room) : "Standard Room"),
    };
  }, [bed, room, properties, buildings, floors]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!bed?._id) {
      setFormError("Please select an available bed to allocate.");
      return;
    }
    if (bed.status !== "AVAILABLE") {
      setFormError("The selected bed is not available for allocation.");
      return;
    }
    if (!selectedUserId) {
      setFormError("Please select a registered resident user.");
      return;
    }
    if (rentAmount === "" || Number(rentAmount) <= 0) {
      setFormError("Monthly rent amount must be greater than 0.");
      return;
    }
    if (depositAmount === "" || Number(depositAmount) < 0) {
      setFormError("Deposit amount cannot be negative.");
      return;
    }
    if (maintenanceAmount !== "" && Number(maintenanceAmount) < 0) {
      setFormError("Maintenance amount cannot be negative.");
      return;
    }
    if (!dueDayOfMonth || Number(dueDayOfMonth) < 1 || Number(dueDayOfMonth) > 31) {
      setFormError("Please select a valid rent due day (1–31).");
      return;
    }

    const residentName = selectedUser?.profile?.firstName
      ? `${selectedUser.profile.firstName} ${selectedUser.profile.lastName || ""}`.trim()
      : formatPhoneDisplay(selectedUser?.mobile) || "Selected Resident";

    setIsSubmitting(true);
    try {
      const res = await allocateBed({
        bedId: bed._id,
        payload: {
          userId: selectedUserId,
          rentAmount: Number(rentAmount),
          depositAmount: Number(depositAmount),
          maintenanceAmount: maintenanceAmount === "" ? 0 : Number(maintenanceAmount),
          dueDayOfMonth: Number(dueDayOfMonth),
          remarks: remarks.trim() || undefined,
        },
      }).unwrap();

      if (res.success) {
        const allocatedUserId = selectedUserId;
        const allocatedBedLabel = formatBedLabel(bed.bedNumber);
        const hasSecurityDeposit = Number(depositAmount) > 0;

        onClose();
        onSuccess();

        const result = await Swal.fire({
          icon: "success",
          title: "Bed Assigned Successfully",
          html: `
            <div class="text-left space-y-2 mt-1">
              <p class="text-xs text-slate-700">
                <b>${allocatedBedLabel}</b> has been assigned to <b>${residentName}</b>.
              </p>
              <p class="text-[11px] text-slate-500">
                No payment was recorded yet. Initial rent bill${hasSecurityDeposit ? " and pending security deposit record have" : " has"} been created.
              </p>
            </div>
          `,
          showCancelButton: true,
          showDenyButton: hasSecurityDeposit,
          confirmButtonText: "Record Rent →",
          denyButtonText: "Record Deposit",
          cancelButtonText: "Done",
          confirmButtonColor: "#28513D",
          denyButtonColor: "#19382A",
          cancelButtonColor: "#64748b",
          reverseButtons: true,
          iconColor: "#28513D",
          customClass: {
            popup: "rounded-3xl border border-[#D9DED7] font-sans p-6 bg-white",
            title: "text-lg font-bold text-[#17251D]",
            htmlContainer: "text-xs text-slate-600",
            confirmButton:
              "px-4 py-2.5 rounded-xl font-bold text-xs bg-[#28513D] hover:bg-[#19382A] text-white shadow-md shadow-[#28513D]/20 transition cursor-pointer",
            denyButton:
              "px-4 py-2.5 rounded-xl font-bold text-xs border border-[#28513D] text-[#28513D] bg-[#EAF4EF] hover:bg-[#DCECE4] transition cursor-pointer",
            cancelButton:
              "px-4 py-2.5 rounded-xl font-semibold text-xs border border-[#D9DED7] text-slate-700 bg-white hover:bg-slate-50 transition cursor-pointer",
          },
        });

        if (result.isConfirmed) {
          navigate(`/rents?userId=${allocatedUserId}&action=record-payment`);
        } else if (result.isDenied) {
          navigate(`/deposits?userId=${allocatedUserId}`);
        }
      } else {
        setFormError(res.message || "Failed to allocate bed.");
      }
    } catch (err: unknown) {
      setFormError(extractApiErrorMessage(err, "Failed to allocate bed"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AssignResidentModal
      isOpen={isOpen}
      onClose={onClose}
      selectedBed={bed}
      selectedBedDetails={selectedBedDetails}
      onChangeBed={onClose}
      users={users}
      filteredUsers={filteredUsers}
      selectedUserId={selectedUserId}
      setSelectedUserId={setSelectedUserId}
      selectedUser={selectedUser}
      userSearchQuery={userSearchQuery}
      setUserSearchQuery={setUserSearchQuery}
      showAllocatedUsers={showAllocatedUsers}
      setShowAllocatedUsers={setShowAllocatedUsers}
      allocatedUserIdSet={allocatedUserIdSet}
      rentAmount={rentAmount}
      setRentAmount={setRentAmount}
      depositAmount={depositAmount}
      setDepositAmount={setDepositAmount}
      maintenanceAmount={maintenanceAmount}
      setMaintenanceAmount={setMaintenanceAmount}
      dueDayOfMonth={dueDayOfMonth}
      setDueDayOfMonth={setDueDayOfMonth}
      remarks={remarks}
      setRemarks={setRemarks}
      onSubmit={handleSubmit}
      isSubmitting={isSubmitting}
      formError={formError}
      setFormError={setFormError}
      onUserCreated={onUserCreated}
    />
  );
};
