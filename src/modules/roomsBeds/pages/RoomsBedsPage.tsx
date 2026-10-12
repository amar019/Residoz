import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  DoorOpen,
  BedDouble,
  Layers,
  Plus,
  RefreshCw,
  Search,
  AlertCircle,
  Edit,
  Trash2,
  ChevronDown,
  ChevronUp,
  History,
  UserCheck,
  UserMinus,
  LayoutGrid,
  Columns3,
  SlidersHorizontal,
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
import { getBuildingsAPI } from "../../buildings/buildingsAPI";
import { getFloorsAPI } from "../../floors/floorsAPI";
import { getPgUsersAPI } from "../../pgAdmin/pgAdminAPI";
import {
  getRoomsAPI,
  getRoomsFloorWiseAPI,
  getPropertyRoomsFloorWiseAPI,
  deleteRoomAPI,
} from "../../rooms/roomsAPI";
import {
  getBedsAPI,
  deleteBedAPI,
} from "../../beds/bedsAPI";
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
  const [beds, setBeds] = useState<Bed[]>([]);
  const [floorWiseData, setFloorWiseData] = useState<FloorWiseData[]>([]);
  const [users, setUsers] = useState<PgResidentUser[]>([]);

  // Lookup map of users to resolve resident names for occupied beds
  const userMap = useMemo(() => new Map(users.map((u) => [u._id, u])), [users]);

  // Robust occupant name resolver for beds
  const getBedOccupantName = useCallback(
    (bed: Bed) => {
      if (typeof bed.userId === "object" && bed.userId) {
        const fn = bed.userId.profile?.firstName || "";
        const ln = bed.userId.profile?.lastName || "";
        return `${fn} ${ln}`.trim() || bed.userId.mobile || "Resident";
      }
      if (typeof bed.allocation?.userId === "object" && bed.allocation.userId) {
        const u = bed.allocation.userId as any;
        const fn = u.profile?.firstName || "";
        const ln = u.profile?.lastName || "";
        return `${fn} ${ln}`.trim() || u.mobile || "Resident";
      }
      const rawUserId =
        (typeof bed.userId === "string" ? bed.userId : null) ||
        (typeof bed.allocatedTo === "string" ? bed.allocatedTo : null) ||
        (typeof bed.allocation?.userId === "string" ? bed.allocation.userId : null);

      if (rawUserId) {
        const matched = userMap.get(rawUserId);
        if (matched) {
          const fn = matched.profile?.firstName || "";
          const ln = matched.profile?.lastName || "";
          return `${fn} ${ln}`.trim() || matched.mobile || "Resident";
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

  // Expanded room IDs to show their beds
  const [expandedRoomIds, setExpandedRoomIds] = useState<Record<string, boolean>>({});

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

  // 1. Fetch properties
  const loadProperties = useCallback(async () => {
    try {
      const res = await getPropertiesAPI();
      if (res.success && Array.isArray(res.data)) {
        setProperties(res.data);
        if (!selectedPropertyId && res.data.length > 0) {
          setSelectedPropertyId(res.data[0]._id);
        }
      }
    } catch (err) {
      console.error("Failed to load properties:", err);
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
      // Parallel fetch: flat rooms, beds, structured floor-wise, and users
      const [roomsRes, bedsRes, floorWiseRes, usersRes] = await Promise.allSettled([
        getRoomsAPI({
          propertyId: selectedPropertyId || undefined,
          buildingId: selectedBuildingId || undefined,
          floorId: selectedFloorId || undefined,
          status: statusFilter !== "ALL" ? statusFilter : undefined,
          roomType: roomTypeFilter !== "ALL" ? roomTypeFilter : undefined,
        }),
        getBedsAPI({
          propertyId: selectedPropertyId || undefined,
          buildingId: selectedBuildingId || undefined,
          floorId: selectedFloorId || undefined,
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
      if (bedsRes.status === "fulfilled" && bedsRes.value?.success && Array.isArray(bedsRes.value.data)) {
        setBeds(bedsRes.value.data);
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

  const handleRefresh = async () => {
    showToastInfo("Refreshing room & bed data...");
    await loadRoomsAndBeds();
    showToastSuccess("Refreshed successfully");
  };

  // Toggle room beds expansion
  const toggleRoomExpansion = (roomId: string) => {
    setExpandedRoomIds((prev) => ({
      ...prev,
      [roomId]: !prev[roomId],
    }));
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
      const res = await deleteBedAPI(bed._id);
      if (res.success) {
        showToastSuccess(`Bed "${bed.bedNumber}" deleted.`);
        loadRoomsAndBeds();
      }
    } catch (err: unknown) {
      showErrorAlert("Bed Deletion Failed", extractApiErrorMessage(err));
    }
  };

  // Bed status badge helper
  const renderBedBadge = (status: BedStatus) => {
    switch (status) {
      case "AVAILABLE":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            AVAILABLE
          </span>
        );
      case "OCCUPIED":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
            OCCUPIED
          </span>
        );
      case "RESERVED":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
            RESERVED
          </span>
        );
      case "MAINTENANCE":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
            MAINTENANCE
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-50 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* 1. Header Banner */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/25 shrink-0">
            <DoorOpen size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none">
                Rooms & Beds Management
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-orange-50 text-orange-700 border border-orange-200">
                PG_ADMIN
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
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
            onClick={handleRefresh}
            disabled={isLoading}
            className="h-10 px-3.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            title="Refresh Rooms and Beds"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={() => setIsCreateRoomOpen(true)}
            className="h-10 px-4 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:from-amber-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-orange-500/20 transition cursor-pointer"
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
      <div className="p-4 sm:p-5 bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* View Mode Toggle */}
          <div className="flex items-center p-1 bg-slate-100 rounded-2xl w-fit">
            <button
              onClick={() => setViewLayout("floor-wise")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${viewLayout === "floor-wise"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
                }`}
            >
              <Columns3 size={15} />
              <span>Floor-wise Hierarchy</span>
            </button>
            <button
              onClick={() => setViewLayout("catalog")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${viewLayout === "catalog"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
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
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            />
          </div>
        </div>

        {/* Dynamic Dropdowns Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
          {/* Property */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Property
            </label>
            <select
              value={selectedPropertyId}
              onChange={(e) => handlePropertyChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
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
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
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
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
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
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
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
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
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
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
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
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-2xs">
              <RefreshCw size={24} className="animate-spin text-orange-500 mx-auto mb-3" />
              <p className="text-xs font-semibold text-slate-600">Loading structured floor layout...</p>
            </div>
          ) : floorWiseData.length === 0 && filteredRooms.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto border border-orange-100">
                <Columns3 size={24} />
              </div>
              <h3 className="text-sm font-bold text-slate-800">No Floor Data Available</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No floor-wise layout found for selected filters. Add buildings, floors, and rooms.
              </p>

            </div>
          ) : (
            (floorWiseData.length > 0
              ? floorWiseData
              : // Fallback: group flat filteredRooms by floor
              Object.values(
                filteredRooms.reduce<Record<string, FloorWiseData>>((acc, room) => {
                  const fId =
                    typeof room.floorId === "object" ? room.floorId._id : room.floorId;
                  const fName =
                    typeof room.floorId === "object"
                      ? room.floorId.name
                      : floors.find((f) => f._id === fId)?.name || "Floor";
                  const bName =
                    typeof room.buildingId === "object"
                      ? room.buildingId.name
                      : buildings.find((b) => b._id === (typeof room.buildingId === "object" ? room.buildingId._id : room.buildingId))?.name || "";

                  if (!acc[fId]) {
                    acc[fId] = {
                      floorId: fId,
                      floorName: fName,
                      buildingName: bName,
                      rooms: [],
                    };
                  }
                  acc[fId].rooms.push(room);
                  return acc;
                }, {}),
              )
            ).map((group, groupIdx) => {
              const floorTitle =
                group.floorName ||
                group.floor?.name ||
                (group.floorNumber !== undefined ? `Floor ${group.floorNumber}` : `Level ${groupIdx + 1}`);

              return (
                <div
                  key={group.floorId || groupIdx}
                  className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden"
                >
                  {/* Floor Level Header */}
                  <div className="flex items-center justify-between p-4 sm:p-5 bg-gradient-to-r from-slate-50 to-orange-50/30 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-orange-100 text-orange-700 flex items-center justify-center font-black text-xs border border-orange-200 shadow-2xs">
                        <Layers size={18} />
                      </div>
                      <div>
                        <h2 className="text-sm font-black text-slate-900 tracking-tight">
                          {floorTitle}
                        </h2>
                        <span className="text-[11px] text-slate-500 font-medium">
                          {group.buildingName ? `${group.buildingName} • ` : ""}
                          {group.rooms.length} Rooms Configured
                        </span>
                      </div>
                    </div>


                  </div>

                  {/* Rooms within this floor */}
                  <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {group.rooms.map((room) => {
                      const roomBeds = bedsByRoomId[room._id] || room.beds || [];
                      const occupiedCount =
                        room.occupiedBeds ??
                        roomBeds.filter((b) => b.status === "OCCUPIED").length;

                      return (
                        <div
                          key={room._id}
                          className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-orange-300 transition-all space-y-3 shadow-2xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-black text-slate-900">
                                  Room {room.roomNumber}
                                </span>
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">
                                  {room.roomType}
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-500 font-medium">
                                Capacity: {room.sharingCount} beds
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${room.status === "ACTIVE"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : room.status === "MAINTENANCE"
                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                    : "bg-rose-50 text-rose-700 border-rose-200"
                                  }`}
                              >
                                {room.status}
                              </span>
                            </div>
                          </div>

                          {/* Occupancy Indicator */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                              <span>Occupancy:</span>
                              <span className="text-slate-900 font-bold">
                                {occupiedCount} / {room.sharingCount} Occupied
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${occupiedCount >= room.sharingCount
                                  ? "bg-rose-500"
                                  : occupiedCount > 0
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                                  }`}
                                style={{
                                  width: `${Math.min(
                                    100,
                                    (occupiedCount / (room.sharingCount || 1)) * 100,
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>

                          {/* Bed Chips */}
                          <div className="pt-2 border-t border-slate-100 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                              <span>Beds ({roomBeds.length}):</span>
                              <button
                                onClick={() => {
                                  setActiveRoomForNewBed(room);
                                  setIsCreateBedOpen(true);
                                }}
                                className="text-orange-600 hover:text-orange-700 flex items-center gap-0.5 text-[11px] cursor-pointer"
                              >
                                <Plus size={12} />
                                <span>Add Bed</span>
                              </button>
                            </div>

                            {roomBeds.length === 0 ? (
                              <p className="text-[11px] text-slate-400 italic">
                                No beds added yet. Click &quot;Add Bed&quot;.
                              </p>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {roomBeds.map((bed) => (
                                  <div
                                    key={bed._id}
                                    className="group relative flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] font-semibold hover:bg-white hover:border-orange-300 transition"
                                  >
                                    <BedDouble size={12} className="text-slate-400" />
                                    <span>{bed.bedNumber}</span>
                                    {renderBedBadge(bed.status)}
                                    {bed.status === "OCCUPIED" && (
                                      <span
                                        className="text-[10px] text-orange-700 font-bold bg-orange-50 px-1.5 py-0.5 rounded border border-orange-200 truncate max-w-[110px]"
                                        title={getBedOccupantName(bed) ? `Occupant: ${getBedOccupantName(bed)}` : "Occupied Bed"}
                                      >
                                        👤 {getBedOccupantName(bed) || "Occupied"}
                                      </span>
                                    )}

                                    {/* Quick Actions Hover/Menu */}
                                    <div className="flex items-center gap-0.5 ml-1">
                                      {bed.status === "AVAILABLE" && (
                                        <button
                                          onClick={() =>
                                            navigate(`/bed-allocation?bedId=${bed._id}`)
                                          }
                                          title="Allocate Bed"
                                          className="p-1 rounded text-orange-600 hover:bg-orange-100 transition cursor-pointer"
                                        >
                                          <UserCheck size={12} />
                                        </button>
                                      )}
                                      {bed.status === "OCCUPIED" && (
                                        <button
                                          onClick={() => {
                                            setActiveBedToRelease(bed);
                                            setIsReleaseBedOpen(true);
                                          }}
                                          title="Release Bed"
                                          className="p-1 rounded text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                                        >
                                          <UserMinus size={12} />
                                        </button>
                                      )}
                                      <button
                                        onClick={() => {
                                          setActiveBedForStatus(bed);
                                          setIsUpdateBedStatusOpen(true);
                                        }}
                                        title="Change Bed Status"
                                        className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition cursor-pointer"
                                      >
                                        <SlidersHorizontal size={11} />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Room Actions */}
                          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => {
                                  setActiveRoomForStatus(room);
                                  setIsUpdateRoomStatusOpen(true);
                                }}
                                className="px-2 py-1 rounded-lg text-[10px] font-bold border border-slate-200 hover:bg-slate-50 text-slate-600 transition cursor-pointer"
                              >
                                Status
                              </button>
                              <button
                                onClick={() => {
                                  navigate(`/room-bed-history?roomId=${room._id}`);
                                }}
                                title="Room Audit History"
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                              >
                                <History size={13} />
                              </button>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => {
                                  setActiveRoomToEdit(room);
                                  setIsEditRoomOpen(true);
                                }}
                                title="Edit Room"
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition cursor-pointer"
                              >
                                <Edit size={13} />
                              </button>
                              <button
                                onClick={() => handleDeleteRoom(room)}
                                title="Delete Room"
                                className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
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
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-2xs">
              <RefreshCw size={24} className="animate-spin text-orange-500 mx-auto mb-3" />
              <p className="text-xs font-semibold text-slate-600">Loading rooms catalog...</p>
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto border border-orange-100">
                <DoorOpen size={24} />
              </div>
              <h3 className="text-sm font-bold text-slate-800">No Rooms Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No rooms match the selected filters.
              </p>

            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRooms.map((room) => {
                const roomBeds = bedsByRoomId[room._id] || [];
                const occupiedCount = roomBeds.filter((b) => b.status === "OCCUPIED").length;
                const isExpanded = !!expandedRoomIds[room._id];

                return (
                  <div
                    key={room._id}
                    className="p-5 bg-white rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-xs border border-orange-100 shrink-0">
                            <DoorOpen size={20} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-bold text-slate-900 leading-tight">
                                Room {room.roomNumber}
                              </h3>
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">
                                {room.roomType}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-500 font-medium">
                              Sharing Capacity: {room.sharingCount} beds
                            </span>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${room.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : room.status === "MAINTENANCE"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                            }`}
                        >
                          {room.status}
                        </span>
                      </div>

                      {/* Amenities chips */}
                      {Array.isArray(room.amenities) && room.amenities.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {room.amenities.slice(0, 3).map((a) => (
                            <span
                              key={a}
                              className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-[10px] text-slate-600 font-medium"
                            >
                              {a}
                            </span>
                          ))}
                          {room.amenities.length > 3 && (
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-50 text-[10px] text-slate-400 font-medium">
                              +{room.amenities.length - 3} more
                            </span>
                          )}
                        </div>
                      )}

                      {/* Occupancy Indicator */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                          <span>Live Occupancy:</span>
                          <span className="text-slate-900 font-bold">
                            {occupiedCount} / {room.sharingCount} Occupied
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${occupiedCount >= room.sharingCount
                              ? "bg-rose-500"
                              : occupiedCount > 0
                                ? "bg-amber-500"
                                : "bg-emerald-500"
                              }`}
                            style={{
                              width: `${Math.min(
                                100,
                                (occupiedCount / (room.sharingCount || 1)) * 100,
                              )}%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Expandable Bed List */}
                      <div className="pt-2 border-t border-slate-100">
                        <button
                          onClick={() => toggleRoomExpansion(room._id)}
                          className="w-full flex items-center justify-between text-xs font-bold text-slate-700 hover:text-orange-600 cursor-pointer"
                        >
                          <span className="flex items-center gap-1.5">
                            <BedDouble size={14} />
                            <span>Beds in Room ({roomBeds.length})</span>
                          </span>
                          {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        </button>

                        {isExpanded && (
                          <div className="mt-2 space-y-1.5 pt-2 border-t border-slate-100">
                            {roomBeds.length === 0 ? (
                              <p className="text-xs text-slate-400 italic">No beds added yet.</p>
                            ) : (
                              roomBeds.map((bed) => (
                                <div
                                  key={bed._id}
                                  className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-slate-800">{bed.bedNumber}</span>
                                    {renderBedBadge(bed.status)}
                                    {bed.status === "OCCUPIED" && (
                                      <span
                                        className="text-[10px] text-orange-700 font-bold bg-orange-50 px-1.5 py-0.5 rounded border border-orange-200"
                                        title={getBedOccupantName(bed) ? `Occupant: ${getBedOccupantName(bed)}` : "Occupied Bed"}
                                      >
                                        👤 {getBedOccupantName(bed) || "Occupied"}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-1">
                                    {bed.status === "AVAILABLE" && (
                                      <button
                                        onClick={() =>
                                          navigate(`/bed-allocation?bedId=${bed._id}`)
                                        }
                                        className="px-2 py-0.5 rounded-lg bg-orange-50 border border-orange-200 text-orange-700 text-[10px] font-bold hover:bg-orange-100 transition cursor-pointer"
                                      >
                                        Allocate
                                      </button>
                                    )}
                                    {bed.status === "OCCUPIED" && (
                                      <button
                                        onClick={() => {
                                          setActiveBedToRelease(bed);
                                          setIsReleaseBedOpen(true);
                                        }}
                                        className="px-2 py-0.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold hover:bg-rose-100 transition cursor-pointer"
                                      >
                                        Release
                                      </button>
                                    )}
                                    <button
                                      onClick={() => {
                                        setActiveBedToEdit(bed);
                                        setIsEditBedOpen(true);
                                      }}
                                      title="Edit Bed Number"
                                      className="p-1 text-slate-400 hover:text-slate-700 rounded transition cursor-pointer"
                                    >
                                      <Edit size={12} />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteBed(bed)}
                                      title="Delete Bed"
                                      className="p-1 text-rose-400 hover:text-rose-600 rounded transition cursor-pointer"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}

                            <button
                              onClick={() => {
                                setActiveRoomForNewBed(room);
                                setIsCreateBedOpen(true);
                              }}
                              className="w-full mt-2 py-1.5 rounded-xl border border-dashed border-orange-300 text-orange-600 hover:bg-orange-50 text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer"
                            >
                              <Plus size={13} />
                              <span>Add Bed to Room</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Room Footer Actions */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setActiveRoomForStatus(room);
                            setIsUpdateRoomStatusOpen(true);
                          }}
                          className="px-2.5 py-1 rounded-xl text-xs font-bold border border-slate-200 hover:bg-slate-50 text-slate-600 transition cursor-pointer"
                        >
                          Change Status
                        </button>
                        <button
                          onClick={() => navigate(`/room-bed-history?roomId=${room._id}`)}
                          title="View Room History"
                          className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                        >
                          <History size={14} />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setActiveRoomToEdit(room);
                            setIsEditRoomOpen(true);
                          }}
                          title="Edit Room"
                          className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition cursor-pointer"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteRoom(room)}
                          title="Delete Room"
                          className="p-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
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
      />
    </div>
  );
};

export default RoomsBedsPage;
