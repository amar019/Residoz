import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  History,
  RefreshCw,
  Search,
  User,
  Clock,
  AlertCircle,
  ArrowRight,
  BedDouble,
  DoorOpen,
  UserCheck,
  UserMinus,
  XCircle,
  X,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import type {
  Room,
  Bed,
  Building,
  Floor,
  RoomBedHistoryItem,
} from "../../../types/roomBed.types";
import type { PgResidentUser } from "../../../types/management.types";
import { getPropertiesAPI } from "../../properties/propertyAPI";
import { getBuildingsAPI } from "../../buildings/buildingsAPI";
import { getFloorsAPI } from "../../floors/floorsAPI";
import { getRoomsAPI } from "../../rooms/roomsAPI";
import { getBedsAPI } from "../../beds/bedsAPI";
import { getPgUsersAPI } from "../../pgAdmin/pgAdminAPI";
import {
  getRoomBedHistoryAPI,
  getRoomHistoryAPI,
  getBedHistoryAPI,
} from "../historyAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showToastInfo } from "../../../lib/sweetalert";

const ACTION_OPTIONS = [
  { value: "", label: "All Activities" },
  { value: "BED_ALLOCATION", label: "Bed Allocation" },
  { value: "BED_RELEASE", label: "Bed Release" },
  { value: "BED_STATUS_CHANGE", label: "Bed Status Change" },
  { value: "BED_DEACTIVATION", label: "Bed Deactivation" },
  { value: "ROOM_STATUS_CHANGE", label: "Room Status Change" },
  { value: "ROOM_DEACTIVATION", label: "Room Deactivation" },
];

const formatDate = (isoString?: string) => {
  if (!isoString) return "—";
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
};

const formatTime = (isoString?: string) => {
  if (!isoString) return "";
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "";
  }
};

