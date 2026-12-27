import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  DoorOpen,
  Layers,
  Plus,
  RefreshCw,
  Search,
  AlertCircle,
  BedDouble,
  Building2,
  ChevronDown,
  X,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { PgResidentUser } from "../../../types/management.types";
import type {
  Building,
  Floor,
  Room,
  Bed,
  RoomStatus,
  BedStatus,
  FloorWiseData,
} from "../../../types/roomBed.types";
import { COMMON_ROOM_TYPES } from "../../../types/roomBed.types";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import { useActiveProperty } from "../../../utils/useActiveProperty";
import { getBuildingsAPI } from "../../buildings/buildingsAPI";
import { getFloorsAPI } from "../../floors/floorsAPI";
import { getPgUsersAPI } from "../../pgAdmin/pgAdminAPI";
import {
  getRoomsAPI,
  getRoomsFloorWiseAPI,
  getPropertyRoomsFloorWiseAPI,
  updateRoomAPI,
  deleteRoomAPI,
} from "../../rooms/roomsAPI";
import {
  useGetBedsQuery,
  useDeleteBedMutation,
  useLazyGetBedCheckoutSummaryQuery,
  useLazyGetDepositByIdQuery,
} from "../../../Redux/services/residozApi";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import {
  showToastSuccess,
  showToastInfo,
  showConfirmDialog,
  showErrorAlert,
} from "../../../lib/sweetalert";

import { CreateRoomModal } from "../../rooms/components/CreateRoomModal";
import { EditRoomModal } from "../../rooms/components/EditRoomModal";
import { UpdateRoomStatusModal } from "../../rooms/components/UpdateRoomStatusModal";
import { CreateBedModal } from "../../beds/components/CreateBedModal";
import { EditBedModal } from "../../beds/components/EditBedModal";
import { UpdateBedStatusModal } from "../../beds/components/UpdateBedStatusModal";
import { ReleaseBedModal } from "../../beds/components/ReleaseBedModal";
import { TransferBedModal } from "../../beds/components/TransferBedModal";
import { BedDetailsModal } from "../../beds/components/BedDetailsModal";
import { AssignBedModalWrapper } from "../../beds/components/AssignBedModalWrapper";
import { DepositRefundModal } from "../../deposits/components/DepositRefundModal";
import type { DepositRecord } from "../../../types/deposit.types";
import { RoomCard } from "../../rooms/components/RoomCard";

