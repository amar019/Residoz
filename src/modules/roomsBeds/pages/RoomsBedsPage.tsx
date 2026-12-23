import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  DoorOpen,
  Layers,
  Plus,
  RefreshCw,
  Search,
  AlertCircle,
  LayoutGrid,
  Columns3,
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
import { getPropertiesAPI } from "../../properties/propertyAPI";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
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

  // Data states
  const [properties, setProperties] = useState<Property[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [floorWiseData, setFloorWiseData] = useState<FloorWiseData[]>([]);
  const [users, setUsers] = useState<PgResidentUser[]>([]);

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

  // Filter states
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(initialPropertyId);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>(initialBuildingId);
  const [selectedFloorId, setSelectedFloorId] = useState<string>(initialFloorId);
  const [statusFilter, setStatusFilter] = useState<RoomStatus | "ALL">("ALL");
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>("ALL");
  const [bedStatusFilter, setBedStatusFilter] = useState<BedStatus | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // View mode: "floor-wise" structured layout vs "rooms-catalog"
  const [viewLayout, setViewLayout] = useState<"floor-wise" | "catalog">("floor-wise");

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
  const [isEditRoomOpen, setIsEditRoomOpen] = useState(false);
  const [activeRoomToEdit, setActiveRoomToEdit] = useState<Room | null>(null);

  const [isUpdateRoomStatusOpen, setIsUpdateRoomStatusOpen] = useState(false);
  const [activeRoomForStatus, setActiveRoomForStatus] = useState<Room | null>(null);

  const [isCreateBedOpen, setIsCreateBedOpen] = useState(false);
  const [activeRoomForNewBed, setActiveRoomForNewBed] = useState<Room | null>(null);

  const [isEditBedOpen, setIsEditBedOpen] = useState(false);
  const [activeBedToEdit, setActiveBedToEdit] = useState<Bed | null>(null);

  const [isUpdateBedStatusOpen, setIsUpdateBedStatusOpen] = useState(false);
  const [activeBedForStatus, setActiveBedForStatus] = useState<Bed | null>(null);

  const [isReleaseBedOpen, setIsReleaseBedOpen] = useState(false);
  const [activeBedToRelease, setActiveBedToRelease] = useState<Bed | null>(null);

  const [isTransferBedOpen, setIsTransferBedOpen] = useState(false);
  const [activeBedToTransfer, setActiveBedToTransfer] = useState<Bed | null>(null);

  // Deposit refund modal states for Scenario A
  const [isDepositRefundModalOpen, setIsDepositRefundModalOpen] = useState(false);
  const [activeDepositForRefund, setActiveDepositForRefund] = useState<DepositRecord | null>(null);
  const [activeBedForRefund, setActiveBedForRefund] = useState<Bed | null>(null);
  const [, setCheckingBedId] = useState<string | null>(null);

  // 1. Fetch properties
  const loadProperties = useCallback(async () => {
    try {
      const res = await getPropertiesAPI();
      if (res.success && Array.isArray(res.data)) {
        setProperties(res.data);
        if (res.data.length > 0) {
          setSelectedPropertyId((prev) => prev || res.data[0]._id);
        }
      }
    } catch (err) {
      console.error("Failed to load properties:", err);
    }
  }, []);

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

  // Initial load
  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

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

  // Handle Property Filter Change
  const handlePropertyChange = (propId: string) => {
    setSelectedPropertyId(propId);
    setSelectedBuildingId("");
    setSelectedFloorId("");
    const params = new URLSearchParams(searchParams);
    if (propId) params.set("propertyId", propId);
    else params.delete("propertyId");
    params.delete("buildingId");
    params.delete("floorId");
    setSearchParams(params);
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

  // Filtered rooms
  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      const matchQuery =
        !searchQuery.trim() ||
        r.roomNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.roomType.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (Array.isArray(r.amenities) &&
          r.amenities.some((a) => a.toLowerCase().includes(searchQuery.toLowerCase())));

      const matchBedStatus =
        bedStatusFilter === "ALL" ||
        (bedsByRoomId[r._id] &&
          bedsByRoomId[r._id].some((b) => b.status === bedStatusFilter));

      return matchQuery && matchBedStatus;
    });
  }, [rooms, searchQuery, bedStatusFilter, bedsByRoomId]);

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
      text: `Are you sure you want to delete Bed "${bed.bedNumber}"?`,
      confirmButtonText: "Yes, Delete Bed",
      isDestructive: true,
    });

    if (!confirmed) return;

    try {
      const res = await deleteBed(bed._id).unwrap();
      if (res.success) {
        showToastSuccess(`Bed "${bed.bedNumber}" deleted.`);
      }
    } catch (err: unknown) {
      showErrorAlert("Bed Deletion Failed", extractApiErrorMessage(err));
    }
  };



  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* 1. Header Banner */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 bg-white rounded-3xl border border-[#D9DED7] shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#28513D] flex items-center justify-center text-white shadow-lg shadow-[#28513D]/20 shrink-0">
            <DoorOpen size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-[#17251D] tracking-tight leading-none">
                Rooms & Beds Management
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#F0D8C0]/50 text-[#28513D] border border-[#D9DED7]">
                PG_ADMIN
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F5F1E8] text-slate-600 border border-[#D9DED7]">
                Tenant Isolated
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Real-time room occupancy, floor-wise bed layouts, allocations, and room maintenance status.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setIsCreateRoomOpen(true)}
            className="h-10 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-[#28513D]/20 transition cursor-pointer"
          >
            <Plus size={16} />
            <span>Add Room</span>
          </button>
        </div>
      </header>

      {/* 2. Error Banner */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle size={16} className="text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="p-1 text-rose-600 hover:text-rose-800 cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {/* 3. Filters Toolbar */}
      <div className="p-4 sm:p-5 bg-white rounded-3xl border border-[#D9DED7] shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* View Mode Toggle */}
          <div className="flex items-center p-1 bg-[#F5F1E8] border border-[#D9DED7] rounded-2xl w-fit">
            <button
              onClick={() => setViewLayout("floor-wise")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                viewLayout === "floor-wise"
                  ? "bg-[#28513D] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#17251D]"
              }`}
            >
              <Columns3 size={15} />
              <span>Floor-wise Hierarchy</span>
            </button>
            <button
              onClick={() => setViewLayout("catalog")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                viewLayout === "catalog"
                  ? "bg-[#28513D] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#17251D]"
              }`}
            >
              <LayoutGrid size={15} />
              <span>Rooms Grid ({filteredRooms.length})</span>
            </button>
          </div>

          {/* Search bar */}
          <div className="relative flex-1 max-w-md">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search by room number, type, or amenity..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/10 focus:border-[#28513D]"
            />
          </div>
        </div>

        {/* Dynamic Dropdowns Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 pt-2 border-t border-[#D9DED7]">
          {/* Property */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Property
            </label>
            <select
              value={selectedPropertyId}
              onChange={(e) => handlePropertyChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/10 focus:border-[#28513D]"
            >
              <option value="">All Properties</option>
              {properties.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Building */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Building
            </label>
            <select
              value={selectedBuildingId}
              onChange={(e) => handleBuildingChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/10 focus:border-[#28513D]"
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
          </div>

          {/* Floor */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Floor Level
            </label>
            <select
              value={selectedFloorId}
              onChange={(e) => handleFloorChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/10 focus:border-[#28513D]"
            >
              <option value="">All Floors</option>
              {floors
                .filter((f) => {
                  const bId = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
                  return !selectedBuildingId || bId === selectedBuildingId;
                })
                .map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.name} (FL {f.floorNumber})
                  </option>
                ))}
            </select>
          </div>

          {/* Room Status */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Room Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as RoomStatus | "ALL")}
              className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/10 focus:border-[#28513D]"
            >
              <option value="ALL">All Room Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
            </select>
          </div>

          {/* Room Type */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Room Type
            </label>
            <select
              value={roomTypeFilter}
              onChange={(e) => setRoomTypeFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/10 focus:border-[#28513D]"
            >
              <option value="ALL">All Room Types</option>
              {COMMON_ROOM_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.value}
                </option>
              ))}
            </select>
          </div>

          {/* Bed Status */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Bed Status
            </label>
            <select
              value={bedStatusFilter}
              onChange={(e) => setBedStatusFilter(e.target.value as BedStatus | "ALL")}
              className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/10 focus:border-[#28513D]"
            >
              <option value="ALL">All Bed Statuses</option>
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="OCCUPIED">OCCUPIED</option>
              <option value="RESERVED">RESERVED</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4. Main Views */}
      {viewLayout === "floor-wise" ? (
        /* Structured Floor-Wise Layout View */
        <div className="space-y-6">
          {isLoading ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-[#D9DED7] shadow-2xs">
              <RefreshCw size={24} className="animate-spin text-[#28513D] mx-auto mb-3" />
              <p className="text-xs font-semibold text-slate-600">Loading structured floor layout...</p>
            </div>
          ) : displayFloorGroups.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-[#D9DED7] shadow-2xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F5F1E8] text-[#28513D] flex items-center justify-center mx-auto border border-[#D9DED7]">
                <Columns3 size={24} />
              </div>
              <h3 className="text-sm font-bold text-[#17251D]">No Floor Data Available</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No floor-wise layout found for selected filters. Add buildings, floors, and rooms.
              </p>
            </div>
          ) : (
            displayFloorGroups.map((group, groupIdx) => {
              const floorTitle =
                group.floorName ||
                group.floor?.name ||
                (group.floorNumber !== undefined ? `Floor ${group.floorNumber}` : `Level ${groupIdx + 1}`);

              const floorBeds = group.rooms.flatMap(
                (r) => bedsByRoomId[r._id] || r.beds || [],
              );
              const floorOccupied = floorBeds.filter((b) => b.status === "OCCUPIED").length;
              const floorAvailable = floorBeds.filter((b) => b.status === "AVAILABLE").length;

              return (
                <div
                  key={group.floorId || groupIdx}
                  className="bg-white rounded-3xl border border-[#D9DED7] shadow-2xs overflow-hidden transition-all duration-200"
                >
                  {/* Floor Level Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 bg-gradient-to-r from-[#F5F1E8]/60 via-white to-[#F5F1E8]/30 border-b border-[#D9DED7]">
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-2xl bg-[#28513D] text-white flex items-center justify-center font-black text-sm shadow-md shadow-[#28513D]/20 shrink-0">
                        <Layers size={20} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-base font-black text-[#17251D] tracking-tight">
                            {floorTitle}
                          </h2>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F0D8C0]/50 text-[#28513D] border border-[#D9DED7]">
                            {group.rooms.length} Rooms
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 font-medium flex-wrap">
                          {group.buildingName ? (
                            <>
                              <span className="font-semibold text-[#17251D]">{group.buildingName}</span>
                              <span>•</span>
                            </>
                          ) : null}
                          <span>{floorBeds.length} Total Beds</span>
                          <span>•</span>
                          <span className="text-[#28513D] font-bold">{floorOccupied} Occupied</span>
                          <span>•</span>
                          <span className="text-emerald-700 font-bold">{floorAvailable} Available</span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Add Room to this specific Floor */}
                    <button
                      type="button"
                      onClick={() => {
                        if (group.floorId) {
                          setSelectedFloorId(group.floorId);
                        }
                        setIsCreateRoomOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#F5F1E8] text-[#28513D] text-xs font-bold border border-[#D9DED7] hover:border-[#28513D]/40 transition cursor-pointer shadow-2xs self-start sm:self-auto"
                    >
                      <Plus size={14} className="text-[#28513D]" />
                      <span>Add Room to {floorTitle}</span>
                    </button>
                  </div>

                  {/* Rooms within this floor */}
                  <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {group.rooms.map((room) => (
                      <RoomCard
                        key={room._id}
                        room={room}
                        floorTitle={floorTitle}
                        floorNumber={group.floorNumber}
                        beds={bedsByRoomId[room._id] || room.beds || []}
                        floors={floors}
                        getBedOccupantName={getBedOccupantName}
                        onAllocateBed={(bed) => navigate(`/bed-allocation?bedId=${bed._id}`)}
                        onReleaseBed={(bed) => {
                          handleInitiateBedRelease(bed);
                        }}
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
                        onAddBed={(targetRoom) => {
                          setActiveRoomForNewBed(targetRoom);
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
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* Rooms Catalog Grid View */
        <div className="space-y-4">
          {isLoading ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-[#D9DED7] shadow-2xs">
              <RefreshCw size={24} className="animate-spin text-[#28513D] mx-auto mb-3" />
              <p className="text-xs font-semibold text-slate-600">Loading rooms catalog...</p>
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-[#D9DED7] shadow-2xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F5F1E8] text-[#28513D] flex items-center justify-center mx-auto border border-[#D9DED7]">
                <DoorOpen size={24} />
              </div>
              <h3 className="text-sm font-bold text-[#17251D]">No Rooms Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No rooms match the selected filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredRooms.map((room) => {
                const floorObj =
                  typeof room.floorId === "object" ? room.floorId : null;
                const floorName =
                  floorObj?.name ||
                  (floorObj?.floorNumber !== undefined
                    ? `Floor ${floorObj.floorNumber}`
                    : undefined);

                return (
                  <RoomCard
                    key={room._id}
                    room={room}
                    floorTitle={floorName}
                    floorNumber={floorObj?.floorNumber}
                    beds={bedsByRoomId[room._id] || room.beds || []}
                    floors={floors}
                    getBedOccupantName={getBedOccupantName}
                    onAllocateBed={(bed) => navigate(`/bed-allocation?bedId=${bed._id}`)}
                    onReleaseBed={(bed) => {
                      handleInitiateBedRelease(bed);
                    }}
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
                    onAddBed={(targetRoom) => {
                      setActiveRoomForNewBed(targetRoom);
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
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <CreateRoomModal
        isOpen={isCreateRoomOpen}
        onClose={() => setIsCreateRoomOpen(false)}
        properties={properties}
        buildings={buildings}
        floors={floors}
        defaultPropertyId={selectedPropertyId}
        defaultBuildingId={selectedBuildingId}
        defaultFloorId={selectedFloorId}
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
        }}
        room={activeRoomForNewBed}
        existingBeds={
          activeRoomForNewBed
            ? bedsByRoomId[activeRoomForNewBed._id] || []
            : []
        }
        existingBedNumbers={
          activeRoomForNewBed
            ? (bedsByRoomId[activeRoomForNewBed._id] || []).map((b) => b.bedNumber)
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