const getStatusPill = (status?: string) => {
  if (!status) return "";
  const s = status.toUpperCase();
  switch (s) {
    case "OCCUPIED":
      return "bg-[#F7EEE5] text-[#285F49] border-[#E8E0D8]";
    case "AVAILABLE":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "RESERVED":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "ACTIVE":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "INACTIVE":
      return "bg-slate-100 text-slate-600 border-slate-200";
    case "MAINTENANCE":
      return "bg-purple-50 text-purple-700 border-purple-200";
    case "DELETED":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
};

const getActionDisplay = (action: string) => {
  const act = action.toUpperCase();
  if (act === "BED_ALLOCATION" || act.includes("ALLOCAT")) {
    return {
      label: "Bed Allocated",
      icon: UserCheck,
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
      iconColor: "text-emerald-600",
    };
  }
  if (act.includes("RELEASE")) {
    return {
      label: "Bed Released",
      icon: UserMinus,
      color: "bg-amber-50 text-amber-800 border-amber-200",
      iconColor: "text-amber-600",
    };
  }
  if (act === "BED_STATUS_CHANGE") {
    return {
      label: "Bed Status Update",
      icon: BedDouble,
      color: "bg-blue-50 text-blue-700 border-blue-200",
      iconColor: "text-blue-600",
    };
  }
  if (act === "BED_DEACTIVATION") {
    return {
      label: "Bed Deactivated",
      icon: XCircle,
      color: "bg-rose-50 text-rose-700 border-rose-200",
      iconColor: "text-rose-600",
    };
  }
  if (act === "ROOM_STATUS_CHANGE") {
    return {
      label: "Room Status Update",
      icon: DoorOpen,
      color: "bg-purple-50 text-purple-700 border-purple-200",
      iconColor: "text-purple-600",
    };
  }
  if (act === "ROOM_DEACTIVATION") {
    return {
      label: "Room Deactivated",
      icon: XCircle,
      color: "bg-rose-50 text-rose-700 border-rose-200",
      iconColor: "text-rose-600",
    };
  }
  return {
    label: action.replace(/_/g, " "),
    icon: History,
    color: "bg-slate-100 text-slate-700 border-slate-200",
    iconColor: "text-slate-500",
  };
};

export const RoomBedHistoryPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialPropertyId = searchParams.get("propertyId") || "";
  const initialRoomId = searchParams.get("roomId") || "";
  const initialBedId = searchParams.get("bedId") || "";
  const initialUserId = searchParams.get("userId") || "";
  const initialAction = searchParams.get("action") || "";

  // Catalog entities for ID-to-Name resolution
  const [properties, setProperties] = useState<Property[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);
  const [users, setUsers] = useState<PgResidentUser[]>([]);
  const [historyItems, setHistoryItems] = useState<RoomBedHistoryItem[]>([]);

  // Filter states
  const [selectedPropertyId, setSelectedPropertyId] = useState(initialPropertyId);
  const [selectedRoomId, setSelectedRoomId] = useState(initialRoomId);
  const [selectedBedId, setSelectedBedId] = useState(initialBedId);
  const [selectedUserId, setSelectedUserId] = useState(initialUserId);
  const [actionFilter, setActionFilter] = useState(initialAction);
  const [searchQuery, setSearchQuery] = useState("");

  // Loading & error
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load properties, buildings, floors, rooms, beds, and users for full resolution
  useEffect(() => {
    const loadFiltersData = async () => {
      try {
        const [propsRes, bldgsRes, floorsRes, roomsRes, bedsRes, usersRes] =
          await Promise.allSettled([
            getPropertiesAPI(),
            getBuildingsAPI(),
            getFloorsAPI(),
            getRoomsAPI(),
            getBedsAPI(),
            getPgUsersAPI(),
          ]);

        if (propsRes.status === "fulfilled" && propsRes.value?.success && Array.isArray(propsRes.value.data)) {
          setProperties(propsRes.value.data);
        }
        if (bldgsRes.status === "fulfilled" && bldgsRes.value?.success && Array.isArray(bldgsRes.value.data)) {
          setBuildings(bldgsRes.value.data);
        }
        if (floorsRes.status === "fulfilled" && floorsRes.value?.success && Array.isArray(floorsRes.value.data)) {
          setFloors(floorsRes.value.data);
        }
        if (roomsRes.status === "fulfilled" && roomsRes.value?.success && Array.isArray(roomsRes.value.data)) {
          setRooms(roomsRes.value.data);
        }
        if (bedsRes.status === "fulfilled" && bedsRes.value?.success && Array.isArray(bedsRes.value.data)) {
          setBeds(bedsRes.value.data);
        }
        if (usersRes.status === "fulfilled" && usersRes.value?.success && Array.isArray(usersRes.value.data)) {
          setUsers(usersRes.value.data);
        }
      } catch (err) {
        console.error("Failed to load filter metadata:", err);
      }
    };
    loadFiltersData();
  }, []);

  // Lookup maps for O(1) resolution
  const propertyMap = useMemo(() => new Map(properties.map((p) => [p._id, p])), [properties]);
  const buildingMap = useMemo(() => new Map(buildings.map((b) => [b._id, b])), [buildings]);
  const floorMap = useMemo(() => new Map(floors.map((f) => [f._id, f])), [floors]);
  const roomMap = useMemo(() => new Map(rooms.map((r) => [r._id, r])), [rooms]);
  const userMap = useMemo(() => new Map(users.map((u) => [u._id, u])), [users]);

  const bedMap = useMemo(() => {
    const map = new Map<string, Bed>();
    for (const b of beds) {
      map.set(b._id, b);
    }
    // Also include beds found in residents' currentAllocation
    for (const u of users) {
      if (u.currentAllocation?.bed?._id) {
        map.set(u.currentAllocation.bed._id, {
          _id: u.currentAllocation.bed._id,
          bedNumber: u.currentAllocation.bed.bedNumber,
          roomId: u.currentAllocation.room?._id || "",
        } as any);
      }
    }
    return map;
  }, [beds, users]);

  // Robust location and resident details resolver
  const resolveItemDetails = useCallback(
    (item: RoomBedHistoryItem) => {
      // 1. Room resolution
      const rId = typeof item.roomId === "object" ? item.roomId?._id : item.roomId;
      const room =
        (rId ? roomMap.get(rId) : null) ||
        (typeof item.roomId === "object" ? (item.roomId as any) : null);
      const roomNumber = room?.roomNumber ? `Room ${room.roomNumber}` : "";

      // 2. Bed resolution
      const bId = typeof item.bedId === "object" ? item.bedId?._id : item.bedId;
      const bed =
        (bId ? bedMap.get(bId) : null) ||
        (typeof item.bedId === "object" ? (item.bedId as any) : null);
      const bedNumber = bed?.bedNumber || "";

      // 3. Location hierarchy resolution
      const pId = typeof item.propertyId === "object" ? item.propertyId?._id : item.propertyId;
      const bldgId = typeof item.buildingId === "object" ? item.buildingId?._id : item.buildingId;
      const fId = typeof item.floorId === "object" ? item.floorId?._id : item.floorId;

      const property =
        (pId ? propertyMap.get(pId) : null) ||
        (room?.propertyId ? (typeof room.propertyId === "object" ? room.propertyId : propertyMap.get(room.propertyId)) : null);
      const building =
        (bldgId ? buildingMap.get(bldgId) : null) ||
        (room?.buildingId ? (typeof room.buildingId === "object" ? room.buildingId : buildingMap.get(room.buildingId)) : null);
      const floor =
        (fId ? floorMap.get(fId) : null) ||
        (room?.floorId ? (typeof room.floorId === "object" ? room.floorId : floorMap.get(room.floorId)) : null);

      const propertyName = property?.name || "";
      const buildingName = building?.name || "";
      const floorName = floor?.name
        ? floor.name
        : floor?.floorNumber !== undefined
        ? `Floor ${floor.floorNumber}`
        : "";

      // 4. Resident resolution
      let residentName = item.residentFullName || item.residentName || "";
      let residentMobile = "";

      if (item.userId) {
        if (typeof item.userId === "object") {
          const fn = item.userId.profile?.firstName || "";
          const ln = item.userId.profile?.lastName || "";
          residentName =
            residentName ||
            `${fn} ${ln}`.trim() ||
            item.userId.fullName ||
            item.userId.name ||
            item.userId.mobile ||
            "";
          residentMobile = item.userId.mobile || "";
        } else {
          const u = userMap.get(item.userId);
          if (u) {
            const fn = u.profile?.firstName || "";
            const ln = u.profile?.lastName || "";
            residentName = residentName || `${fn} ${ln}`.trim() || u.mobile;
            residentMobile = u.mobile;
          }
        }
      }

      // 5. Performed By resolution
      let performedByName = "Admin";
      let performedByMobile = "";
      if (item.performedBy) {
        if (typeof item.performedBy === "object") {
          performedByName =
            item.performedBy.role === "PG_ADMIN"
              ? "PG Admin"
              : item.performedBy.role?.replace(/_/g, " ") || "Admin";
          performedByMobile = item.performedBy.mobile || "";
        } else {
          performedByName = "PG Admin";
        }
      }

      return {
        roomNumber,
        bedNumber,
        propertyName,
        buildingName,
        floorName,
        residentName,
        residentMobile,
        performedByName,
        performedByMobile,
      };
    },
    [roomMap, bedMap, propertyMap, buildingMap, floorMap, userMap],
  );

  // Fetch history based on current selection
  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      let res;
      if (selectedBedId) {
        res = await getBedHistoryAPI(selectedBedId);
      } else if (selectedRoomId) {
        res = await getRoomHistoryAPI(selectedRoomId);
      } else {
        res = await getRoomBedHistoryAPI({
          propertyId: selectedPropertyId || undefined,
          roomId: selectedRoomId || undefined,
          bedId: selectedBedId || undefined,
          userId: selectedUserId || undefined,
          action: actionFilter && actionFilter !== "ALL" ? actionFilter : undefined,
        });
      }

      if (res.success && Array.isArray(res.data)) {
        setHistoryItems(res.data);
      } else {
        setHistoryItems([]);
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to load audit history");
      setErrorMessage(msg);
      setHistoryItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [selectedPropertyId, selectedRoomId, selectedBedId, selectedUserId, actionFilter]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleRefresh = async () => {
    showToastInfo("Refreshing history logs...");
    await loadHistory();
    showToastSuccess("History updated");
  };

  const handleClearFilters = () => {
    setSelectedPropertyId("");
    setSelectedRoomId("");
    setSelectedBedId("");
    setSelectedUserId("");
    setActionFilter("");
    setSearchQuery("");
    setSearchParams({});
  };

  // Stats calculation
  const stats = useMemo(() => {
    let allocations = 0;
    let statusChanges = 0;
    let deactivations = 0;

    for (const item of historyItems) {
      const act = (item.action || "").toUpperCase();
      if (act.includes("ALLOCAT")) allocations++;
      else if (act.includes("STATUS")) statusChanges++;
      else if (act.includes("DEACTIVAT") || act.includes("DELET") || act.includes("RELEASE")) deactivations++;
    }

    return {
      total: historyItems.length,
      allocations,
      statusChanges,
      deactivations,
    };
  }, [historyItems]);

  // Filter client-side by search query and dropdown selections
  const filteredHistory = useMemo(() => {
    return historyItems.filter((item) => {
      // 1. Action filter
      if (actionFilter) {
        const itemAct = item.action.toUpperCase();
        const filterAct = actionFilter.toUpperCase();
        if (itemAct !== filterAct) {
          if (filterAct === "BED_RELEASE" && itemAct.includes("RELEASE")) {
            // Match
          } else if (filterAct === "BED_ALLOCATION" && itemAct.includes("ALLOCAT")) {
            // Match
          } else {
            return false;
          }
        }
      }

      // 2. Property filter
      if (selectedPropertyId) {
        const pId = typeof item.propertyId === "object" ? item.propertyId?._id : item.propertyId;
        if (pId && pId !== selectedPropertyId) return false;
      }

      // 3. Room filter
      if (selectedRoomId) {
        const rId = typeof item.roomId === "object" ? item.roomId?._id : item.roomId;
        if (rId && rId !== selectedRoomId) return false;
      }

      // 4. Bed filter
      if (selectedBedId) {
        const bId = typeof item.bedId === "object" ? item.bedId?._id : item.bedId;
        if (bId && bId !== selectedBedId) return false;
      }

      // 5. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const details = resolveItemDetails(item);
        const actionDisplay = getActionDisplay(item.action).label.toLowerCase();
        const rawAction = item.action.toLowerCase();
        const residentName = details.residentName.toLowerCase();
        const residentMobile = details.residentMobile.toLowerCase();
        const roomNum = details.roomNumber.toLowerCase();
        const bedNum = details.bedNumber.toLowerCase();
        const propName = details.propertyName.toLowerCase();
        const prevStatus = (item.previousStatus || "").toLowerCase();
        const newStatus = (item.newStatus || "").toLowerCase();
        const remarks = (item.remarks || "").toLowerCase();

        return (
          actionDisplay.includes(q) ||
          rawAction.includes(q) ||
          residentName.includes(q) ||
          residentMobile.includes(q) ||
          roomNum.includes(q) ||
          bedNum.includes(q) ||
          propName.includes(q) ||
          prevStatus.includes(q) ||
          newStatus.includes(q) ||
          remarks.includes(q)
        );
      }

      return true;
    });
  }, [
    historyItems,
    actionFilter,
    selectedPropertyId,
    selectedRoomId,
    selectedBedId,
    searchQuery,
    resolveItemDetails,
  ]);

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-200">
      {/* 1. Dedicated Header Banner */}
      <header className="p-5 sm:p-6 bg-white rounded-3xl border border-[#E8E0D8] shadow-2xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E8E0D8]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#285F49] flex items-center justify-center text-white shadow-lg shadow-[#285F49]/20 shrink-0">
              <History size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight leading-none">
                  Room & Bed Activity History
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8]">
                  {stats.total} Total Logs
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {stats.allocations} Allocations
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
                  {stats.statusChanges} Status Updates
                </span>
                {stats.deactivations > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-rose-50 text-rose-700 border border-rose-200">
                    {stats.deactivations} Deactivations
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Real-time audit log of bed check-ins, status transitions, releases, and room changes.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(selectedPropertyId || selectedRoomId || selectedBedId || actionFilter || searchQuery) && (
              <button
                onClick={handleClearFilters}
                className="h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white hover:bg-[#F7EEE5] text-slate-700 hover:text-[#285F49] text-xs font-semibold transition cursor-pointer shadow-2xs"
              >
                Clear Filters
              </button>
            )}
            <button
              onClick={handleRefresh}
              disabled={isLoading}
              className="h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white hover:bg-[#F7EEE5] text-slate-700 hover:text-[#285F49] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            >
              <RefreshCw size={14} className={isLoading ? "animate-spin text-[#285F49]" : ""} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* 2. Control Bar: Search & Quick Filters */}
        <div className="space-y-3">
          <div className="relative w-full">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search by resident name, mobile, room number, bed, action, or remarks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-9 rounded-xl bg-[#FAF7F2] border border-[#E8E0D8] text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/20 transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Property Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Property
              </label>
              <select
                value={selectedPropertyId}
                onChange={(e) => setSelectedPropertyId(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-[#E8E0D8] bg-white text-xs text-slate-800 focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/20 cursor-pointer"
              >
                <option value="">All Properties</option>
                {properties.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Room Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Room
              </label>
              <select
                value={selectedRoomId}
                onChange={(e) => {
                  setSelectedRoomId(e.target.value);
                  setSelectedBedId("");
                }}
                className="w-full h-9 px-3 rounded-xl border border-[#E8E0D8] bg-white text-xs text-slate-800 focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/20 cursor-pointer"
              >
                <option value="">All Rooms</option>
                {rooms
                  .filter((r) => {
                    if (!selectedPropertyId) return true;
                    const pId = typeof r.propertyId === "object" ? r.propertyId._id : r.propertyId;
                    return pId === selectedPropertyId;
                  })
                  .map((r) => (
                    <option key={r._id} value={r._id}>
                      Room {r.roomNumber} {r.roomType ? `(${String(r.roomType).replace(/_/g, " ")})` : ""}
                    </option>
                  ))}
              </select>
            </div>

            {/* Bed Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Bed
              </label>
              <select
                value={selectedBedId}
                onChange={(e) => setSelectedBedId(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-[#E8E0D8] bg-white text-xs text-slate-800 focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/20 cursor-pointer"
              >
                <option value="">All Beds</option>
                {beds
                  .filter((b) => {
                    if (!selectedRoomId) return true;
                    const rId = typeof b.roomId === "object" ? b.roomId._id : b.roomId;
                    return rId === selectedRoomId;
                  })
                  .map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.bedNumber}
                    </option>
                  ))}
              </select>
            </div>

            {/* Action Type Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Activity Type
              </label>
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-[#E8E0D8] bg-white text-xs text-slate-800 focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/20 cursor-pointer font-medium"
              >
                {ACTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* 3. Error Banner */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle size={16} className="text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="p-1 text-rose-600 hover:text-rose-800 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 4. History Logs Table */}
      <div className="p-4 sm:p-5 lg:p-6 bg-white border border-[#E8E0D8] rounded-3xl space-y-4 shadow-2xs">
        {isLoading ? (
          <div className="p-16 text-center text-slate-400 text-xs space-y-2">
            <RefreshCw size={24} className="animate-spin text-[#285F49] mx-auto" />
            <p>Loading activity history...</p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="p-16 text-center rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] space-y-3">
            <History size={36} className="mx-auto text-slate-400" />
            <p className="text-sm font-semibold text-slate-800">No History Records Found</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchQuery || actionFilter || selectedPropertyId || selectedRoomId || selectedBedId
                ? "No activity logs match your active search and filter criteria."
                : "No room or bed activity has been recorded yet."}
            </p>
            {(searchQuery || actionFilter || selectedPropertyId || selectedRoomId || selectedBedId) && (
              <button
                onClick={handleClearFilters}
                className="mt-2 px-4 py-2 rounded-xl bg-[#F7EEE5] hover:bg-[#F0D8C0] text-[#285F49] border border-[#E8E0D8] text-xs font-bold transition cursor-pointer"
              >
                Reset All Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <table className="w-full text-left text-xs text-slate-700 table-auto">
              <thead className="bg-[#FAF7F2] text-[10px] uppercase font-bold text-slate-500 border-b border-[#E8E0D8]">
                <tr>
                  <th className="py-3 px-3">Date & Time</th>
                  <th className="py-3 px-2.5 whitespace-nowrap">Activity</th>
                  <th className="py-3 px-2.5 whitespace-nowrap">Location (Room & Bed)</th>
                  <th className="py-3 px-2.5 whitespace-nowrap">Status Change</th>
                  <th className="py-3 px-2.5 whitespace-nowrap">Resident</th>
                  <th className="py-3 px-2.5 whitespace-nowrap">Performed By</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E0D8]">
                {filteredHistory.map((item) => {
                  const details = resolveItemDetails(item);
                  const actionMeta = getActionDisplay(item.action);
                  const ActionIcon = actionMeta.icon;

                  return (
                    <tr key={item._id} className="hover:bg-[#FAF7F2]/70 transition">
                      {/* 1. Date & Time */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-[#FAF7F2] border border-[#E8E0D8] text-slate-500 flex items-center justify-center shrink-0">
                            <Clock size={12} />
                          </div>
                          <div>
                            <span className="font-semibold text-slate-900 block text-xs">
                              {formatDate(item.createdAt)}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {formatTime(item.createdAt)}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 2. Activity Badge */}
                      <td className="py-3.5 px-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border shadow-2xs ${actionMeta.color}`}
                        >
                          <ActionIcon size={13} className={actionMeta.iconColor} />
                          <span>{actionMeta.label}</span>
                        </span>
                      </td>

                      {/* 3. Location (Room & Bed) */}
                      <td className="py-3.5 px-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-[#F7EEE5] border border-[#E8E0D8] text-[#285F49] flex items-center justify-center shrink-0">
                            {details.bedNumber ? <BedDouble size={13} /> : <DoorOpen size={13} />}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              {details.bedNumber && (
                                <span className="font-bold text-slate-900 text-xs">
                                  {details.bedNumber}
                                </span>
                              )}
                              {details.bedNumber && details.roomNumber && (
                                <span className="text-slate-300">•</span>
                              )}
                              {details.roomNumber && (
                                <span className="font-semibold text-slate-800 text-xs">
                                  {details.roomNumber}
                                </span>
                              )}
                              {!details.bedNumber && !details.roomNumber && (
                                <span className="text-slate-400 italic text-xs">Facility</span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 block font-medium">
                              {[details.floorName, details.buildingName, details.propertyName]
                                .filter(Boolean)
                                .join(" • ") || "Assigned Property"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 4. Status Transition */}
                      <td className="py-3.5 px-2.5 whitespace-nowrap">
                        {item.previousStatus && item.newStatus && item.previousStatus !== item.newStatus ? (
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${getStatusPill(
                                item.previousStatus,
                              )}`}
                            >
                              {item.previousStatus}
                            </span>
                            <ArrowRight size={11} className="text-slate-400 shrink-0" />
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${getStatusPill(
                                item.newStatus,
                              )}`}
                            >
                              {item.newStatus}
                            </span>
                          </div>
                        ) : item.newStatus ? (
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${getStatusPill(
                              item.newStatus,
                            )}`}
                          >
                            {item.newStatus}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>

                      {/* 5. Associated Resident */}
                      <td className="py-3.5 px-2.5 whitespace-nowrap">
                        {details.residentName ? (
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-xl bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8] flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                              {details.residentName[0] || "R"}
                            </div>
                            <div>
                              <span className="font-semibold text-slate-900 text-xs block">
                                {details.residentName}
                              </span>
                              {details.residentMobile && (
                                <span className="text-[10px] text-slate-400 font-mono block">
                                  {details.residentMobile}
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-xs">—</span>
                        )}
                      </td>

                      {/* 6. Performed By */}
                      <td className="py-3.5 px-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                            <User size={12} />
                          </div>
                          <div>
                            <span className="font-semibold text-slate-800 text-xs block">
                              {details.performedByName}
                            </span>
                            {details.performedByMobile && (
                              <span className="text-[10px] text-slate-400 font-mono block">
                                {details.performedByMobile}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 7. Remarks */}
                      <td className="py-3.5 px-3 text-right max-w-xs whitespace-normal">
                        {item.remarks ? (
                          <p className="text-[11px] text-slate-600 font-medium truncate" title={item.remarks}>
                            {item.remarks}
                          </p>
                        ) : (
                          <span className="text-slate-400 italic text-xs">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default RoomBedHistoryPage;
