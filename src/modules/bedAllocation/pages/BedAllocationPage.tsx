import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BedDouble,
  AlertCircle,
  RefreshCw,
  Search,
  UserCheck,
  UserMinus,
  ShieldCheck,
  Loader2,
  Building as BuildingIcon,
  Layers,
  DoorOpen,
  Calendar,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { Bed, Room, Floor, Building } from "../../../types/roomBed.types";
import type { PgResidentUser } from "../../../types/management.types";
import { getPropertiesAPI } from "../../properties/propertyAPI";
import { getBuildingsAPI } from "../../buildings/buildingsAPI";
import { getFloorsAPI } from "../../floors/floorsAPI";
import { getRoomsAPI } from "../../rooms/roomsAPI";
import { getAvailableBedsAPI, getBedsAPI, allocateBedAPI } from "../../beds/bedsAPI";
import { getPgUsersAPI } from "../../pgAdmin/pgAdminAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";

const getOrdinalSuffix = (day: number) => {
  if (day >= 11 && day <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
};
import {
  showToastInfo,
  showSuccessAlert,
  showConfirmDialog,
} from "../../../lib/sweetalert";
import { ReleaseBedModal } from "../../beds/components/ReleaseBedModal";

export const BedAllocationPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const preselectedBedId = searchParams.get("bedId") || "";
  const preselectedUserId = searchParams.get("userId") || "";
  const initialTab = searchParams.get("tab") === "occupied" ? "occupied" : "allocate";
  const initialSearch = searchParams.get("search") || "";

  // Active Tab
  const [activeTab, setActiveTab] = useState<"allocate" | "occupied">(initialTab);

  // Catalog states
  const [properties, setProperties] = useState<Property[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [availableBeds, setAvailableBeds] = useState<Bed[]>([]);
  const [occupiedBeds, setOccupiedBeds] = useState<Bed[]>([]);
  const [users, setUsers] = useState<PgResidentUser[]>([]);

  // Allocation Form Filters & State
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("");
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>("");
  const [selectedFloorId, setSelectedFloorId] = useState<string>("");
  const [selectedRoomId, setSelectedRoomId] = useState<string>("");
  const [selectedBedId, setSelectedBedId] = useState<string>(preselectedBedId);
  const [selectedUserId, setSelectedUserId] = useState<string>(preselectedUserId);
  const [rentAmount, setRentAmount] = useState<number | "">("");
  const [depositAmount, setDepositAmount] = useState<number | "">("");
  const [maintenanceAmount, setMaintenanceAmount] = useState<number | "">("");
  const [dueDayOfMonth, setDueDayOfMonth] = useState<number>(5);
  const [remarks, setRemarks] = useState<string>("");

  // Search & filter
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [occupiedSearchQuery, setOccupiedSearchQuery] = useState(initialSearch);
  const [showAllocatedUsers, setShowAllocatedUsers] = useState(false);

  // Loading & submission
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Release modal
  const [isReleaseModalOpen, setIsReleaseModalOpen] = useState(false);
  const [activeBedToRelease, setActiveBedToRelease] = useState<Bed | null>(null);

  // 1. Fetch available beds, occupied beds, users, properties, buildings, floors, rooms
  const loadAllocationData = useCallback(async () => {
    setIsLoading(true);
    setFormError(null);
    try {
      const [
        propsRes,
        buildingsRes,
        floorsRes,
        roomsRes,
        availBedsRes,
        occBedsRes,
        usersRes,
      ] = await Promise.allSettled([
        getPropertiesAPI(),
        getBuildingsAPI(),
        getFloorsAPI(),
        getRoomsAPI(),
        getAvailableBedsAPI(),
        getBedsAPI({ status: "OCCUPIED" }),
        getPgUsersAPI(),
      ]);

      if (propsRes.status === "fulfilled" && propsRes.value?.success && Array.isArray(propsRes.value.data)) {
        setProperties(propsRes.value.data);
      }
      if (buildingsRes.status === "fulfilled" && buildingsRes.value?.success && Array.isArray(buildingsRes.value.data)) {
        setBuildings(buildingsRes.value.data);
      }
      if (floorsRes.status === "fulfilled" && floorsRes.value?.success && Array.isArray(floorsRes.value.data)) {
        setFloors(floorsRes.value.data);
      }
      if (roomsRes.status === "fulfilled" && roomsRes.value?.success && Array.isArray(roomsRes.value.data)) {
        setRooms(roomsRes.value.data);
      }
      if (availBedsRes.status === "fulfilled" && availBedsRes.value?.success && Array.isArray(availBedsRes.value.data)) {
        setAvailableBeds(availBedsRes.value.data);
      }
      if (occBedsRes.status === "fulfilled" && occBedsRes.value?.success && Array.isArray(occBedsRes.value.data)) {
        setOccupiedBeds(occBedsRes.value.data);
      }
      if (usersRes.status === "fulfilled" && usersRes.value?.success && Array.isArray(usersRes.value.data)) {
        setUsers(usersRes.value.data);
      }
    } catch (err: unknown) {
      setFormError(extractApiErrorMessage(err, "Failed to load allocation data"));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllocationData();
  }, [loadAllocationData]);

  // If URL search parameters change, sync local state
  useEffect(() => {
    if (preselectedBedId) {
      setSelectedBedId(preselectedBedId);
    }
    if (preselectedUserId) {
      setSelectedUserId(preselectedUserId);
    }
    if (initialTab) {
      setActiveTab(initialTab);
    }
    if (initialSearch) {
      setOccupiedSearchQuery(initialSearch);
    }
  }, [preselectedBedId, preselectedUserId, initialTab, initialSearch]);

  // Lookup maps for O(1) resolution
  const propertyMap = useMemo(() => new Map(properties.map((p) => [p._id, p])), [properties]);
  const buildingMap = useMemo(() => new Map(buildings.map((b) => [b._id, b])), [buildings]);
  const floorMap = useMemo(() => new Map(floors.map((f) => [f._id, f])), [floors]);
  const roomMap = useMemo(() => new Map(rooms.map((r) => [r._id, r])), [rooms]);

  // Robust location and hierarchy resolver for any bed entity
  const getBedDetails = useCallback(
    (bed: Bed | null | undefined) => {
      if (!bed) return null;

      const pId = typeof bed.propertyId === "object" ? bed.propertyId?._id : bed.propertyId;
      const bId = typeof bed.buildingId === "object" ? bed.buildingId?._id : bed.buildingId;
      const fId = typeof bed.floorId === "object" ? bed.floorId?._id : bed.floorId;
      const rId = typeof bed.roomId === "object" ? bed.roomId?._id : bed.roomId;

      const room =
        (rId ? roomMap.get(rId) : null) ||
        (typeof bed.roomId === "object" ? (bed.roomId as any) : null);
      const roomFloorId = room?.floorId
        ? typeof room.floorId === "object"
          ? room.floorId._id
          : room.floorId
        : null;
      const roomBuildingId = room?.buildingId
        ? typeof room.buildingId === "object"
          ? room.buildingId._id
          : room.buildingId
        : null;
      const roomPropId = room?.propertyId
        ? typeof room.propertyId === "object"
          ? room.propertyId._id
          : room.propertyId
        : null;

      const floor =
        (fId ? floorMap.get(fId) : null) ||
        (roomFloorId ? floorMap.get(roomFloorId) : null) ||
        (typeof bed.floorId === "object" ? (bed.floorId as any) : null);
      const floorBuildingId = floor?.buildingId
        ? typeof floor.buildingId === "object"
          ? floor.buildingId._id
          : floor.buildingId
        : null;
      const floorPropId = floor?.propertyId
        ? typeof floor.propertyId === "object"
          ? floor.propertyId._id
          : floor.propertyId
        : null;

      const building =
        (bId ? buildingMap.get(bId) : null) ||
        (roomBuildingId ? buildingMap.get(roomBuildingId) : null) ||
        (floorBuildingId ? buildingMap.get(floorBuildingId) : null) ||
        (typeof bed.buildingId === "object" ? (bed.buildingId as any) : null);
      const buildingPropId = building?.propertyId
        ? typeof building.propertyId === "object"
          ? building.propertyId._id
          : building.propertyId
        : null;

      const property =
        (pId ? propertyMap.get(pId) : null) ||
        (roomPropId ? propertyMap.get(roomPropId) : null) ||
        (floorPropId ? propertyMap.get(floorPropId) : null) ||
        (buildingPropId ? propertyMap.get(buildingPropId) : null) ||
        (typeof bed.propertyId === "object" ? (bed.propertyId as any) : null);

      const propertyName = property?.name || (typeof bed.propertyId === "object" ? bed.propertyId?.name : "") || "Property";
      const buildingName = building?.name || (typeof bed.buildingId === "object" ? bed.buildingId?.name : "") || "";
      const floorName = floor?.name
        ? floor.name
        : floor?.floorNumber !== undefined
        ? `Floor ${floor.floorNumber}`
        : "";
      const roomNumber = room?.roomNumber
        ? `Room ${room.roomNumber}`
        : rId
        ? `Room #${String(rId).slice(-4)}`
        : "Room";
      const roomType = room?.roomType ? String(room.roomType).replace(/_/g, " ") : "";

      // Detailed human-readable location tag
      const locationParts = [floorName, buildingName, propertyName].filter(Boolean).join(" • ");
      const detailedOptionLabel = `${bed.bedNumber} — ${roomNumber}${locationParts ? ` (${locationParts})` : ""}`;

      const groupKey = `${property?._id || "prop"}_${building?._id || "bldg"}_${floor?._id || "flr"}_${room?._id || "rm"}`;
      const groupLabel = [propertyName, buildingName, floorName, roomNumber].filter(Boolean).join(" › ");

      return {
        propertyName,
        buildingName,
        floorName,
        roomNumber,
        roomType,
        detailedOptionLabel,
        groupKey,
        groupLabel,
        propertyId: property?._id || pId,
        buildingId: building?._id || bId,
        floorId: floor?._id || fId,
        roomId: room?._id || rId,
      };
    },
    [propertyMap, buildingMap, floorMap, roomMap],
  );

  // Filter buildings by selected property
  const filteredBuildings = useMemo(() => {
    if (!selectedPropertyId) return buildings;
    return buildings.filter((b) => {
      const propId = typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId;
      return propId === selectedPropertyId;
    });
  }, [buildings, selectedPropertyId]);

  // Filter floors by selected property & building
  const filteredFloors = useMemo(() => {
    return floors.filter((f) => {
      const propId = typeof f.propertyId === "object" ? f.propertyId._id : f.propertyId;
      const bldgId = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
      if (selectedPropertyId && propId && propId !== selectedPropertyId) return false;
      if (selectedBuildingId && bldgId && bldgId !== selectedBuildingId) return false;
      return true;
    });
  }, [floors, selectedPropertyId, selectedBuildingId]);

  // Filter rooms by selected property, building, floor
  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      const propId = typeof r.propertyId === "object" ? r.propertyId._id : r.propertyId;
      const bldgId = typeof r.buildingId === "object" ? r.buildingId._id : r.buildingId;
      const flrId = typeof r.floorId === "object" ? r.floorId._id : r.floorId;
      if (selectedPropertyId && propId && propId !== selectedPropertyId) return false;
      if (selectedBuildingId && bldgId && bldgId !== selectedBuildingId) return false;
      if (selectedFloorId && flrId && flrId !== selectedFloorId) return false;
      return true;
    });
  }, [rooms, selectedPropertyId, selectedBuildingId, selectedFloorId]);

  // Filter available beds by cascading selectors
  const filteredAvailableBeds = useMemo(() => {
    return availableBeds.filter((b) => {
      const details = getBedDetails(b);
      if (selectedPropertyId && details?.propertyId && details.propertyId !== selectedPropertyId) {
        return false;
      }
      if (selectedBuildingId && details?.buildingId && details.buildingId !== selectedBuildingId) {
        return false;
      }
      if (selectedFloorId && details?.floorId && details.floorId !== selectedFloorId) {
        return false;
      }
      if (selectedRoomId && details?.roomId && details.roomId !== selectedRoomId) {
        return false;
      }
      return true;
    });
  }, [
    availableBeds,
    getBedDetails,
    selectedPropertyId,
    selectedBuildingId,
    selectedFloorId,
    selectedRoomId,
  ]);

  // Group filtered available beds by Room & Location hierarchy for <optgroup>
  const groupedAvailableBeds = useMemo(() => {
    const groups: { [key: string]: { label: string; beds: Bed[] } } = {};
    for (const bed of filteredAvailableBeds) {
      const details = getBedDetails(bed);
      const key = details?.groupKey || "other";
      const label = details?.groupLabel || "Available Beds";
      if (!groups[key]) {
        groups[key] = { label, beds: [] };
      }
      groups[key].beds.push(bed);
    }
    return Object.values(groups);
  }, [filteredAvailableBeds, getBedDetails]);

  // Selected bed entity & details
  const selectedBed = useMemo(() => {
    return availableBeds.find((b) => b._id === selectedBedId) || null;
  }, [availableBeds, selectedBedId]);

  const selectedBedDetails = useMemo(() => {
    return getBedDetails(selectedBed);
  }, [getBedDetails, selectedBed]);

  // Auto-populate default financial terms when a bed is chosen
  useEffect(() => {
    if (selectedBed) {
      if (selectedBed.rentAmount && selectedBed.rentAmount > 0) {
        setRentAmount(selectedBed.rentAmount);
      }
      if (selectedBed.depositAmount && selectedBed.depositAmount > 0) {
        setDepositAmount(selectedBed.depositAmount);
      }
      if (selectedBed.maintenanceAmount && selectedBed.maintenanceAmount > 0) {
        setMaintenanceAmount(selectedBed.maintenanceAmount);
      }
      if (selectedBed.dueDayOfMonth) {
        setDueDayOfMonth(selectedBed.dueDayOfMonth);
      }
    }
  }, [selectedBed]);

  // Selected user entity details
  const selectedUser = useMemo(() => {
    return users.find((u) => u._id === selectedUserId) || null;
  }, [users, selectedUserId]);

  // Set of user IDs that already have an allocated bed
  const allocatedUserIdSet = useMemo(() => {
    const set = new Set<string>();

    // 1. From users' currentAllocation
    for (const u of users) {
      if (u.currentAllocation && u.currentAllocation.bed) {
        set.add(String(u._id));
      }
    }

    // 2. From occupiedBeds
    for (const b of occupiedBeds) {
      const rawUserId =
        (typeof b.userId === "object" ? b.userId?._id : b.userId) ||
        (typeof b.allocatedTo === "string" ? b.allocatedTo : null) ||
        (typeof b.allocation?.userId === "object" ? (b.allocation.userId as any)?._id : b.allocation?.userId);
      if (rawUserId) {
        set.add(String(rawUserId));
      }
    }

    return set;
  }, [users, occupiedBeds]);

  // Map of users for O(1) resident lookup
  const userMap = useMemo(() => new Map(users.map((u) => [u._id, u])), [users]);

  // Reverse lookup: bedId -> resident user (from resident.currentAllocation)
  const bedIdToUserMap = useMemo(() => {
    const map = new Map<string, PgResidentUser>();
    for (const u of users) {
      const allocBedId = u.currentAllocation?.bed?._id;
      if (allocBedId) {
        map.set(String(allocBedId), u);
      }
    }
    return map;
  }, [users]);

  // Filter eligible users (exclude already allocated residents unless showAllocatedUsers is on)
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const isAlreadyAllocated = allocatedUserIdSet.has(String(u._id));
      if (!showAllocatedUsers && isAlreadyAllocated && u._id !== selectedUserId) {
        return false;
      }

      const name = `${u.profile?.firstName || ""} ${u.profile?.lastName || ""}`.toLowerCase();
      const mobile = u.mobile.toLowerCase();
      const query = userSearchQuery.toLowerCase();
      return name.includes(query) || mobile.includes(query);
    });
  }, [users, allocatedUserIdSet, showAllocatedUsers, selectedUserId, userSearchQuery]);

  // Robust occupant resolver for occupied beds
  const getOccupantDetails = useCallback(
    (bed: Bed) => {
      // 1. Direct reverse lookup from users' currentAllocation by bed ID
      const userFromAlloc = bedIdToUserMap.get(String(bed._id));
      if (userFromAlloc) {
        const fn = userFromAlloc.profile?.firstName || "";
        const ln = userFromAlloc.profile?.lastName || "";
        const name = `${fn} ${ln}`.trim() || userFromAlloc.mobile || "Resident";
        return { name, mobile: userFromAlloc.mobile || "", user: userFromAlloc };
      }

      // 2. Fallback: match by bedNumber and room from users' currentAllocation
      const bedRoomId = typeof bed.roomId === "object" ? bed.roomId?._id : bed.roomId;
      const bedRoom = bedRoomId ? roomMap.get(bedRoomId) : (typeof bed.roomId === "object" ? (bed.roomId as any) : null);
      const bedRoomNum = bedRoom?.roomNumber ? String(bedRoom.roomNumber).trim() : "";

      for (const u of users) {
        if (u.currentAllocation?.bed?.bedNumber === bed.bedNumber) {
          const userRoomNum = u.currentAllocation?.room?.roomNumber ? String(u.currentAllocation.room.roomNumber).trim() : "";
          const userRoomId = u.currentAllocation?.room?._id;
          if (
            (bedRoomId && userRoomId && String(bedRoomId) === String(userRoomId)) ||
            (bedRoomNum && userRoomNum && bedRoomNum === userRoomNum) ||
            (!bedRoomNum && !userRoomNum)
          ) {
            const fn = u.profile?.firstName || "";
            const ln = u.profile?.lastName || "";
            const name = `${fn} ${ln}`.trim() || u.mobile || "Resident";
            return { name, mobile: u.mobile || "", user: u };
          }
        }
      }

      // 3. If populated object on bed.userId
      if (typeof bed.userId === "object" && bed.userId) {
        const fn = bed.userId.profile?.firstName || "";
        const ln = bed.userId.profile?.lastName || "";
        const name = `${fn} ${ln}`.trim() || bed.userId.mobile || "Resident";
        return { name, mobile: bed.userId.mobile || "", user: bed.userId as any };
      }

      // 4. If populated on bed.allocation.userId
      if (typeof bed.allocation?.userId === "object" && bed.allocation.userId) {
        const u = bed.allocation.userId as any;
        const fn = u.profile?.firstName || "";
        const ln = u.profile?.lastName || "";
        const name = `${fn} ${ln}`.trim() || u.mobile || "Resident";
        return { name, mobile: u.mobile || "", user: u };
      }

      // 5. If raw string ID on userId, allocatedTo, or allocation.userId
      const rawUserId =
        (typeof bed.userId === "string" ? bed.userId : null) ||
        (typeof bed.allocatedTo === "string" ? bed.allocatedTo : null) ||
        (typeof bed.allocation?.userId === "string" ? bed.allocation.userId : null);

      if (rawUserId) {
        const matchedUser = userMap.get(rawUserId);
        if (matchedUser) {
          const fn = matchedUser.profile?.firstName || "";
          const ln = matchedUser.profile?.lastName || "";
          const name = `${fn} ${ln}`.trim() || matchedUser.mobile || "Resident";
          return { name, mobile: matchedUser.mobile || "", user: matchedUser };
        }
      }

      return { name: "Resident", mobile: "", user: null };
    },
    [bedIdToUserMap, users, roomMap, userMap],
  );

  // Filter occupied beds with full details search
  const filteredOccupiedBeds = useMemo(() => {
    return occupiedBeds.filter((b) => {
      const q = occupiedSearchQuery.toLowerCase();
      const bedNum = b.bedNumber.toLowerCase();
      const details = getBedDetails(b);
      const occupant = getOccupantDetails(b);
      const roomNum = details?.roomNumber.toLowerCase() || "";
      const floorName = details?.floorName.toLowerCase() || "";
      const bldgName = details?.buildingName.toLowerCase() || "";
      const propName = details?.propertyName.toLowerCase() || "";
      const userName = occupant.name.toLowerCase();
      const userMobile = occupant.mobile.toLowerCase();
      return (
        bedNum.includes(q) ||
        roomNum.includes(q) ||
        floorName.includes(q) ||
        bldgName.includes(q) ||
        propName.includes(q) ||
        userName.includes(q) ||
        userMobile.includes(q)
      );
    });
  }, [occupiedBeds, occupiedSearchQuery, getBedDetails, getOccupantDetails]);

  // Submit allocation
  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Form validations
    if (!selectedBedId) {
      setFormError("Please select an available bed to allocate.");
      return;
    }
    if (!selectedUserId) {
      setFormError("Please select a registered resident user.");
      return;
    }
    if (rentAmount === "" || rentAmount <= 0) {
      setFormError("Monthly rent amount must be greater than 0.");
      return;
    }
    if (depositAmount === "" || depositAmount < 0) {
      setFormError("Deposit amount cannot be negative.");
      return;
    }
    if (maintenanceAmount !== "" && Number(maintenanceAmount) < 0) {
      setFormError("Maintenance amount cannot be negative.");
      return;
    }
    if (!dueDayOfMonth || dueDayOfMonth < 1 || dueDayOfMonth > 31) {
      setFormError("Due day of month must be between 1 and 31.");
      return;
    }

    const residentName = selectedUser?.profile?.firstName
      ? `${selectedUser.profile.firstName} ${selectedUser.profile.lastName || ""}`.trim()
      : selectedUser?.mobile || "Selected Resident";

    const bedLabel = selectedBed
      ? `${selectedBed.bedNumber} (${selectedBedDetails?.roomNumber || "Room"}, ${selectedBedDetails?.floorName || ""}${selectedBedDetails?.buildingName ? `, ${selectedBedDetails.buildingName}` : ""})`
      : "Selected Bed";

    // Confirmation Summary Modal before calling API
    const confirmed = await showConfirmDialog({
      title: "Confirm Bed Allocation?",
      text: `Allocate ${bedLabel} to resident ${residentName} for INR ${rentAmount}/month? Note: The backend will automatically create the resident's financial setup and generate their initial rent bill.`,
      confirmButtonText: "Yes, Allocate Bed",
      cancelButtonText: "Cancel",
    });

    if (!confirmed) return;

    setIsSubmitting(true);
    try {
      const res = await allocateBedAPI(selectedBedId, {
        userId: selectedUserId,
        rentAmount: Number(rentAmount),
        depositAmount: Number(depositAmount),
        maintenanceAmount: maintenanceAmount === "" ? 0 : Number(maintenanceAmount),
        dueDayOfMonth: Number(dueDayOfMonth),
        remarks: remarks.trim() || undefined,
      });

      if (res.success) {
        showSuccessAlert(
          "Bed Allocated Successfully!",
          `<p><b>Bed ${selectedBed?.bedNumber}</b> has been assigned to <b>${residentName}</b>.</p>
           <p class="mt-2 text-slate-500 text-xs">Financial setup created & initial rent bill automatically generated by backend.</p>
           <p class="mt-2 text-xs"><a href="/rents?userId=${selectedUserId}" class="text-orange-600 font-bold underline">View Invoices in Rent & Collections →</a></p>`,
        );

        // Reset form
        setSelectedBedId("");
        setSelectedUserId("");
        setRentAmount("");
        setDepositAmount("");
        setMaintenanceAmount("");
        setRemarks("");
        setSearchParams({});

        // Reload data
        loadAllocationData();
      } else {
        setFormError(res.message || "Failed to allocate bed.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to allocate bed");
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header (White & Orange Residoz Theme) */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/90">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100 shadow-2xs">
            <BedDouble size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none">
                Bed Allocation & Resident Check-In
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-orange-50 text-orange-700 border border-orange-200">
                PG_ADMIN
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                Automated Invoicing
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Assign available beds to eligible residents, configure lease financials, and manage bed release operations.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            showToastInfo("Refreshing allocation registry...");
            loadAllocationData();
          }}
          disabled={isLoading}
          className="h-10 px-3.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs self-start sm:self-auto"
        >
          <RefreshCw size={14} className={isLoading ? "animate-spin text-orange-600" : ""} />
          <span>Refresh</span>
        </button>
      </header>

      {/* 2. Critical Financial Behavior Banner */}
      <div className="p-4 sm:p-5 rounded-3xl bg-amber-50/80 border border-amber-200/90 text-amber-950 space-y-1.5 shadow-2xs">
        <div className="flex items-center gap-2 font-bold text-xs text-amber-900">
          <ShieldCheck size={18} className="text-amber-600 shrink-0" />
          <span>Important Financial Behavior Notice</span>
        </div>
        <p className="text-xs text-amber-900/90 leading-relaxed pl-6">
          Upon submitting bed allocation, the Residoz backend <b>automatically establishes the resident&apos;s recurring financial setup</b> and <b>generates their initial rent bill</b>. Do not attempt to call separate financial setup APIs or create duplicate initial bills.
        </p>
      </div>

      {/* 3. Navigation Tabs */}
      <div className="flex items-center p-1 bg-slate-100 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab("allocate")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === "allocate"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <UserCheck size={15} />
          <span>New Bed Allocation</span>
        </button>
        <button
          onClick={() => setActiveTab("occupied")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === "occupied"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <UserMinus size={15} />
          <span>Active Allocations & Releases ({occupiedBeds.length})</span>
        </button>
      </div>

      {/* 4. Active Tab Content */}
      {activeTab === "allocate" ? (
        /* Allocation Form */
        <form onSubmit={handleAllocate} className="space-y-6">
          {formError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2 font-medium">
                <AlertCircle size={16} className="text-rose-600 shrink-0" />
                <span>{formError}</span>
              </div>
              <button
                type="button"
                onClick={() => setFormError(null)}
                className="p-1 text-rose-600 hover:text-rose-800 cursor-pointer"
              >
                &times;
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Step 1: Bed Selection (With Rich Hierarchy Filters) */}
            <div className="p-5 bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-xs border border-orange-100">
                  1
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Select Available Bed</h3>
                  <p className="text-[11px] text-slate-500">Pick an unassigned bed with full details</p>
                </div>
              </div>

              {/* Hierarchy Filter Bar (Property, Building, Floor, Room) */}
              <div className="space-y-2.5 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Filter by Location (Optional)
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* Property filter */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                      <BuildingIcon size={12} className="text-orange-600" /> Property
                    </label>
                    <select
                      value={selectedPropertyId}
                      onChange={(e) => {
                        setSelectedPropertyId(e.target.value);
                        setSelectedBuildingId("");
                        setSelectedFloorId("");
                        setSelectedRoomId("");
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    >
                      <option value="">All Properties</option>
                      {properties.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Building filter */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                      <BuildingIcon size={12} className="text-slate-500" /> Building
                    </label>
                    <select
                      value={selectedBuildingId}
                      onChange={(e) => {
                        setSelectedBuildingId(e.target.value);
                        setSelectedFloorId("");
                        setSelectedRoomId("");
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    >
                      <option value="">All Buildings</option>
                      {filteredBuildings.map((b) => (
                        <option key={b._id} value={b._id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Floor filter */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                      <Layers size={12} className="text-slate-500" /> Floor
                    </label>
                    <select
                      value={selectedFloorId}
                      onChange={(e) => {
                        setSelectedFloorId(e.target.value);
                        setSelectedRoomId("");
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    >
                      <option value="">All Floors</option>
                      {filteredFloors.map((f) => (
                        <option key={f._id} value={f._id}>
                          {f.name || `Floor ${f.floorNumber}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Room filter */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                      <DoorOpen size={12} className="text-slate-500" /> Room
                    </label>
                    <select
                      value={selectedRoomId}
                      onChange={(e) => setSelectedRoomId(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    >
                      <option value="">All Rooms</option>
                      {filteredRooms.map((r) => (
                        <option key={r._id} value={r._id}>
                          Room {r.roomNumber} {r.roomType ? `(${String(r.roomType).replace(/_/g, " ")})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Available Beds Dropdown with Full Details & Optgroups */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>
                    Available Bed <span className="text-rose-500">*</span>
                  </span>
                  <span className="text-[11px] font-mono text-orange-600 font-bold">
                    {filteredAvailableBeds.length} available
                  </span>
                </label>
                <select
                  value={selectedBedId}
                  onChange={(e) => setSelectedBedId(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-semibold"
                >
                  <option value="" disabled>
                    -- Choose Available Bed ({filteredAvailableBeds.length} available) --
                  </option>
                  {groupedAvailableBeds.map((group, groupIdx) => (
                    <optgroup key={`${group.label}-${groupIdx}`} label={group.label}>
                      {group.beds.map((b) => {
                        const details = getBedDetails(b);
                        return (
                          <option key={b._id} value={b._id}>
                            {details?.detailedOptionLabel || `${b.bedNumber} (Room)`}
                          </option>
                        );
                      })}
                    </optgroup>
                  ))}
                </select>
              </div>

              {/* Bed Details Summary Card (White & Orange Theme) */}
              {selectedBed && selectedBedDetails ? (
                <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200/90 space-y-2.5 text-xs animate-in fade-in duration-150">
                  <div className="flex items-center justify-between pb-2 border-b border-orange-200/60">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-orange-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                        <BedDouble size={16} />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block text-sm">
                          {selectedBed.bedNumber}
                        </span>
                        <span className="text-[11px] text-orange-800 font-semibold">
                          {selectedBedDetails.roomNumber} {selectedBedDetails.roomType ? `• ${selectedBedDetails.roomType}` : ""}
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white text-orange-700 border border-orange-200 shadow-2xs">
                      {selectedBed.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                    <div>
                      <span className="text-slate-500 block text-[10px]">Property</span>
                      <span className="font-bold text-slate-800">{selectedBedDetails.propertyName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Building & Floor</span>
                      <span className="font-bold text-slate-800">
                        {[selectedBedDetails.buildingName, selectedBedDetails.floorName].filter(Boolean).join(" • ") || "Default Location"}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-center">
                  <p className="text-[11px] text-slate-500">
                    Choose an available bed from the list above to view details.
                  </p>
                </div>
              )}
            </div>

            {/* Step 2: Resident Selection */}
            <div className="p-5 bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-xs border border-orange-100">
                  2
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Select Resident User</h3>
                  <p className="text-[11px] text-slate-500">Pick from tenant users registry</p>
                </div>
              </div>

              {/* Resident Search Bar */}
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Search resident by name or mobile..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              {/* Resident Selector */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-bold text-slate-700">
                    Resident Account <span className="text-rose-500">*</span>
                  </label>
                  <label className="text-[11px] text-slate-500 flex items-center gap-1.5 cursor-pointer select-none hover:text-slate-800 transition">
                    <input
                      type="checkbox"
                      checked={showAllocatedUsers}
                      onChange={(e) => setShowAllocatedUsers(e.target.checked)}
                      className="rounded text-orange-600 focus:ring-orange-500 cursor-pointer"
                    />
                    <span>Show already assigned</span>
                  </label>
                </div>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-semibold"
                >
                  <option value="" disabled>
                    -- Choose Resident ({filteredUsers.length} available) --
                  </option>
                  {filteredUsers.map((u) => {
                    const fullName = u.profile?.firstName
                      ? `${u.profile.firstName} ${u.profile.lastName || ""}`.trim()
                      : u.mobile;
                    const isAlloc = allocatedUserIdSet.has(String(u._id));
                    const bedNum = u.currentAllocation?.bed?.bedNumber;
                    const roomNum = u.currentAllocation?.room?.roomNumber;
                    const allocTag = isAlloc
                      ? ` • [ASSIGNED: ${bedNum ? `${bedNum} (Room ${roomNum || ""})` : "Bed assigned"}]`
                      : "";

                    return (
                      <option key={u._id} value={u._id}>
                        {fullName} ({u.mobile}) - {u.status}{allocTag}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* User Details Summary Card */}
              {selectedUser ? (
                <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200/90 space-y-2 text-xs animate-in fade-in duration-150">
                  <div className="flex justify-between items-center pb-2 border-b border-orange-200/60">
                    <span className="text-slate-500 font-medium">Resident:</span>
                    <span className="font-bold text-slate-900">
                      {selectedUser.profile?.firstName
                        ? `${selectedUser.profile.firstName} ${selectedUser.profile.lastName || ""}`.trim()
                        : "Profile Pending"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Mobile Number:</span>
                    <span className="font-semibold text-slate-800">{selectedUser.mobile}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Role & Status:</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-white text-orange-700 border border-orange-200">
                      {selectedUser.role} • {selectedUser.status}
                    </span>
                  </div>

                  {allocatedUserIdSet.has(String(selectedUser._id)) && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-center gap-2 mt-2">
                      <AlertCircle size={14} className="text-amber-600 shrink-0" />
                      <span>
                        <b>Notice:</b> This resident already has an assigned bed (
                        <b>{selectedUser.currentAllocation?.bed?.bedNumber || "Assigned Bed"}</b> in{" "}
                        <b>Room {selectedUser.currentAllocation?.room?.roomNumber || ""}</b>).
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-center">
                  <p className="text-[11px] text-slate-500">
                    Select an eligible resident user from the list.
                  </p>
                </div>
              )}
            </div>

            {/* Step 3: Financial & Lease Terms */}
            <div className="p-5 bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-xs border border-orange-100">
                  3
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Commercial Terms</h3>
                  <p className="text-[11px] text-slate-500">Rent, deposit & billing day</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Monthly Rent */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Monthly Rent (INR) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    placeholder="e.g. 8500"
                    value={rentAmount}
                    onChange={(e) =>
                      setRentAmount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-bold"
                  />
                </div>

                {/* Security Deposit */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Deposit Amount (INR) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 10000"
                    value={depositAmount}
                    onChange={(e) =>
                      setDepositAmount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-bold"
                  />
                </div>

                {/* Maintenance (Optional, default 0) */}
                <div className="space-y-1 sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">
                      Maintenance (INR)
                    </label>
                    <span className="text-[10px] text-slate-400 font-medium">Optional (Default: 0)</span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    placeholder="0 (Optional)"
                    value={maintenanceAmount}
                    onChange={(e) =>
                      setMaintenanceAmount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-semibold"
                  />
                </div>
              </div>

              {/* Rent Due Day Calendar Date Picker (1 to 31) */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Calendar size={14} className="text-orange-600" />
                    <span>
                      Rent Due Day <span className="text-rose-500">*</span>
                    </span>
                  </label>
                  <span className="text-[11px] font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-lg border border-orange-200">
                    {getOrdinalSuffix(dueDayOfMonth)} of each month
                  </span>
                </div>

                {/* Quick Presets */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Quick:</span>
                  {[1, 5, 7, 10, 15].map((presetDay) => (
                    <button
                      key={presetDay}
                      type="button"
                      onClick={() => setDueDayOfMonth(presetDay)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                        dueDayOfMonth === presetDay
                          ? "bg-orange-600 text-white font-bold shadow-2xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                      }`}
                    >
                      {getOrdinalSuffix(presetDay)}
                    </button>
                  ))}
                </div>

                {/* Calendar Day Picker Grid (Days 1 to 31) */}
                <div className="p-3 bg-slate-50/90 border border-slate-200/90 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium">
                    <span>Select Calendar Date</span>
                    <span className="font-mono text-orange-600 font-bold">
                      Day {dueDayOfMonth} ({getOrdinalSuffix(dueDayOfMonth)})
                    </span>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center">
                    {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                      const isSelected = dueDayOfMonth === day;
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => setDueDayOfMonth(day)}
                          className={`h-7 rounded-lg text-xs font-semibold flex items-center justify-center transition cursor-pointer ${
                            isSelected
                              ? "bg-orange-600 text-white font-black shadow-xs ring-2 ring-orange-500/30 scale-105"
                              : "bg-white hover:bg-orange-50 hover:text-orange-700 text-slate-700 border border-slate-200/80"
                          }`}
                          title={`Set recurring rent due day to ${getOrdinalSuffix(day)}`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-400 text-center">
                    Click any date from 1 to 31 to schedule recurring rent invoice due day.
                  </p>
                </div>
              </div>

              {/* Remarks */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Remarks / Notes <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Initial payment received via UPI, key issued"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              {/* Action Button */}
              <button
                type="submit"
                disabled={isSubmitting || !selectedBedId || !selectedUserId}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-extrabold shadow-md shadow-orange-500/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Allocating Bed & Setting Up Billing...</span>
                  </>
                ) : (
                  <>
                    <UserCheck size={16} />
                    <span>Confirm & Allocate Bed</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      ) : (
        /* Active Allocations & Releases Table */
        <div className="space-y-4">
          {/* Search bar */}
          <div className="p-4 bg-white rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search by bed, room, floor, building, property, or resident..."
                value={occupiedSearchQuery}
                onChange={(e) => setOccupiedSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>

            <div className="text-xs font-bold text-slate-600">
              {filteredOccupiedBeds.length} Occupied Beds
            </div>
          </div>

          {filteredOccupiedBeds.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto border border-orange-100">
                <BedDouble size={24} />
              </div>
              <h3 className="text-sm font-bold text-slate-800">No Occupied Beds</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                There are currently no beds marked as OCCUPIED matching your query.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Bed, Room & Location</th>
                      <th className="px-5 py-3.5">Assigned Resident</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Financial Terms</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOccupiedBeds.map((bed) => {
                      const details = getBedDetails(bed);
                      const occupant = getOccupantDetails(bed);

                      return (
                        <tr key={bed._id} className="hover:bg-slate-50/70 transition">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-xs border border-orange-100 shrink-0">
                                <BedDouble size={16} />
                              </div>
                              <div>
                                <span className="font-bold text-slate-900 block">
                                  {bed.bedNumber} • {details?.roomNumber || "Room"}
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  {[details?.floorName, details?.buildingName, details?.propertyName]
                                    .filter(Boolean)
                                    .join(" • ") || "Default Location"}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-orange-100/70 text-orange-700 flex items-center justify-center font-bold text-xs border border-orange-200 shrink-0">
                                {occupant.name[0] || "U"}
                              </div>
                              <div>
                                <span className="font-bold text-slate-900 block">{occupant.name}</span>
                                {occupant.mobile ? (
                                  <span className="text-[11px] text-slate-500 font-mono">
                                    {occupant.mobile}
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-slate-400 italic">No mobile recorded</span>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                              {bed.status}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            {(() => {
                              const rent =
                                occupant.user?.currentAllocation?.bed?.rentAmount ??
                                bed.allocation?.rentAmount ??
                                bed.rentAmount;
                              const dueDay =
                                occupant.user?.currentAllocation?.bed?.dueDayOfMonth ??
                                bed.allocation?.dueDayOfMonth ??
                                bed.dueDayOfMonth;
                              const deposit =
                                occupant.user?.currentAllocation?.bed?.depositAmount ??
                                bed.allocation?.depositAmount ??
                                bed.depositAmount;

                              return rent ? (
                                <div className="space-y-0.5 text-[11px]">
                                  <span className="font-bold text-emerald-700 block">
                                    ₹{Number(rent).toLocaleString()} / month
                                  </span>
                                  <div className="flex items-center gap-1.5 text-slate-500 text-[10px]">
                                    {dueDay && <span>Due {getOrdinalSuffix(Number(dueDay))}</span>}
                                    {deposit ? (
                                      <>
                                        <span>•</span>
                                        <span>₹{Number(deposit).toLocaleString()} Deposit</span>
                                      </>
                                    ) : null}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-slate-400 italic text-[11px]">Active Lease</span>
                              );
                            })()}
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              onClick={() => {
                                setActiveBedToRelease(bed);
                                setIsReleaseModalOpen(true);
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition flex items-center gap-1.5 ml-auto cursor-pointer shadow-2xs"
                            >
                              <UserMinus size={13} />
                              <span>Release Bed</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Release Modal */}
      <ReleaseBedModal
        isOpen={isReleaseModalOpen}
        onClose={() => {
          setIsReleaseModalOpen(false);
          setActiveBedToRelease(null);
        }}
        bed={activeBedToRelease}
        occupantName={activeBedToRelease ? getOccupantDetails(activeBedToRelease).name : undefined}
        onSuccess={loadAllocationData}
      />
    </div>
  );
};

export default BedAllocationPage;
