import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import {
  BedDouble,
  RefreshCw,
  Search,
  UserCheck,
  UserMinus,
  Compass,
  Layers,
  Sun,
  ArrowLeftRight,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { Bed, Room, Floor, Building } from "../../../types/roomBed.types";
import { getEffectiveRoomSharingLabel } from "../../../types/roomBed.types";
import type { PgResidentUser } from "../../../types/management.types";
import { useActiveProperty } from "../../../utils/useActiveProperty";
import { getPropertiesAPI } from "../../properties/propertyAPI";
import { getBuildingsAPI } from "../../buildings/buildingsAPI";
import { getFloorsAPI } from "../../floors/floorsAPI";
import { getRoomsAPI } from "../../rooms/roomsAPI";
import { getPropertyCode } from "../../properties/propertyUtils";
import {
  useGetBedsQuery,
  useAllocateBedMutation,
  useLazyGetBedCheckoutSummaryQuery,
  useLazyGetDepositByIdQuery,
} from "../../../Redux/services/residozApi";
import { getPgUsersAPI } from "../../pgAdmin/pgAdminAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import { ReleaseBedModal } from "../../beds/components/ReleaseBedModal";
import { TransferBedModal } from "../../beds/components/TransferBedModal";
import { DepositRefundModal } from "../../deposits/components/DepositRefundModal";
import type { DepositRecord } from "../../../types/deposit.types";
import { LocationBreadcrumb } from "../components/LocationBreadcrumb";
import { RoomSelectionCards } from "../components/RoomSelectionCards";
import { PhysicalRoomCanvas } from "../components/PhysicalRoomCanvas";
import { BedSelectionList } from "../components/BedSelectionList";
import { SelectedBedSummaryPanel } from "../components/SelectedBedSummaryPanel";
import { AssignResidentModal } from "../components/AssignResidentModal";
import { PageLoader } from "../../../components/common/PageLoader";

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

export const BedAllocationPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const preselectedBedId = searchParams.get("bedId") || "";
  const preselectedUserId = searchParams.get("userId") || "";
  const preselectedPropertyId = searchParams.get("propertyId") || "";
  const initialTab = searchParams.get("tab") === "occupied" ? "occupied" : "allocate";
  const initialSearch = searchParams.get("search") || "";

  // Active Tab: "allocate" (Visual Room & Bed Allocation) vs "occupied" (Active Allocations & Releases)
  const [activeTab, setActiveTab] = useState<"allocate" | "occupied">(initialTab);

  // Centered Assign Resident Modal state
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  // Registry states
  const [properties, setProperties] = useState<Property[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [users, setUsers] = useState<PgResidentUser[]>([]);

  // Beds from RTK Query
  const { data: allBedsRes } = useGetBedsQuery();
  const { data: occupiedBedsRes } = useGetBedsQuery({ status: "OCCUPIED" });
  const allBeds: Bed[] = useMemo(
    () => (allBedsRes?.success && Array.isArray(allBedsRes.data) ? allBedsRes.data : []),
    [allBedsRes],
  );
  const occupiedBeds: Bed[] = useMemo(
    () =>
      occupiedBedsRes?.success && Array.isArray(occupiedBedsRes.data)
        ? occupiedBedsRes.data
        : [],
    [occupiedBedsRes],
  );
  const [allocateBed] = useAllocateBedMutation();
  const [triggerGetBedCheckoutSummary] = useLazyGetBedCheckoutSummaryQuery();
  const [triggerGetDepositById] = useLazyGetDepositByIdQuery();

  // Selection states
  const {
    activePropertyId: globalActivePropertyId,
    setActivePropertyId: setGlobalActivePropertyId,
  } = useActiveProperty();
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("");
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>("");
  const [selectedFloorId, setSelectedFloorId] = useState<string>("");
  const [selectedRoomId, setSelectedRoomId] = useState<string>("");
  const [selectedBedId, setSelectedBedId] = useState<string>(preselectedBedId);
  const [selectedUserId, setSelectedUserId] = useState<string>(preselectedUserId);

  // Financial terms state
  const [rentAmount, setRentAmount] = useState<number | "">("");
  const [depositAmount, setDepositAmount] = useState<number | "">("");
  const [maintenanceAmount, setMaintenanceAmount] = useState<number | "">("");
  const [dueDayOfMonth, setDueDayOfMonth] = useState<number | "">(() => new Date().getDate());
  const [remarks, setRemarks] = useState<string>("");

  // Search & filter states
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [occupiedSearchQuery, setOccupiedSearchQuery] = useState(initialSearch);
  const [showAllocatedUsers, setShowAllocatedUsers] = useState(false);

  // Loading & submission states
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Release modal states
  const [isReleaseModalOpen, setIsReleaseModalOpen] = useState(false);
  const [activeBedToRelease, setActiveBedToRelease] = useState<Bed | null>(null);

  // Transfer modal states
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [activeBedToTransfer, setActiveBedToTransfer] = useState<Bed | null>(null);

  // Deposit refund modal states for Scenario A
  const [isDepositRefundModalOpen, setIsDepositRefundModalOpen] = useState(false);
  const [activeDepositForRefund, setActiveDepositForRefund] = useState<DepositRecord | null>(null);
  const [activeBedForRefund, setActiveBedForRefund] = useState<Bed | null>(null);
  const [checkingBedId, setCheckingBedId] = useState<string | null>(null);

  // Lookup maps for O(1) resolution
  const propertyMap = useMemo(() => new Map(properties.map((p) => [p._id, p])), [properties]);
  const buildingMap = useMemo(() => new Map(buildings.map((b) => [b._id, b])), [buildings]);
  const floorMap = useMemo(() => new Map(floors.map((f) => [f._id, f])), [floors]);
  const roomMap = useMemo(() => new Map(rooms.map((r) => [r._id, r])), [rooms]);
  const userMap = useMemo(() => new Map(users.map((u) => [u._id, u])), [users]);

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

      const propertyName =
        property?.name || (typeof bed.propertyId === "object" ? bed.propertyId?.name : "") || "Sunrise PG";
      const buildingName =
        building?.name || (typeof bed.buildingId === "object" ? bed.buildingId?.name : "") || "Building 1";
      const floorName = floor?.name
        ? floor.name
        : floor?.floorNumber !== undefined
        ? `Floor ${floor.floorNumber}`
        : "Floor 1";
      const roomNumber = room?.roomNumber ? String(room.roomNumber) : "101";
      const roomType = room?.roomType
        ? String(room.roomType).replace(/_/g, " ")
        : "Double Sharing";

      return {
        propertyName,
        buildingName,
        floorName,
        roomNumber,
        roomType,
        propertyId: property?._id || pId,
        buildingId: building?._id || bId,
        floorId: floor?._id || fId,
        roomId: room?._id || rId,
      };
    },
    [propertyMap, buildingMap, floorMap, roomMap],
  );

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

  // Robust occupant resolver for occupied beds
  const getOccupantDetails = useCallback(
    (bed: Bed) => {
      // 1. Direct reverse lookup from users' currentAllocation by bed ID
      const userFromAlloc = bedIdToUserMap.get(String(bed._id));
      if (userFromAlloc) {
        const fn = userFromAlloc.profile?.firstName || "";
        const ln = userFromAlloc.profile?.lastName || "";
        const name = `${fn} ${ln}`.trim() || formatPhoneDisplay(userFromAlloc.mobile) || "Resident";
        return { name, mobile: formatPhoneDisplay(userFromAlloc.mobile), user: userFromAlloc };
      }

      // 2. Direct fields from bed (residentFullName or residentName)
      const directName =
        (bed as any).residentFullName ||
        (bed as any).residentName ||
        (bed as any).resident?.fullName;
      if (directName && typeof directName === "string" && directName.trim()) {
        return { name: directName.trim(), mobile: "", user: null };
      }

      // 3. Fallback: match by bedNumber and room from users' currentAllocation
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
            const name = `${fn} ${ln}`.trim() || formatPhoneDisplay(u.mobile) || "Resident";
            return { name, mobile: formatPhoneDisplay(u.mobile), user: u };
          }
        }
      }

      // 4. If populated object on bed.userId
      if (typeof bed.userId === "object" && bed.userId) {
        const fn = bed.userId.profile?.firstName || "";
        const ln = bed.userId.profile?.lastName || "";
        const name = `${fn} ${ln}`.trim() || formatPhoneDisplay(bed.userId.mobile) || "Resident";
        return { name, mobile: formatPhoneDisplay(bed.userId.mobile), user: bed.userId as any };
      }

      // 5. If populated on bed.allocation.userId
      if (typeof bed.allocation?.userId === "object" && bed.allocation.userId) {
        const u = bed.allocation.userId as any;
        const fn = u.profile?.firstName || "";
        const ln = u.profile?.lastName || "";
        const name = `${fn} ${ln}`.trim() || formatPhoneDisplay(u.mobile) || "Resident";
        return { name, mobile: formatPhoneDisplay(u.mobile), user: u };
      }

      // 6. If raw string ID on userId, allocatedTo, or allocation.userId
      const rawUserId =
        (typeof bed.userId === "string" ? bed.userId : null) ||
        (typeof bed.allocatedTo === "string" ? bed.allocatedTo : null) ||
        (typeof bed.allocation?.userId === "string" ? bed.allocation.userId : null);

      if (rawUserId) {
        const matchedUser = userMap.get(rawUserId);
        if (matchedUser) {
          const fn = matchedUser.profile?.firstName || "";
          const ln = matchedUser.profile?.lastName || "";
          const name = `${fn} ${ln}`.trim() || formatPhoneDisplay(matchedUser.mobile) || "Resident";
          return { name, mobile: formatPhoneDisplay(matchedUser.mobile), user: matchedUser };
        }
      }

      return { name: "Resident", mobile: "", user: null };
    },
    [bedIdToUserMap, users, roomMap, userMap],
  );

  // Occupant Name resolver helper for bed tiles
  const getBedOccupantName = useCallback(
    (bed: Bed) => {
      const occupant = getOccupantDetails(bed);
      return occupant.name && occupant.name !== "Resident" ? occupant.name : null;
    },
    [getOccupantDetails],
  );

  // 1. Fetch properties, buildings, floors, rooms, beds, users
  const loadAllocationData = useCallback(async () => {
    setIsLoading(true);
    setFormError(null);
    try {
      const [
        propsRes,
        buildingsRes,
        floorsRes,
        roomsRes,
        usersRes,
      ] = await Promise.allSettled([
        getPropertiesAPI(),
        getBuildingsAPI(),
        getFloorsAPI(),
        getRoomsAPI(),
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

  // Sync preselected query params if present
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

  // Cascading hierarchy selection handlers (synced with global navbar PG switcher)
  const handleSelectProperty = useCallback(
    (pId: string, syncGlobal = true) => {
      setSelectedPropertyId(pId);
      if (syncGlobal && pId) {
        setGlobalActivePropertyId(pId);
      }

      // Find first building of this property
      const propBuildings = buildings.filter((b) => {
        const bpId = typeof b.propertyId === "object" ? b.propertyId?._id : b.propertyId;
        return String(bpId) === String(pId);
      });
      const firstBldgId = propBuildings[0]?._id || "";
      setSelectedBuildingId(firstBldgId);

      // Find first floor
      const bldgFloors = floors.filter((f) => {
        const fpId = typeof f.propertyId === "object" ? f.propertyId?._id : f.propertyId;
        const fbId = typeof f.buildingId === "object" ? f.buildingId?._id : f.buildingId;
        if (firstBldgId && fbId && String(fbId) !== String(firstBldgId)) return false;
        if (fpId && String(fpId) !== String(pId)) return false;
        return true;
      });
      const firstFloorId = bldgFloors[0]?._id || "";
      setSelectedFloorId(firstFloorId);

      // Find first room
      const floorRooms = rooms.filter((r) => {
        const rpId = typeof r.propertyId === "object" ? r.propertyId?._id : r.propertyId;
        const rbId = typeof r.buildingId === "object" ? r.buildingId?._id : r.buildingId;
        const rfId = typeof r.floorId === "object" ? r.floorId?._id : r.floorId;
        if (firstFloorId && rfId && String(rfId) !== String(firstFloorId)) return false;
        if (firstBldgId && rbId && String(rbId) !== String(firstBldgId)) return false;
        if (rpId && String(rpId) !== String(pId)) return false;
        return true;
      });
      const firstRoomId = floorRooms[0]?._id || "";
      setSelectedRoomId(firstRoomId);

      if (firstRoomId) {
        const roomBeds = allBeds.filter((b) => {
          const rId = typeof b.roomId === "object" ? b.roomId?._id : b.roomId;
          return String(rId) === String(firstRoomId);
        });
        const firstAvail = roomBeds.find((b) => b.status === "AVAILABLE") || roomBeds[0];
        setSelectedBedId(firstAvail ? firstAvail._id : "");
      } else {
        setSelectedBedId("");
      }
    },
    [buildings, floors, rooms, allBeds]
  );

  const handleSelectBuilding = useCallback(
    (bId: string) => {
      setSelectedBuildingId(bId);

      const bldgFloors = floors.filter((f) => {
        const fbId = typeof f.buildingId === "object" ? f.buildingId?._id : f.buildingId;
        return String(fbId) === String(bId);
      });
      const firstFloorId = bldgFloors[0]?._id || "";
      setSelectedFloorId(firstFloorId);

      const floorRooms = rooms.filter((r) => {
        const rfId = typeof r.floorId === "object" ? r.floorId?._id : r.floorId;
        const rbId = typeof r.buildingId === "object" ? r.buildingId?._id : r.buildingId;
        if (firstFloorId && rfId && String(rfId) !== String(firstFloorId)) return false;
        if (rbId && String(rbId) !== String(bId)) return false;
        return true;
      });
      const firstRoomId = floorRooms[0]?._id || "";
      setSelectedRoomId(firstRoomId);

      if (firstRoomId) {
        const roomBeds = allBeds.filter((b) => {
          const rId = typeof b.roomId === "object" ? b.roomId?._id : b.roomId;
          return String(rId) === String(firstRoomId);
        });
        const firstAvail = roomBeds.find((b) => b.status === "AVAILABLE") || roomBeds[0];
        setSelectedBedId(firstAvail ? firstAvail._id : "");
      } else {
        setSelectedBedId("");
      }
    },
    [floors, rooms, allBeds]
  );

  const handleSelectFloor = useCallback(
    (fId: string) => {
      setSelectedFloorId(fId);

      const floorRooms = rooms.filter((r) => {
        const rfId = typeof r.floorId === "object" ? r.floorId?._id : r.floorId;
        return String(rfId) === String(fId);
      });
      const firstRoomId = floorRooms[0]?._id || "";
      setSelectedRoomId(firstRoomId);

      if (firstRoomId) {
        const roomBeds = allBeds.filter((b) => {
          const rId = typeof b.roomId === "object" ? b.roomId?._id : b.roomId;
          return String(rId) === String(firstRoomId);
        });
        const firstAvail = roomBeds.find((b) => b.status === "AVAILABLE") || roomBeds[0];
        setSelectedBedId(firstAvail ? firstAvail._id : "");
      } else {
        setSelectedBedId("");
      }
    },
    [rooms, allBeds]
  );

  const hasInitializedDefaults = useRef(false);

  // Handle automatic hierarchy defaults (cascade Property -> Building -> Floor -> Room)
  useEffect(() => {
    if (properties.length === 0) return;
    if (hasInitializedDefaults.current) return;

    // 1. If preselected bed exists in query params, resolve its full location chain
    if (preselectedBedId && allBeds.length > 0) {
      const targetBed = allBeds.find((b) => b._id === preselectedBedId);
      if (targetBed) {
        const details = getBedDetails(targetBed);
        if (details) {
          if (details.propertyId) setSelectedPropertyId(String(details.propertyId));
          if (details.buildingId) setSelectedBuildingId(String(details.buildingId));
          if (details.floorId) setSelectedFloorId(String(details.floorId));
          if (details.roomId) setSelectedRoomId(String(details.roomId));
          setSelectedBedId(targetBed._id);
          hasInitializedDefaults.current = true;
          return;
        }
      }
    }

    // 2. If preselected propertyId exists in query params
    if (preselectedPropertyId) {
      const targetProp = properties.find((p) => String(p._id) === String(preselectedPropertyId));
      if (targetProp) {
        handleSelectProperty(targetProp._id);
        hasInitializedDefaults.current = true;
        return;
      }
    }

    // 3. If preselected user exists, resolve their property (by propertyId, propertyCode, currentProperty)
    if (preselectedUserId && users.length > 0) {
      const targetUser = users.find((u) => String(u._id) === String(preselectedUserId));
      if (targetUser) {
        const propCode = (
          targetUser.propertyCode ||
          (targetUser as any).property_code ||
          targetUser.profile?.propertyCode ||
          ""
        ).trim().toUpperCase();
        const propId =
          targetUser.propertyId ||
          (targetUser as any).property_id ||
          targetUser.currentProperty?._id ||
          targetUser.profile?.propertyId;

        const matchedProp = properties.find((p) => {
          if (propId && String(p._id) === String(propId)) return true;
          if (propCode && (getPropertyCode(p).toUpperCase() === propCode || (p.code || "").toUpperCase() === propCode))
            return true;
          return false;
        });

        if (matchedProp) {
          handleSelectProperty(matchedProp._id);
          hasInitializedDefaults.current = true;
          return;
        }
      }
    }

    // 4. Default to global active property if set, else first property
    if (!selectedPropertyId) {
      const preferredPropId =
        globalActivePropertyId &&
        properties.some((p) => String(p._id) === String(globalActivePropertyId))
          ? globalActivePropertyId
          : properties[0]._id;
      handleSelectProperty(preferredPropId, false);
      hasInitializedDefaults.current = true;
    }
  }, [
    properties,
    allBeds,
    users,
    preselectedBedId,
    preselectedUserId,
    preselectedPropertyId,
    selectedPropertyId,
    globalActivePropertyId,
    getBedDetails,
    handleSelectProperty,
  ]);

  // Sync changes made in the top navbar PG switcher down into this page
  useEffect(() => {
    if (!hasInitializedDefaults.current) return;
    if (!globalActivePropertyId) return;
    if (String(globalActivePropertyId) === String(selectedPropertyId)) return;
    if (properties.some((p) => String(p._id) === String(globalActivePropertyId))) {
      handleSelectProperty(globalActivePropertyId, false);
    }
  }, [globalActivePropertyId, selectedPropertyId, properties, handleSelectProperty]);

  // Filter rooms by selected property, building, floor
  const currentFloorRooms = useMemo(() => {
    return rooms.filter((r) => {
      const pId = typeof r.propertyId === "object" ? r.propertyId?._id : r.propertyId;
      const bId = typeof r.buildingId === "object" ? r.buildingId?._id : r.buildingId;
      const fId = typeof r.floorId === "object" ? r.floorId?._id : r.floorId;

      if (selectedFloorId && fId && String(fId) !== String(selectedFloorId)) return false;
      if (selectedBuildingId && bId && String(bId) !== String(selectedBuildingId)) return false;
      if (selectedPropertyId && pId && String(pId) !== String(selectedPropertyId)) return false;
      return true;
    });
  }, [rooms, selectedPropertyId, selectedBuildingId, selectedFloorId]);

  // When currentFloorRooms changes, ensure selectedRoomId is valid
  useEffect(() => {
    if (currentFloorRooms.length > 0) {
      const exists = currentFloorRooms.some((r) => r._id === selectedRoomId);
      if (!exists) {
        setSelectedRoomId(currentFloorRooms[0]._id);
      }
    } else {
      setSelectedRoomId("");
    }
  }, [currentFloorRooms, selectedRoomId]);

  // Active room entity
  const selectedRoom = useMemo(() => {
    return rooms.find((r) => r._id === selectedRoomId) || null;
  }, [rooms, selectedRoomId]);

  // All configured bed records inside the selected room
  const bedsInSelectedRoom = useMemo(() => {
    if (!selectedRoomId) return [];
    return allBeds.filter((b) => {
      const rId = typeof b.roomId === "object" ? b.roomId?._id : b.roomId;
      return rId === selectedRoomId;
    });
  }, [allBeds, selectedRoomId]);

  // Count available beds in the selected room
  const availableBedsInSelectedRoom = useMemo(() => {
    return bedsInSelectedRoom.filter((b) => b.status === "AVAILABLE");
  }, [bedsInSelectedRoom]);

  // Active selected bed entity
  const selectedBed = useMemo(() => {
    if (!selectedBedId) return null;
    return allBeds.find((b) => b._id === selectedBedId) || null;
  }, [allBeds, selectedBedId]);

  // When switching rooms, keep the selected bed if it belongs to the newly selected room.
  // Otherwise, default to the first available bed (or first bed in the room).
  useEffect(() => {
    if (bedsInSelectedRoom.length > 0) {
      const currentBedInRoom = bedsInSelectedRoom.find((b) => b._id === selectedBedId);
      if (!currentBedInRoom) {
        const firstAvail = bedsInSelectedRoom.find((b) => b.status === "AVAILABLE") || bedsInSelectedRoom[0];
        setSelectedBedId(firstAvail ? firstAvail._id : "");
      }
    } else {
      setSelectedBedId("");
    }
  }, [selectedRoomId, bedsInSelectedRoom]);

  // Selected bed location details
  const selectedBedDetails = useMemo(() => {
    if (!selectedBed) {
      // Fallback details from active room & hierarchy
      const prop = propertyMap.get(selectedPropertyId);
      const bldg = buildingMap.get(selectedBuildingId);
      const flr = floorMap.get(selectedFloorId);
      return {
        propertyName: prop?.name || "Sunrise PG",
        buildingName: bldg?.name || "Building 1",
        floorName: flr?.name || (flr?.floorNumber !== undefined ? `Floor ${flr.floorNumber}` : "Floor 1"),
        roomNumber: selectedRoom?.roomNumber ? String(selectedRoom.roomNumber) : "101",
        roomType: selectedRoom?.roomType ? String(selectedRoom.roomType).replace(/_/g, " ") : "Double Sharing",
      };
    }
    return getBedDetails(selectedBed);
  }, [selectedBed, getBedDetails, propertyMap, buildingMap, floorMap, selectedPropertyId, selectedBuildingId, selectedFloorId, selectedRoom]);

  // Auto-populate financial terms from bed record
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
    }
  }, [selectedBed]);

  // Set of user IDs that already have an allocated bed
  const allocatedUserIdSet = useMemo(() => {
    const set = new Set<string>();
    for (const u of users) {
      if (u.currentAllocation && u.currentAllocation.bed) {
        set.add(String(u._id));
      }
    }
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

  // Filtered users for resident selector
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

  // Selected user entity
  const selectedUser = useMemo(() => {
    return users.find((u) => u._id === selectedUserId) || null;
  }, [users, selectedUserId]);

  // Filter occupied beds with search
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

  // Compute occupant details for the selected bed (if occupied)
  const selectedOccupant = useMemo(() => {
    if (!selectedBed || selectedBed.status !== "OCCUPIED") return null;
    return getOccupantDetails(selectedBed);
  }, [selectedBed, getOccupantDetails]);

  // Handle bed selection click (allow both available and occupied beds to be selected)
  const handleSelectBed = (bed: Bed) => {
    setSelectedBedId(bed._id);
  };

  // Submit allocation
  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Form validations
    if (!selectedBedId) {
      setFormError("Please select an available bed to allocate.");
      return;
    }
    if (selectedBed?.status !== "AVAILABLE") {
      setFormError("The selected bed is occupied and cannot be re-allocated.");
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
    if (!dueDayOfMonth || Number(dueDayOfMonth) < 1 || Number(dueDayOfMonth) > 31) {
      setFormError("Please select a rent due day of the month.");
      return;
    }

    const residentName = selectedUser?.profile?.firstName
      ? `${selectedUser.profile.firstName} ${selectedUser.profile.lastName || ""}`.trim()
      : formatPhoneDisplay(selectedUser?.mobile) || "Selected Resident";

    setIsSubmitting(true);
    try {
      const payload: any = {
        userId: selectedUserId,
        rentAmount: Number(rentAmount),
        depositAmount: Number(depositAmount),
        maintenanceAmount: maintenanceAmount === "" ? 0 : Number(maintenanceAmount),
        dueDayOfMonth: Number(dueDayOfMonth),
        remarks: remarks.trim() || undefined,
      };

      const res = await allocateBed({
        bedId: selectedBedId,
        payload,
      }).unwrap();

      if (res.success) {
        const allocatedUserId = selectedUserId;
        const allocatedBedNumber = selectedBed?.bedNumber || "Assigned Bed";
        const allocatedResidentName = residentName;
        const hasSecurityDeposit = Number(depositAmount) > 0;

        // Close modal first
        setIsAssignModalOpen(false);

        // Reset form & state
        setSelectedBedId("");
        setSelectedUserId("");
        setRentAmount("");
        setDepositAmount("");
        setMaintenanceAmount("");
        setDueDayOfMonth(new Date().getDate());
        setRemarks("");
        setSearchParams({});

        // Reload fresh registry data
        loadAllocationData();

        const result = await Swal.fire({
          icon: "success",
          title: "Bed Assigned Successfully",
          html: `
            <div class="text-left space-y-2 mt-1">
              <p class="text-xs text-slate-700">
                <b>Bed ${allocatedBedNumber}</b> has been assigned to <b>${allocatedResidentName}</b>.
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
      const msg = extractApiErrorMessage(err, "Failed to allocate bed");
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Sharing type label helper (detects nested sections accurately)
  const sharingTypeLabel = useMemo(() => {
    if (!selectedRoom) return "Double Sharing";
    return getEffectiveRoomSharingLabel(selectedRoom, bedsInSelectedRoom);
  }, [selectedRoom, bedsInSelectedRoom]);

  const selectedRoomSectionNames = useMemo(() => {
    if (selectedRoom && Array.isArray(selectedRoom.sections) && selectedRoom.sections.length > 0) {
      return selectedRoom.sections.map((s) => s.name);
    }
    const seen = new Set<string>();
    for (const b of bedsInSelectedRoom) {
      if (b.sectionName) seen.add(b.sectionName);
    }
    return Array.from(seen);
  }, [selectedRoom, bedsInSelectedRoom]);

  // Release bed button logic with checkout-summary inspection
  const handleInitiateBedRelease = async (bed: Bed) => {
    setCheckingBedId(bed._id);
    try {
      const summaryRes = await triggerGetBedCheckoutSummary(bed._id).unwrap();
      const summary = (summaryRes as any)?.data?.data || summaryRes?.data || summaryRes;

      if (summary?.hasActiveDeposit) {
        // Scenario A: hasActiveDeposit = true
        // Keep backend as the source of truth for deposit data
        let actualDeposit: DepositRecord | null = summary.deposit || null;

        if (!actualDeposit && summary.depositId) {
          try {
            const depRes = await triggerGetDepositById(summary.depositId).unwrap();
            if (depRes.success && depRes.data) {
              actualDeposit = depRes.data;
            }
          } catch (fetchErr) {
            console.error("Failed to fetch deposit record by ID:", fetchErr);
          }
        }

        if (actualDeposit) {
          setActiveBedForRefund(bed);
          setActiveDepositForRefund(actualDeposit);
          setIsDepositRefundModalOpen(true);
          return;
        }
      }

      // Scenario B: hasActiveDeposit = false
      // Continue with standard bed release process
      setActiveBedToRelease(bed);
      setIsReleaseModalOpen(true);
    } catch (err: unknown) {
      console.warn("Could not retrieve checkout summary, falling back to release modal:", err);
      // Fallback safely to standard release modal
      setActiveBedToRelease(bed);
      setIsReleaseModalOpen(true);
    } finally {
      setCheckingBedId(null);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* 1. Header + Inline Tabs (compact single row) */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-[#DCE4DE]">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#17251D] tracking-tight leading-none">
            Assign Resident to Bed
          </h1>
          <p className="text-xs text-[#52635A] mt-1">
            Select a room and bed, then choose a resident and set rent details.
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center p-1 bg-[#EEF2EF] rounded-2xl w-fit border border-[#D4E0D8] shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("allocate")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              activeTab === "allocate"
                ? "bg-[#28513D] text-white shadow-xs"
                : "text-[#495E52] hover:text-[#17251D] hover:bg-white/70"
            }`}
          >
            <UserCheck size={15} />
            <span>New Bed Assignment</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("occupied")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              activeTab === "occupied"
                ? "bg-[#28513D] text-white shadow-xs"
                : "text-[#495E52] hover:text-[#17251D] hover:bg-white/70"
            }`}
          >
            <UserMinus size={15} />
            <span>Active Allocations & Releases ({occupiedBeds.length})</span>
          </button>
        </div>
      </header>

      {/* 2. Main Content based on Active Tab or Loading */}
      {isLoading ? (
        <div className="bg-white rounded-3xl border border-[#DCE4DE] shadow-2xs flex items-center justify-center min-h-[460px]">
          <PageLoader minHeight="min-h-[460px]" />
        </div>
      ) : activeTab === "allocate" ? (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Top Location Breadcrumb */}
          <LocationBreadcrumb
            properties={properties}
            buildings={buildings}
            floors={floors}
            rooms={rooms}
            selectedPropertyId={selectedPropertyId}
            selectedBuildingId={selectedBuildingId}
            selectedFloorId={selectedFloorId}
            selectedRoomId={selectedRoomId}
            onSelectProperty={handleSelectProperty}
            onSelectBuilding={handleSelectBuilding}
            onSelectFloor={handleSelectFloor}
            onSelectRoom={(rId) => {
              setSelectedRoomId(rId);
              const roomBeds = allBeds.filter((b) => {
                const bRoomId = typeof b.roomId === "object" ? b.roomId?._id : b.roomId;
                return String(bRoomId) === String(rId);
              });
              const firstAvail = roomBeds.find((b) => b.status === "AVAILABLE") || roomBeds[0];
              setSelectedBedId(firstAvail ? firstAvail._id : "");
            }}
            availableBedsCount={availableBedsInSelectedRoom.length}
            totalBedsCount={bedsInSelectedRoom.length}
          />

              {/* Step 1: Room Selection Cards */}
              <RoomSelectionCards
                rooms={currentFloorRooms}
                allBeds={allBeds}
                selectedRoomId={selectedRoomId}
                onSelectRoom={(rId) => {
                  setSelectedRoomId(rId);
                  setSelectedBedId("");
                }}
                isLoading={isLoading}
              />

              {/* Step 2: Choose a Bed & Summary View */}
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-[#28513D] text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
                    2
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#17251D] tracking-tight">
                      Choose a Bed
                    </h2>
                    <p className="text-xs text-slate-500">
                      {selectedRoom
                        ? `Room ${selectedRoom.roomNumber} • ${availableBedsInSelectedRoom.length} ${availableBedsInSelectedRoom.length === 1 ? "bed" : "beds"} available`
                        : "Select a room above to view available beds."}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Dedicated Room Layout Panel (8 cols) */}
                <div className="lg:col-span-8 bg-white rounded-3xl border border-[#DCE4DE] p-5 shadow-2xs space-y-4">
                  {/* Panel Top Header Bar */}
                  <div className="flex items-center justify-between pb-3.5 border-b border-[#E8EFEA] flex-wrap gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#17251D] leading-none">
                        {selectedRoom ? `Room ${selectedRoom.roomNumber}` : "Room Selection"}
                      </h3>
                      <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                        <p className="text-xs text-[#52635A] font-medium">
                          {sharingTypeLabel} • {bedsInSelectedRoom.length}{" "}
                          {bedsInSelectedRoom.length === 1 ? "Bed" : "Beds"}
                        </p>
                        {selectedRoomSectionNames.length > 0 && (
                          <span className="text-[#CBD5E1]">•</span>
                        )}
                        {selectedRoomSectionNames.map((name) => (
                          <span
                            key={name}
                            className="px-2 py-0.5 rounded-full bg-[#F3F6F4] border border-[#DCE4DE] text-[10px] font-bold text-[#28513D]"
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-[#52635A]">
                      {/* Floor indicator */}
                      <span className="flex items-center gap-1 font-semibold text-[#17251D] bg-[#F3F6F4] px-2.5 py-1 rounded-xl border border-[#DDE5DF]">
                        <Layers size={13} className="text-[#28513D]" />
                        <span>{selectedBedDetails?.floorName || "Floor 1"}</span>
                      </span>

                      {/* Compass indicator */}
                      <span className="flex items-center gap-1 text-slate-400 font-bold" title="Room Facing North">
                        <Compass size={14} className="text-slate-400" />
                        <span>N</span>
                      </span>

                      {/* Sunlight / amenities accent */}
                      <span className="text-amber-500" title="Natural Ventilation & Sunlight">
                        <Sun size={15} />
                      </span>
                    </div>
                  </div>

                  {/* Body: Split into Visual Floor Plan (Left) and Beds List (Right) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
                    {/* Visual Floor Plan Illustration */}
                    <div>
                      <PhysicalRoomCanvas
                        roomNumber={selectedRoom?.roomNumber ? String(selectedRoom.roomNumber) : "101"}
                        sharingType={sharingTypeLabel}
                        beds={bedsInSelectedRoom}
                        sections={selectedRoom?.sections}
                        selectedBedId={selectedBedId}
                        onSelectBed={handleSelectBed}
                        getOccupantName={getBedOccupantName}
                      />
                    </div>

                    {/* Beds in this room interactive list */}
                    <div>
                      <BedSelectionList
                        roomNumber={selectedRoom?.roomNumber ? String(selectedRoom.roomNumber) : "101"}
                        sharingType={sharingTypeLabel}
                        beds={bedsInSelectedRoom}
                        sections={selectedRoom?.sections}
                        selectedBedId={selectedBedId}
                        onSelectBed={handleSelectBed}
                        getOccupantName={getBedOccupantName}
                      />
                    </div>
                  </div>
                </div>

                {/* Right: Selected Bed Summary Panel (4 cols) */}
                <div className="lg:col-span-4">
                  <SelectedBedSummaryPanel
                    selectedBed={selectedBed}
                    bedDetails={selectedBedDetails}
                    occupantDetails={selectedOccupant}
                    onProceedToResident={() => {
                      if (selectedBed && selectedBed.status === "AVAILABLE") {
                        setIsAssignModalOpen(true);
                      }
                    }}
                    onOpenReleaseModal={(bed) => {
                      handleInitiateBedRelease(bed);
                    }}
                    isReleasing={checkingBedId === selectedBed?._id}
                    onOpenTransferModal={(bed) => {
                      setActiveBedToTransfer(bed);
                      setIsTransferModalOpen(true);
                    }}
                  />
                </div>
                </div>
              </div>

              {/* Assign Resident Centered Modal */}
              <AssignResidentModal
                isOpen={isAssignModalOpen}
                onClose={() => setIsAssignModalOpen(false)}
                selectedBed={selectedBed}
                selectedBedDetails={selectedBedDetails}
                onChangeBed={() => setIsAssignModalOpen(false)}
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
                onSubmit={handleAllocate}
                isSubmitting={isSubmitting}
                formError={formError}
                setFormError={setFormError}
                onUserCreated={(newUser) => {
                  setUsers((prev) => [newUser, ...prev]);
                  setSelectedUserId(newUser._id);
                }}
              />
        </div>
      ) : (
        /* Tab 2: Active Allocations & Releases Table */
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Search bar */}
          <div className="p-4 bg-white rounded-3xl border border-[#DCE4DE] shadow-2xs flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7D73]"
              />
              <input
                type="text"
                placeholder="Search by bed, room, floor, building, property, or resident..."
                value={occupiedSearchQuery}
                onChange={(e) => setOccupiedSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-[#DCE4DE] text-xs text-[#17251D] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D]"
              />
            </div>

            <div className="text-xs font-bold text-[#1F4A34] bg-[#EAF4EF] px-3 py-1.5 rounded-full border border-[#C6DDD0]">
              {filteredOccupiedBeds.length} Occupied Beds
            </div>
          </div>

          {filteredOccupiedBeds.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-[#DCE4DE] shadow-2xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F3F6F4] text-[#28513D] flex items-center justify-center mx-auto border border-[#DCE4DE]">
                <BedDouble size={24} />
              </div>
              <h3 className="text-sm font-bold text-[#17251D]">No Occupied Beds Found</h3>
              <p className="text-xs text-[#52635A] max-w-sm mx-auto">
                There are currently no beds marked as OCCUPIED matching your query.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-[#DCE4DE] shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-[#F2F6F3] border-b border-[#DCE4DE] text-[11px] font-bold text-[#354B3E] uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Bed, Room & Location</th>
                      <th className="px-5 py-3.5">Assigned Resident</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Financial Terms</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF1EE]">
                    {filteredOccupiedBeds.map((bed) => {
                      const details = getBedDetails(bed);
                      const occupant = getOccupantDetails(bed);

                      return (
                        <tr key={bed._id} className="hover:bg-[#F5F9F6] transition">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-[#F3F6F4] text-[#28513D] flex items-center justify-center font-bold text-xs border border-[#DCE4DE] shrink-0">
                                <BedDouble size={16} />
                              </div>
                              <div>
                                <span className="font-bold text-[#17251D] block">
                                  {bed.bedNumber} • {details?.roomNumber ? `Room ${details.roomNumber}` : "Room"}
                                </span>
                                <span className="text-[11px] text-[#52635A]">
                                  {[details?.floorName, details?.buildingName, details?.propertyName]
                                    .filter(Boolean)
                                    .join(" • ") || "Default Location"}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-[#EAF4EF] text-[#1F4A34] flex items-center justify-center font-bold text-xs border border-[#C6DDD0] shrink-0">
                                {occupant.name[0] || "U"}
                              </div>
                              <div>
                                <span className="font-bold text-[#17251D] block">{occupant.name}</span>
                                {occupant.mobile ? (
                                  <span className="text-[11px] text-[#52635A] font-mono">
                                    {occupant.mobile}
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-slate-400 italic">No mobile recorded</span>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF0EF] text-[#8F3434] border border-[#E5C2BE]">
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
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveBedToTransfer(bed);
                                  setIsTransferModalOpen(true);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-[#E8EEE7] hover:bg-[#DCE6DE] text-[#19382A] border border-[#C5D3C7] text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                              >
                                <ArrowLeftRight size={13} />
                                <span>Transfer</span>
                              </button>
                              <button
                                type="button"
                                disabled={checkingBedId === bed._id}
                                onClick={() => {
                                  handleInitiateBedRelease(bed);
                                }}
                                className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50"
                              >
                                {checkingBedId === bed._id ? (
                                  <>
                                    <RefreshCw size={13} className="animate-spin text-rose-600" />
                                    <span>Checking...</span>
                                  </>
                                ) : (
                                  <>
                                    <UserMinus size={13} />
                                    <span>Release Bed</span>
                                  </>
                                )}
                              </button>
                            </div>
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

      {/* Release Modal (Scenario B & direct release) */}
      <ReleaseBedModal
        isOpen={isReleaseModalOpen}
        onClose={() => {
          setIsReleaseModalOpen(false);
          setActiveBedToRelease(null);
        }}
        bed={activeBedToRelease}
        occupantName={activeBedToRelease ? getOccupantDetails(activeBedToRelease).name : undefined}
        roomNumber={
          activeBedToRelease
            ? getBedDetails(activeBedToRelease)?.roomNumber || selectedBedDetails?.roomNumber
            : undefined
        }
        onSuccess={loadAllocationData}
        onOpenDepositRefund={() => {
          if (activeBedToRelease) {
            handleInitiateBedRelease(activeBedToRelease);
          }
        }}
      />

      {/* Deposit Refund & Move-Out Settlement Modal (Scenario A) */}
      <DepositRefundModal
        isOpen={isDepositRefundModalOpen}
        onClose={() => {
          setIsDepositRefundModalOpen(false);
          setActiveDepositForRefund(null);
          setActiveBedForRefund(null);
        }}
        deposit={activeDepositForRefund}
        bedId={activeBedForRefund?._id}
        bedNumber={activeBedForRefund?.bedNumber}
        roomNumber={activeBedForRefund ? getBedDetails(activeBedForRefund)?.roomNumber : undefined}
        onSuccess={() => {
          loadAllocationData();
        }}
        onBedReleased={() => {
          loadAllocationData();
        }}
      />

      {/* Transfer Bed Modal (Same PG or Cross-PG) */}
      <TransferBedModal
        key={activeBedToTransfer?._id ?? "transfer-closed"}
        isOpen={isTransferModalOpen}
        onClose={() => {
          setIsTransferModalOpen(false);
          setActiveBedToTransfer(null);
        }}
        sourceBed={activeBedToTransfer}
        occupantName={
          activeBedToTransfer ? getOccupantDetails(activeBedToTransfer).name : undefined
        }
        occupantMobile={
          activeBedToTransfer ? getOccupantDetails(activeBedToTransfer).mobile : undefined
        }
        occupantUserId={
          activeBedToTransfer
            ? getOccupantDetails(activeBedToTransfer).user?._id
            : undefined
        }
        properties={properties}
        buildings={buildings}
        floors={floors}
        rooms={rooms}
        onSuccess={loadAllocationData}
      />
    </div>
  );
};

export default BedAllocationPage;