export const RoomsBedsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Initial params
  const initialPropertyId = searchParams.get("propertyId") || "";
  const initialBuildingId = searchParams.get("buildingId") || "";
  const initialFloorId = searchParams.get("floorId") || "";
  const initialBedStatus = (searchParams.get("bedStatus") as BedStatus | "ALL") || "ALL";
  const initialSearch = searchParams.get("search") || "";
  const initialAssignUserId = searchParams.get("assignUserId") || searchParams.get("userId") || "";

  // Data states
  const {
    activePropertyId: selectedPropertyId,
    properties: globalProperties,
    setActivePropertyId: setGlobalActivePropertyId,
  } = useActiveProperty();
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [floorWiseData, setFloorWiseData] = useState<FloorWiseData[]>([]);
  const [users, setUsers] = useState<PgResidentUser[]>([]);
  const properties: Property[] = globalProperties;

  // Lookup map of users to resolve resident names for occupied beds
  const userMap = useMemo(() => new Map(users.map((u) => [u._id, u])), [users]);

  // Robust occupant name resolver for beds
  const getBedOccupantName = useCallback(
    (bed: Bed) => {
      // 1. Direct fields from API response (e.g. residentFullName or residentName)
      const directName =
        (bed as any).residentFullName ||
        (bed as any).residentName ||
        (bed as any).resident?.fullName ||
        (bed as any).resident?.name;
      if (directName && typeof directName === "string" && directName.trim()) {
        return directName.trim();
      }

      // 2. bed.allocatedTo as an object with fullName or profile
      if (typeof bed.allocatedTo === "object" && bed.allocatedTo) {
        const alloc = bed.allocatedTo as any;
        const fullName = alloc.fullName || alloc.name;
        if (fullName && typeof fullName === "string" && fullName.trim()) {
          return fullName.trim();
        }
        const pFn = alloc.profile?.firstName || "";
        const pLn = alloc.profile?.lastName || "";
        const profileName = `${pFn} ${pLn}`.trim();
        if (profileName) return profileName;
        if (alloc.mobile) return formatPhoneDisplay(alloc.mobile);
      }

      // 3. bed.userId as an object
      if (typeof bed.userId === "object" && bed.userId) {
        const u = bed.userId as any;
        const fullName = u.fullName || u.name;
        if (fullName && typeof fullName === "string" && fullName.trim()) {
          return fullName.trim();
        }
        const pFn = u.profile?.firstName || "";
        const pLn = u.profile?.lastName || "";
        const profileName = `${pFn} ${pLn}`.trim();
        if (profileName) return profileName;
        if (u.mobile) return formatPhoneDisplay(u.mobile);
      }

      // 4. bed.allocation?.userId as an object
      if (typeof bed.allocation?.userId === "object" && bed.allocation.userId) {
        const u = bed.allocation.userId as any;
        const fullName = u.fullName || u.name;
        if (fullName && typeof fullName === "string" && fullName.trim()) {
          return fullName.trim();
        }
        const pFn = u.profile?.firstName || "";
        const pLn = u.profile?.lastName || "";
        const profileName = `${pFn} ${pLn}`.trim();
        if (profileName) return profileName;
        if (u.mobile) return formatPhoneDisplay(u.mobile);
      }

      // 5. Look up by user ID in userMap
      const rawUserId =
        (typeof bed.userId === "object" ? bed.userId?._id : bed.userId) ||
        (typeof bed.allocatedTo === "object" ? (bed.allocatedTo as any)?._id : bed.allocatedTo) ||
        (typeof bed.allocation?.userId === "object" ? (bed.allocation.userId as any)?._id : bed.allocation?.userId);

      if (rawUserId && typeof rawUserId === "string") {
        const matched = userMap.get(rawUserId);
        if (matched) {
          const fn = (matched as any).fullName || (matched as any).name;
          if (fn && typeof fn === "string" && fn.trim()) return fn.trim();
          const pFn = matched.profile?.firstName || "";
          const pLn = matched.profile?.lastName || "";
          return `${pFn} ${pLn}`.trim() || formatPhoneDisplay(matched.mobile) || "Resident";
        }
      }
      return "";
    },
    [userMap],
  );

  // Sync deep-link ?propertyId=... into global active property once on mount
  useEffect(() => {
    if (initialPropertyId && initialPropertyId !== selectedPropertyId) {
      setGlobalActivePropertyId(initialPropertyId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPropertyId]);

  // Filter states
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>(initialBuildingId);
  const [selectedFloorId, setSelectedFloorId] = useState<string>(initialFloorId);
  const [statusFilter, setStatusFilter] = useState<RoomStatus | "ALL">("ALL");
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>("ALL");
  const [bedStatusFilter, setBedStatusFilter] = useState<BedStatus | "ALL">(initialBedStatus);
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [pendingAssignUserId, setPendingAssignUserId] = useState<string>(initialAssignUserId);

  // Sync URL ?assignUserId / ?bedStatus / ?search when arriving from Dashboard or Resident Directory
  useEffect(() => {
    const urlUserId = searchParams.get("assignUserId") || searchParams.get("userId") || "";
    if (urlUserId) setPendingAssignUserId(urlUserId);
    const urlBedStatus = searchParams.get("bedStatus") as BedStatus | null;
    if (urlBedStatus) setBedStatusFilter(urlBedStatus);
    const urlSearch = searchParams.get("search");
    if (urlSearch !== null) setSearchQuery(urlSearch);
  }, [searchParams]);

  // Loading & error
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Beds from RTK Query
  const { data: bedsRes } = useGetBedsQuery({
    propertyId: selectedPropertyId || undefined,
    buildingId: selectedBuildingId || undefined,
    floorId: selectedFloorId || undefined,
  });
  const beds: Bed[] = useMemo(
    () => (bedsRes?.success && Array.isArray(bedsRes.data) ? bedsRes.data : []),
    [bedsRes],
  );
  const [deleteBed] = useDeleteBedMutation();
  const [triggerGetBedCheckoutSummary] = useLazyGetBedCheckoutSummaryQuery();
  const [triggerGetDepositById] = useLazyGetDepositByIdQuery();

  // Modals
  const [isCreateRoomOpen, setIsCreateRoomOpen] = useState(false);
  const [defaultBuildingIdForNewRoom, setDefaultBuildingIdForNewRoom] = useState<string | undefined>(undefined);
  const [defaultFloorIdForNewRoom, setDefaultFloorIdForNewRoom] = useState<string | undefined>(undefined);
  const [isEditRoomOpen, setIsEditRoomOpen] = useState(false);
  const [activeRoomToEdit, setActiveRoomToEdit] = useState<Room | null>(null);

  const [isUpdateRoomStatusOpen, setIsUpdateRoomStatusOpen] = useState(false);
  const [activeRoomForStatus, setActiveRoomForStatus] = useState<Room | null>(null);

  const [isCreateBedOpen, setIsCreateBedOpen] = useState(false);
  const [activeRoomForNewBed, setActiveRoomForNewBed] = useState<Room | null>(null);
  const [defaultSectionIdForNewBed, setDefaultSectionIdForNewBed] = useState<string | undefined>(undefined);

  const [isEditBedOpen, setIsEditBedOpen] = useState(false);
  const [activeBedToEdit, setActiveBedToEdit] = useState<Bed | null>(null);

  const [isUpdateBedStatusOpen, setIsUpdateBedStatusOpen] = useState(false);
  const [activeBedForStatus, setActiveBedForStatus] = useState<Bed | null>(null);

  const [isReleaseBedOpen, setIsReleaseBedOpen] = useState(false);
  const [activeBedToRelease, setActiveBedToRelease] = useState<Bed | null>(null);

  const [isTransferBedOpen, setIsTransferBedOpen] = useState(false);
  const [activeBedToTransfer, setActiveBedToTransfer] = useState<Bed | null>(null);

  // Bed Details Inspector Modal (opened when clicking Occupied/Maintenance/Reserved tile)
  const [isBedDetailsOpen, setIsBedDetailsOpen] = useState(false);
  const [activeBedDetails, setActiveBedDetails] = useState<{ bed: Bed; room: Room } | null>(null);

  // Direct Assign Resident Modal (Option 2: opened directly on Available bed click)
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [activeBedToAssign, setActiveBedToAssign] = useState<{ bed: Bed; room: Room | null } | null>(null);

  // Deposit refund modal states for Scenario A
  const [isDepositRefundModalOpen, setIsDepositRefundModalOpen] = useState(false);
  const [activeDepositForRefund, setActiveDepositForRefund] = useState<DepositRecord | null>(null);
  const [activeBedForRefund, setActiveBedForRefund] = useState<Bed | null>(null);
  const [, setCheckingBedId] = useState<string | null>(null);

  // Reset building & floor when global active property changes
  const prevPropertyIdRef = React.useRef(selectedPropertyId);
  useEffect(() => {
    if (prevPropertyIdRef.current !== selectedPropertyId) {
      prevPropertyIdRef.current = selectedPropertyId;
      setSelectedBuildingId("");
      setSelectedFloorId("");
    }
  }, [selectedPropertyId]);

  // 2. Fetch buildings
  const loadBuildings = useCallback(async (propertyId?: string) => {
    try {
      const res = await getBuildingsAPI({ propertyId });
      if (res.success && Array.isArray(res.data)) {
        setBuildings(res.data);
      }
    } catch (err) {
      console.error("Failed to load buildings:", err);
    }
  }, []);

  // 3. Fetch floors
  const loadFloors = useCallback(async (propertyId?: string, buildingId?: string) => {
    try {
      const res = await getFloorsAPI({ propertyId, buildingId });
      if (res.success && Array.isArray(res.data)) {
        setFloors(res.data);
      }
    } catch (err) {
      console.error("Failed to load floors:", err);
    }
  }, []);

  // 4. Fetch rooms & floor-wise layout & beds
  const loadRoomsAndBeds = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      // Parallel fetch: flat rooms, structured floor-wise, and users
      const [roomsRes, floorWiseRes, usersRes] = await Promise.allSettled([
        getRoomsAPI({
          propertyId: selectedPropertyId || undefined,
          buildingId: selectedBuildingId || undefined,
          floorId: selectedFloorId || undefined,
          status: statusFilter !== "ALL" ? statusFilter : undefined,
          roomType: roomTypeFilter !== "ALL" ? roomTypeFilter : undefined,
        }),
        selectedPropertyId
          ? getPropertyRoomsFloorWiseAPI(selectedPropertyId, {
            buildingId: selectedBuildingId || undefined,
            floorId: selectedFloorId || undefined,
            status: statusFilter !== "ALL" ? statusFilter : undefined,
            roomType: roomTypeFilter !== "ALL" ? roomTypeFilter : undefined,
          })
          : getRoomsFloorWiseAPI({
            buildingId: selectedBuildingId || undefined,
            floorId: selectedFloorId || undefined,
            status: statusFilter !== "ALL" ? statusFilter : undefined,
            roomType: roomTypeFilter !== "ALL" ? roomTypeFilter : undefined,
          }),
        getPgUsersAPI(),
      ]);

      if (roomsRes.status === "fulfilled" && roomsRes.value?.success && Array.isArray(roomsRes.value.data)) {
        setRooms(roomsRes.value.data);
      }
      if (floorWiseRes.status === "fulfilled" && floorWiseRes.value?.success && Array.isArray(floorWiseRes.value.data)) {
        setFloorWiseData(floorWiseRes.value.data);
      }
      if (usersRes.status === "fulfilled" && usersRes.value?.success && Array.isArray(usersRes.value.data)) {
        setUsers(usersRes.value.data);
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to load rooms or bed hierarchy");
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [
    selectedPropertyId,
    selectedBuildingId,
    selectedFloorId,
    statusFilter,
    roomTypeFilter,
  ]);

  // Load buildings and floors when property changes
  useEffect(() => {
    loadBuildings(selectedPropertyId || undefined);
    loadFloors(selectedPropertyId || undefined, selectedBuildingId || undefined);
  }, [selectedPropertyId, selectedBuildingId, loadBuildings, loadFloors]);

  // Trigger main data load
  useEffect(() => {
    loadRoomsAndBeds();
  }, [loadRoomsAndBeds]);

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
      setIsReleaseBedOpen(true);
    } catch (err: unknown) {
      console.warn("Could not retrieve checkout summary, falling back to release modal:", err);
      setActiveBedToRelease(bed);
      setIsReleaseBedOpen(true);
    } finally {
      setCheckingBedId(null);
    }
  };

  const handleBuildingChange = (bldgId: string) => {
    setSelectedBuildingId(bldgId);
    setSelectedFloorId("");
    const params = new URLSearchParams(searchParams);
    if (bldgId) params.set("buildingId", bldgId);
    else params.delete("buildingId");
    params.delete("floorId");
    setSearchParams(params);
  };

  const handleFloorChange = (flrId: string) => {
    setSelectedFloorId(flrId);
    const params = new URLSearchParams(searchParams);
    if (flrId) params.set("floorId", flrId);
    else params.delete("floorId");
    setSearchParams(params);
  };

  // Associate beds with rooms
  const bedsByRoomId = useMemo(() => {
    const map: Record<string, Bed[]> = {};
    for (const bed of beds) {
      const rId = typeof bed.roomId === "object" ? bed.roomId._id : bed.roomId;
      if (!map[rId]) map[rId] = [];
      map[rId].push(bed);
    }
    return map;
  }, [beds]);

  // Enrich flat rooms with nested sections/createdBeds/totalBeds from floor-wise API when available
  const enrichedRooms = useMemo(() => {
    const floorWiseRoomMap = new Map<string, Room>();
    for (const group of floorWiseData) {
      for (const fwRoom of group.rooms || []) {
        floorWiseRoomMap.set(fwRoom._id, fwRoom);
      }
    }
    return rooms.map((r) => {
      const fw = floorWiseRoomMap.get(r._id);
      if (!fw) return r;
      return {
        ...r,
        totalBeds: fw.totalBeds ?? r.totalBeds,
        createdBeds: fw.createdBeds ?? r.createdBeds,
        sections:
          Array.isArray(fw.sections) && fw.sections.length > 0
            ? fw.sections
            : r.sections,
        beds:
          Array.isArray(fw.beds) && fw.beds.length > 0
            ? fw.beds
            : r.beds,
      };
    });
  }, [rooms, floorWiseData]);

  // Filtered rooms
  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedRooms.filter((r) => {
      const matchQuery =
        !q ||
        r.roomNumber.toLowerCase().includes(q) ||
        r.roomType.toLowerCase().includes(q) ||
        (Array.isArray(r.amenities) &&
          r.amenities.some((a) => a.toLowerCase().includes(q))) ||
        (Array.isArray(r.sections) &&
          r.sections.some((s) => s.name.toLowerCase().includes(q))) ||
        (bedsByRoomId[r._id] &&
          bedsByRoomId[r._id].some((b) =>
            (b.sectionName || "").toLowerCase().includes(q),
          ));

      const matchBedStatus =
        bedStatusFilter === "ALL" ||
        (bedsByRoomId[r._id] &&
          bedsByRoomId[r._id].some((b) => b.status === bedStatusFilter));

      return matchQuery && matchBedStatus;
    });
  }, [enrichedRooms, searchQuery, bedStatusFilter, bedsByRoomId]);

  // Quick action: Move room to correct floor
  const handleQuickMoveRoomFloor = async (
    room: Room,
    targetFloorId: string,
    targetFloorName: string,
  ) => {
    try {
      showToastInfo(`Moving Room ${room.roomNumber} to ${targetFloorName}...`);
      const res = await updateRoomAPI(room._id, {
        floorId: targetFloorId,
      });
      if (res.success) {
        showToastSuccess(`Room ${room.roomNumber} moved to ${targetFloorName} successfully!`);
        await loadRoomsAndBeds();
      }
    } catch (err: unknown) {
      showErrorAlert("Failed to Move Room", extractApiErrorMessage(err));
    }
  };

  // Structured Floor-Wise Hierarchy strictly filtered and grouped
  const displayFloorGroups = useMemo(() => {
    // 1. Determine active floors based on building and floor filters
    let targetFloors = [...floors];

    if (selectedBuildingId) {
      targetFloors = targetFloors.filter((f) => {
        const bId = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
        return bId === selectedBuildingId;
      });
    }

    if (selectedFloorId) {
      targetFloors = targetFloors.filter((f) => f._id === selectedFloorId);
    }

    // Sort floors logically by floorNumber ascending
    targetFloors.sort((a, b) => (a.floorNumber ?? 0) - (b.floorNumber ?? 0));

    // If floors are loaded, group filteredRooms by floor
    if (targetFloors.length > 0) {
      return targetFloors
        .map((floor) => {
          const fId = floor._id;
          const fNum = floor.floorNumber;

          // Rooms belonging to this floor
          const matchingRooms = filteredRooms.filter((r) => {
            const rFloorId =
              typeof r.floorId === "object" ? r.floorId?._id : r.floorId;
            if (rFloorId && rFloorId === fId) return true;
            if (typeof r.floorId === "object" && r.floorId?.floorNumber === fNum) return true;
            return false;
          });

          const bldg =
            typeof floor.buildingId === "object"
              ? floor.buildingId
              : buildings.find((b) => b._id === floor.buildingId);

          return {
            floorId: fId,
            floorNumber: fNum,
            floorName: floor.name,
            buildingId: bldg?._id || "",
            buildingName: bldg?.name || "",
            floor,
            rooms: matchingRooms,
          };
        })
        .filter((group) => {
          // If a specific floor is selected in filter, always show it even if empty
          if (selectedFloorId) return true;
          // When searching or filtering by bed/status, only show floors that have matching rooms
          if (searchQuery.trim() || bedStatusFilter !== "ALL") {
            return group.rooms.length > 0;
          }
          return true;
        });
    }

    // Fallback if floors list hasn't loaded: use floorWiseData with filter guards
    let data = [...floorWiseData];
    if (selectedBuildingId) {
      data = data.filter((g) => {
        const bId =
          g.buildingId ||
          (typeof g.floor?.buildingId === "object"
            ? g.floor?.buildingId?._id
            : g.floor?.buildingId);
        return !bId || bId === selectedBuildingId;
      });
    }
    if (selectedFloorId) {
      data = data.filter((g) => {
        const fId = g.floorId || g._id || g.floor?._id;
        return fId === selectedFloorId;
      });
    }

    return data
      .map((g) => ({
        ...g,
        rooms: (g.rooms || []).filter((r) => {
          const matchQuery =
            !searchQuery.trim() ||
            r.roomNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
            r.roomType.toLowerCase().includes(searchQuery.toLowerCase());
          const matchBed =
            bedStatusFilter === "ALL" ||
            (bedsByRoomId[r._id] &&
              bedsByRoomId[r._id].some((b) => b.status === bedStatusFilter));
          return matchQuery && matchBed;
        }),
      }))
      .filter((g) => {
        if (selectedFloorId) return true;
        if (searchQuery.trim() || bedStatusFilter !== "ALL") return g.rooms.length > 0;
        return true;
      });
  }, [
    floors,
    buildings,
    filteredRooms,
    floorWiseData,
    selectedBuildingId,
    selectedFloorId,
    searchQuery,
    bedStatusFilter,
    bedsByRoomId,
  ]);

  // Action: Delete Room
  const handleDeleteRoom = async (room: Room) => {
    const roomBeds = bedsByRoomId[room._id] || [];
    const hasOccupied = roomBeds.some((b) => b.status === "OCCUPIED");

    if (hasOccupied) {
      showErrorAlert(
        "Cannot Delete Room",
        `Room ${room.roomNumber} contains active occupied beds. Please release all occupied residents before deleting this room.`,
      );
      return;
    }

    const confirmed = await showConfirmDialog({
      title: "Delete Room?",
      text: `Are you sure you want to permanently delete Room "${room.roomNumber}" and all its beds?`,
      confirmButtonText: "Yes, Delete Room",
      isDestructive: true,
    });

    if (!confirmed) return;

    try {
      const res = await deleteRoomAPI(room._id);
      if (res.success) {
        showToastSuccess(`Room "${room.roomNumber}" deleted.`);
        loadRoomsAndBeds();
      }
    } catch (err: unknown) {
      showErrorAlert("Room Deletion Failed", extractApiErrorMessage(err));
    }
  };

  // Action: Delete Bed
  const handleDeleteBed = async (bed: Bed) => {
    if (bed.status === "OCCUPIED") {
      showErrorAlert(
        "Cannot Delete Occupied Bed",
        `Bed "${bed.bedNumber}" is currently assigned to an active resident. Please release the bed before deleting it.`,
      );
      return;
    }

    const confirmed = await showConfirmDialog({
      title: "Delete Bed?",
      text: `Are you sure you want to delete Bed "${bed.bedNumber}"? This will not reduce the room's configured total bed capacity.`,
      confirmButtonText: "Yes, Delete Bed",
      isDestructive: true,
    });

    if (!confirmed) return;

    try {
      const res = await deleteBed(bed._id).unwrap();
      if (res.success) {
        showToastSuccess(`Bed "${bed.bedNumber}" deleted.`);
        loadRoomsAndBeds();
      }
    } catch (err: unknown) {
      showErrorAlert("Bed Deletion Failed", extractApiErrorMessage(err));
    }
  };



  // Helper to resolve occupant mobile number for BedDetailsModal
  const getBedOccupantMobile = useCallback(
    (bed: Bed | null | undefined): string | null => {
      if (!bed) return null;
      if (typeof bed.allocatedTo === "object" && (bed.allocatedTo as any)?.mobile) {
        return (bed.allocatedTo as any).mobile;
      }
      if (typeof bed.userId === "object" && (bed.userId as any)?.mobile) {
        return (bed.userId as any).mobile;
      }
      if (
        typeof bed.allocation?.userId === "object" &&
        (bed.allocation.userId as any)?.mobile
      ) {
        return (bed.allocation.userId as any).mobile;
      }
      const rawUserId =
        (typeof bed.userId === "object" ? bed.userId?._id : bed.userId) ||
        (typeof bed.allocatedTo === "object"
          ? (bed.allocatedTo as any)?._id
          : bed.allocatedTo) ||
        (typeof bed.allocation?.userId === "object"
          ? (bed.allocation.userId as any)?._id
          : bed.allocation?.userId);
      if (rawUserId && typeof rawUserId === "string") {
        const matched = userMap.get(rawUserId);
        if (matched?.mobile) return matched.mobile;
      }
      return null;
    },
    [userMap],
  );

  // Summary KPIs across currently filtered rooms/beds
  const summaryStats = useMemo(() => {
    const relevantBeds = filteredRooms.flatMap(
      (r) => bedsByRoomId[r._id] || r.beds || [],
    );
    const availableCount = relevantBeds.filter((b) => b.status === "AVAILABLE").length;
    const occupiedCount = relevantBeds.filter((b) => b.status === "OCCUPIED").length;
    const totalBeds = relevantBeds.length;
    const occupancyRate = totalBeds > 0 ? Math.round((occupiedCount / totalBeds) * 100) : 0;
    const availableRate = totalBeds > 0 ? Math.round((availableCount / totalBeds) * 100) : 0;
    return {
      totalRooms: filteredRooms.length,
      totalBeds,
      availableBeds: availableCount,
      occupiedBeds: occupiedCount,
      occupancyRate,
      availableRate,
    };
  }, [filteredRooms, bedsByRoomId]);

  const hasActiveFilters = Boolean(
    selectedBuildingId ||
      selectedFloorId ||
      statusFilter !== "ALL" ||
      roomTypeFilter !== "ALL" ||
      bedStatusFilter !== "ALL" ||
      searchQuery.trim(),
  );

  const handleResetAllFilters = () => {
    setSelectedBuildingId("");
    setSelectedFloorId("");
    setStatusFilter("ALL");
    setRoomTypeFilter("ALL");
    setBedStatusFilter("ALL");
    setSearchQuery("");
    const params = new URLSearchParams(searchParams);
    params.delete("buildingId");
    params.delete("floorId");
    setSearchParams(params);
  };

  // Floors available for floor tabs (filtered by selected building & property)
  const floorTabs = useMemo(() => {
    return floors
      .filter((f) => {
        const pId = typeof f.propertyId === "object" ? f.propertyId._id : f.propertyId;
        const bId = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
        if (selectedPropertyId && pId && pId !== selectedPropertyId) return false;
        if (selectedBuildingId && bId && bId !== selectedBuildingId) return false;
        return true;
      })
      .sort((a, b) => (a.floorNumber ?? 0) - (b.floorNumber ?? 0));
  }, [floors, selectedPropertyId, selectedBuildingId]);

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* 1. Clean Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#164E35] text-white flex items-center justify-center shrink-0 shadow-xs">
            <BedDouble size={20} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#17251D] tracking-tight leading-tight">
              Rooms &amp; Beds Management
            </h1>
            <p className="text-xs text-[#5C6B62]">
              Manage rooms, beds and residents in your PG
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateRoomOpen(true)}
          className="h-10 px-4.5 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm shadow-[#164E35]/20 transition cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus size={15} />
          <span>Add Room</span>
        </button>
      </header>

      {/* 2. Error Banner */}
      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle size={15} className="text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="p-1 text-rose-600 hover:text-rose-800 cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {/* 2b. Assign Resident Mode Banner (when redirected from Resident Directory) */}
      {pendingAssignUserId && (() => {
        const targetUser = userMap.get(pendingAssignUserId);
        const targetName = targetUser?.profile?.firstName
          ? `${targetUser.profile.firstName} ${targetUser.profile.lastName || ""}`.trim()
          : (targetUser as any)?.fullName || targetUser?.mobile || "selected resident";
        return (
          <div className="p-3.5 rounded-2xl bg-[#EAF4EF] border border-[#BFE3CB] text-[#173A29] text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <BedDouble size={16} className="text-[#164E35] shrink-0" />
              <span className="truncate">
                Assigning bed to <strong>{targetName}</strong> — click any green <strong>Available</strong> bed tile below.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setPendingAssignUserId("");
                const next = new URLSearchParams(searchParams);
                next.delete("assignUserId");
                next.delete("userId");
                setSearchParams(next);
              }}
              className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#F5F1E8] border border-[#C3DCCD] text-[11px] font-bold text-[#164E35] shrink-0 cursor-pointer transition"
            >
              Cancel
            </button>
          </div>
        );
      })()}

      {/* 3. Balanced KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Total Rooms */}
        <div className="bg-white rounded-2xl border border-[#DCE5DF] p-4 flex items-center justify-between gap-3 shadow-[0_1px_3px_rgba(23,37,29,0.03)]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#EEF5F0] text-[#1E6042] border border-[#D8E7DD] flex items-center justify-center shrink-0">
              <Building2 size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6B62]">
                Total Rooms
              </p>
              <p className="text-2xl font-black text-[#17251D] leading-tight tabular-nums mt-0.5">
                {summaryStats.totalRooms}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#F4F7F5] border border-[#DCE5DF] text-[11px] font-bold text-[#4F5D54] whitespace-nowrap tabular-nums">
            {summaryStats.totalBeds} {summaryStats.totalBeds === 1 ? "Bed" : "Beds"}
          </span>
        </div>

        {/* Available Beds */}
        <div className="bg-[#F2FBF5] rounded-2xl border border-[#CBEAD6] p-4 flex items-center justify-between gap-3 shadow-[0_1px_3px_rgba(23,37,29,0.03)]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#DAF3E3] text-[#1E6042] border border-[#BCE5CC] flex items-center justify-center shrink-0">
              <BedDouble size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2F6A4A]">
                Available Beds
              </p>
              <p className="text-2xl font-black text-[#17251D] leading-tight tabular-nums mt-0.5">
                {summaryStats.availableBeds}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/80 border border-[#BCE5CC] text-[11px] font-bold text-[#1E6042] whitespace-nowrap tabular-nums">
            {summaryStats.availableRate}% free
          </span>
        </div>

        {/* Occupied Beds */}
        <div className="bg-[#FDF4F4] rounded-2xl border border-[#F3D3D3] p-4 space-y-2.5 shadow-[0_1px_3px_rgba(23,37,29,0.03)]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#FADDDD] text-[#B42318] border border-[#F2C3C3] flex items-center justify-center shrink-0">
                <BedDouble size={20} />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C3B3B]">
                  Occupied Beds
                </p>
                <p className="text-2xl font-black text-[#17251D] leading-tight tabular-nums mt-0.5">
                  {summaryStats.occupiedBeds}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-white/80 border border-[#F2C3C3] text-[11px] font-bold text-[#B42318] whitespace-nowrap tabular-nums">
              {summaryStats.occupancyRate}% full
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#F5D8D8] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#C93B32] transition-all duration-300"
              style={{ width: `${summaryStats.occupancyRate}%` }}
            />
          </div>
        </div>
      </div>

      {/* 4. Unified Floor Tabs + Search + Filters Toolbar */}
      <div className="bg-white rounded-2xl border border-[#DCE5DF] p-3 sm:p-3.5 shadow-[0_1px_3px_rgba(23,37,29,0.03)] space-y-3">
        {/* Top Row: Floor Tabs (Segmented) + Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          {floorTabs.length > 0 ? (
            <div
              role="tablist"
              aria-label="Floors"
              className="flex items-center gap-1 p-1 rounded-xl bg-[#F3F6F4] border border-[#E2EAE4] overflow-x-auto no-scrollbar w-fit max-w-full"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!selectedFloorId}
                onClick={() => handleFloorChange("")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 ${
                  !selectedFloorId
                    ? "bg-[#164E35] text-white shadow-2xs"
                    : "text-[#4F5D54] hover:text-[#17251D] hover:bg-white/70"
                }`}
              >
                All Floors
              </button>

              {floorTabs.map((flr) => {
                const isActive = selectedFloorId === flr._id;
                return (
                  <button
                    key={flr._id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleFloorChange(flr._id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 flex items-center gap-1.5 ${
                      isActive
                        ? "bg-[#164E35] text-white shadow-2xs"
                        : "text-[#4F5D54] hover:text-[#17251D] hover:bg-white/70"
                    }`}
                  >
                    <Layers size={12} className="shrink-0 opacity-80" />
                    <span>{flr.name || `Floor ${flr.floorNumber}`}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div />
          )}

          {/* Search Room */}
          <div className="relative w-full md:w-72 lg:w-80">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C8A81] pointer-events-none"
            />
            <input
              type="text"
              placeholder="Search room number, type, or section..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-8.5 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] focus:bg-white text-xs text-[#17251D] placeholder:text-[#7C8A81] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Bottom Row: Equal-width custom-chevron filters */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-2.5 border-t border-[#EDF1EE]">
          {/* Building */}
          <div className="relative">
            <Building2
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5C6B62] pointer-events-none"
            />
            <select
              aria-label="Filter by Building"
              value={selectedBuildingId}
              onChange={(e) => handleBuildingChange(e.target.value)}
              className="w-full h-9 appearance-none pl-8 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
            >
              <option value="">All Buildings</option>
              {buildings
                .filter((b) => {
                  const pId = typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId;
                  return !selectedPropertyId || pId === selectedPropertyId;
                })
                .map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
            </select>
            <ChevronDown
              size={14}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
            />
          </div>

          {/* Room Status */}
          <div className="relative">
            <select
              aria-label="Filter by Room Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as RoomStatus | "ALL")}
              className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
            >
              <option value="ALL">All Room Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>
            <ChevronDown
              size={14}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
            />
          </div>

          {/* Room Type */}
          <div className="relative">
            <select
              aria-label="Filter by Room Type"
              value={roomTypeFilter}
              onChange={(e) => setRoomTypeFilter(e.target.value)}
              className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
            >
              <option value="ALL">All Room Types</option>
              {COMMON_ROOM_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
            />
          </div>

          {/* Bed Status */}
          <div className="relative flex items-center gap-2">
            <div className="relative flex-1">
              <select
                aria-label="Filter by Bed Status"
                value={bedStatusFilter}
                onChange={(e) => setBedStatusFilter(e.target.value as BedStatus | "ALL")}
                className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
              >
                <option value="ALL">All Bed Status</option>
                <option value="AVAILABLE">Available</option>
                <option value="OCCUPIED">Occupied</option>
                <option value="RESERVED">Reserved</option>
                <option value="MAINTENANCE">Maintenance</option>
              </select>
              <ChevronDown
                size={14}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetAllFilters}
                title="Reset all filters"
                className="h-9 px-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold shrink-0 cursor-pointer transition"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 6. Compact Room-Wise Sections */}
      {isLoading ? (
        <div className="p-10 text-center bg-white rounded-2xl border border-[#DCE5DF]">
          <RefreshCw size={22} className="animate-spin text-[#28513D] mx-auto mb-2.5" />
          <p className="text-xs font-semibold text-slate-600">Loading rooms and beds...</p>
        </div>
      ) : displayFloorGroups.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-2xl border border-[#DCE5DF] space-y-2.5">
          <div className="w-11 h-11 rounded-2xl bg-[#E6F5EC] text-[#1E6042] flex items-center justify-center mx-auto">
            <DoorOpen size={22} />
          </div>
          <h3 className="text-sm font-bold text-[#17251D]">No Rooms Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            No rooms match the current filters. Try switching floor tabs or click <strong>+ Add Room</strong> to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayFloorGroups.map((group, groupIdx) => {
            const floorTitle =
              group.floorName ||
              group.floor?.name ||
              (group.floorNumber !== undefined
                ? `Floor ${group.floorNumber}`
                : `Level ${groupIdx + 1}`);

            if (group.rooms.length === 0 && !selectedFloorId) return null;

            const floorBeds = group.rooms.flatMap(
              (r) => bedsByRoomId[r._id] || r.beds || [],
            );
            const floorOccupied = floorBeds.filter((b) => b.status === "OCCUPIED").length;
            const floorAvailable = floorBeds.filter((b) => b.status === "AVAILABLE").length;
            const floorBadge =
              group.floorNumber !== undefined
                ? `F${group.floorNumber}`
                : `F${groupIdx + 1}`;

            return (
              <div
                key={group.floorId || groupIdx}
                className="rounded-2xl border border-[#D4DFD7] bg-[#F4F7F5] p-3.5 sm:p-4 space-y-3"
              >
                {/* Clear, High-Contrast Floor Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#D9E3DC]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[#164E35] text-white text-xs font-extrabold flex items-center justify-center shrink-0 shadow-2xs">
                      {floorBadge}
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-sm font-extrabold text-[#17251D] leading-tight truncate">
                        {floorTitle}
                      </h2>
                      {group.buildingName && (
                        <p className="text-[11px] font-medium text-[#5C6B62] truncate">
                          {group.buildingName}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-bold tabular-nums">
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#DCE5DF] text-[#17251D]">
                      {group.rooms.length} {group.rooms.length === 1 ? "Room" : "Rooms"}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E5F6EC] text-[#1F6A43]">
                      {floorAvailable} Free
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FDECEC] text-[#B42318]">
                      {floorOccupied} Occupied
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDefaultBuildingIdForNewRoom(group.buildingId || selectedBuildingId || undefined);
                        setDefaultFloorIdForNewRoom(group.floorId || undefined);
                        setIsCreateRoomOpen(true);
                      }}
                      className="ml-1 inline-flex items-center gap-1 h-7 px-3 rounded-lg bg-[#164E35] hover:bg-[#103A27] text-white text-[11px] font-bold shadow-2xs transition cursor-pointer"
                    >
                      <Plus size={12} strokeWidth={2.5} />
                      <span>Add Room</span>
                    </button>
                  </div>
                </div>

                {group.rooms.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-[#CBD5CF] p-6 text-center space-y-2">
                    <p className="text-xs font-semibold text-[#5C6B62]">
                      No rooms added on {floorTitle} yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (group.floorId) setSelectedFloorId(group.floorId);
                        setIsCreateRoomOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold transition cursor-pointer"
                    >
                      <Plus size={13} />
                      <span>Add Room to {floorTitle}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {group.rooms.map((room) => (
                      <RoomCard
                        key={room._id}
                        room={room}
                        floorTitle={floorTitle}
                        floorNumber={group.floorNumber}
                        beds={bedsByRoomId[room._id] || room.beds || []}
                        floors={floors}
                        getBedOccupantName={getBedOccupantName}
                        onAllocateBed={(bed) => {
                          setActiveBedToAssign({ bed, room });
                          setIsAssignModalOpen(true);
                        }}
                        onSelectBed={(bed, targetRoom) => {
                          setActiveBedDetails({ bed, room: targetRoom });
                          setIsBedDetailsOpen(true);
                        }}
                        onReleaseBed={(bed) => handleInitiateBedRelease(bed)}
                        onTransferBed={(bed) => {
                          setActiveBedToTransfer(bed);
                          setIsTransferBedOpen(true);
                        }}
                        onUpdateBedStatus={(bed) => {
                          setActiveBedForStatus(bed);
                          setIsUpdateBedStatusOpen(true);
                        }}
                        onEditBed={(bed) => {
                          setActiveBedToEdit(bed);
                          setIsEditBedOpen(true);
                        }}
                        onDeleteBed={(bed) => handleDeleteBed(bed)}
                        onAddBed={(targetRoom, sectionId) => {
                          setActiveRoomForNewBed(targetRoom);
                          setDefaultSectionIdForNewBed(sectionId);
                          setIsCreateBedOpen(true);
                        }}
                        onUpdateRoomStatus={(targetRoom) => {
                          setActiveRoomForStatus(targetRoom);
                          setIsUpdateRoomStatusOpen(true);
                        }}
                        onEditRoom={(targetRoom) => {
                          setActiveRoomToEdit(targetRoom);
                          setIsEditRoomOpen(true);
                        }}
                        onDeleteRoom={(targetRoom) => handleDeleteRoom(targetRoom)}
                        onViewHistory={(targetRoom) =>
                          navigate(`/room-bed-history?roomId=${targetRoom._id}`)
                        }
                        onQuickMoveFloor={handleQuickMoveRoomFloor}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <CreateRoomModal
        isOpen={isCreateRoomOpen}
        onClose={() => {
          setIsCreateRoomOpen(false);
          setDefaultBuildingIdForNewRoom(undefined);
          setDefaultFloorIdForNewRoom(undefined);
        }}
        properties={properties}
        buildings={buildings}
        floors={floors}
        defaultPropertyId={selectedPropertyId}
        defaultBuildingId={defaultBuildingIdForNewRoom || selectedBuildingId}
        defaultFloorId={defaultFloorIdForNewRoom || selectedFloorId}
        onSuccess={loadRoomsAndBeds}
      />

      <EditRoomModal
        isOpen={isEditRoomOpen}
        onClose={() => {
          setIsEditRoomOpen(false);
          setActiveRoomToEdit(null);
        }}
        room={activeRoomToEdit}
        buildings={buildings}
        floors={floors}
        onSuccess={loadRoomsAndBeds}
      />

      <UpdateRoomStatusModal
        isOpen={isUpdateRoomStatusOpen}
        onClose={() => {
          setIsUpdateRoomStatusOpen(false);
          setActiveRoomForStatus(null);
        }}
        room={activeRoomForStatus}
        onSuccess={loadRoomsAndBeds}
      />

      <CreateBedModal
        isOpen={isCreateBedOpen}
        onClose={() => {
          setIsCreateBedOpen(false);
          setActiveRoomForNewBed(null);
          setDefaultSectionIdForNewBed(undefined);
        }}
        room={activeRoomForNewBed}
        defaultSectionId={defaultSectionIdForNewBed}
        existingBeds={
          activeRoomForNewBed
            ? bedsByRoomId[activeRoomForNewBed._id] || activeRoomForNewBed.beds || []
            : []
        }
        existingBedNumbers={
          activeRoomForNewBed
            ? (bedsByRoomId[activeRoomForNewBed._id] || activeRoomForNewBed.beds || []).map((b) => b.bedNumber)
            : []
        }
        onSuccess={loadRoomsAndBeds}
      />

      <EditBedModal
        isOpen={isEditBedOpen}
        onClose={() => {
          setIsEditBedOpen(false);
          setActiveBedToEdit(null);
        }}
        bed={activeBedToEdit}
        room={
          activeBedToEdit
            ? enrichedRooms.find((r) => {
                const rId =
                  typeof activeBedToEdit.roomId === "object"
                    ? activeBedToEdit.roomId._id
                    : activeBedToEdit.roomId;
                return r._id === rId;
              }) || null
            : null
        }
        roomBeds={
          activeBedToEdit
            ? bedsByRoomId[
                typeof activeBedToEdit.roomId === "object"
                  ? activeBedToEdit.roomId._id
                  : activeBedToEdit.roomId
              ] || []
            : []
        }
        onSuccess={loadRoomsAndBeds}
      />

      <UpdateBedStatusModal
        isOpen={isUpdateBedStatusOpen}
        onClose={() => {
          setIsUpdateBedStatusOpen(false);
          setActiveBedForStatus(null);
        }}
        bed={activeBedForStatus}
        onSuccess={loadRoomsAndBeds}
      />

      <ReleaseBedModal
        isOpen={isReleaseBedOpen}
        onClose={() => {
          setIsReleaseBedOpen(false);
          setActiveBedToRelease(null);
        }}
        bed={activeBedToRelease}
        onSuccess={loadRoomsAndBeds}
        onOpenDepositRefund={() => {
          if (activeBedToRelease) {
            handleInitiateBedRelease(activeBedToRelease);
          }
        }}
      />

      <TransferBedModal
        key={activeBedToTransfer?._id ?? "rooms-transfer-closed"}
        isOpen={isTransferBedOpen}
        onClose={() => {
          setIsTransferBedOpen(false);
          setActiveBedToTransfer(null);
        }}
        sourceBed={activeBedToTransfer}
        occupantName={
          activeBedToTransfer ? getBedOccupantName(activeBedToTransfer) || undefined : undefined
        }
        properties={properties}
        buildings={buildings}
        floors={floors}
        rooms={rooms}
        onSuccess={loadRoomsAndBeds}
      />

      {/* Bed Details & Actions Modal (triggered by clicking occupied/reserved/maintenance bed tile) */}
      <BedDetailsModal
        isOpen={isBedDetailsOpen}
        onClose={() => {
          setIsBedDetailsOpen(false);
          setActiveBedDetails(null);
        }}
        bed={activeBedDetails?.bed ?? null}
        room={activeBedDetails?.room ?? null}
        occupantName={
          activeBedDetails?.bed
            ? getBedOccupantName(activeBedDetails.bed)
            : null
        }
        occupantMobile={getBedOccupantMobile(activeBedDetails?.bed)}
        onAllocate={(bed) => {
          setActiveBedToAssign({ bed, room: activeBedDetails?.room ?? null });
          setIsAssignModalOpen(true);
        }}
        onTransfer={(bed) => {
          setActiveBedToTransfer(bed);
          setIsTransferBedOpen(true);
        }}
        onRelease={(bed) => handleInitiateBedRelease(bed)}
        onUpdateStatus={(bed) => {
          setActiveBedForStatus(bed);
          setIsUpdateBedStatusOpen(true);
        }}
        onEdit={(bed) => {
          setActiveBedToEdit(bed);
          setIsEditBedOpen(true);
        }}
        onDelete={(bed) => handleDeleteBed(bed)}
      />

      {/* Direct Assign Resident Modal (Option 2: 1-click from any Available bed tile) */}
      <AssignBedModalWrapper
        isOpen={isAssignModalOpen}
        onClose={() => {
          setIsAssignModalOpen(false);
          setActiveBedToAssign(null);
        }}
        bed={activeBedToAssign?.bed ?? null}
        room={activeBedToAssign?.room ?? null}
        properties={properties}
        buildings={buildings}
        floors={floors}
        allBeds={beds}
        users={users}
        defaultUserId={pendingAssignUserId}
        onUserCreated={(newUser) => {
          setUsers((prev) =>
            prev.some((u) => u._id === newUser._id) ? prev : [newUser, ...prev],
          );
        }}
        onSuccess={() => {
          if (pendingAssignUserId) {
            setPendingAssignUserId("");
            const next = new URLSearchParams(searchParams);
            next.delete("assignUserId");
            next.delete("userId");
            setSearchParams(next);
          }
          loadRoomsAndBeds();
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
        onSuccess={() => {
          loadRoomsAndBeds();
        }}
        onBedReleased={() => {
          loadRoomsAndBeds();
        }}
      />
    </div>
  );
};

export default RoomsBedsPage;
