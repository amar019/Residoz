import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  History,
  RefreshCw,
  Search,
  User,
  Clock,
  AlertCircle,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { Room, Bed, RoomBedHistoryItem } from "../../../types/roomBed.types";
import { getPropertiesAPI } from "../../properties/propertyAPI";
import { getRoomsAPI } from "../../rooms/roomsAPI";
import { getBedsAPI } from "../../beds/bedsAPI";
import {
  getRoomBedHistoryAPI,
  getRoomHistoryAPI,
  getBedHistoryAPI,
} from "../historyAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showToastInfo } from "../../../lib/sweetalert";

export const RoomBedHistoryPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialPropertyId = searchParams.get("propertyId") || "";
  const initialRoomId = searchParams.get("roomId") || "";
  const initialBedId = searchParams.get("bedId") || "";
  const initialUserId = searchParams.get("userId") || "";
  const initialAction = searchParams.get("action") || "";

  // Data states
  const [properties, setProperties] = useState<Property[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);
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

  // Load properties, rooms, beds for filter dropdowns
  useEffect(() => {
    const loadFiltersData = async () => {
      try {
        const [propsRes, roomsRes, bedsRes] = await Promise.all([
          getPropertiesAPI(),
          getRoomsAPI(),
          getBedsAPI(),
        ]);
        if (propsRes.success && Array.isArray(propsRes.data)) setProperties(propsRes.data);
        if (roomsRes.success && Array.isArray(roomsRes.data)) setRooms(roomsRes.data);
        if (bedsRes.success && Array.isArray(bedsRes.data)) setBeds(bedsRes.data);
      } catch (err) {
        console.error("Failed to load filter metadata:", err);
      }
    };
    loadFiltersData();
  }, []);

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

  // Filter client-side by text
  const filteredHistory = historyItems.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const action = item.action.toLowerCase();
    const remarks = (item.remarks || "").toLowerCase();
    const userName =
      typeof item.userId === "object" && item.userId?.profile?.firstName
        ? `${item.userId.profile.firstName} ${item.userId.profile.lastName || ""}`.toLowerCase()
        : "";
    return action.includes(q) || remarks.includes(q) || userName.includes(q);
  });

  const renderActionBadge = (action: string) => {
    const act = action.toUpperCase();
    if (act.includes("ALLOCAT")) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          {action}
        </span>
      );
    }
    if (act.includes("RELEASE") || act.includes("DELET")) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
          {action}
        </span>
      );
    }
    if (act.includes("STATUS") || act.includes("MAINTENANCE")) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          {action}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
        {action}
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* 1. Header Banner */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/25 shrink-0">
            <History size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none">
                Room & Bed Audit History
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-orange-50 text-orange-700 border border-orange-200">
                PG_ADMIN
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                Audit Trail
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Historical activity timeline of allocations, bed releases, maintenance events, and room updates.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleClearFilters}
            className="h-10 px-3.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
          >
            Clear Filters
          </button>
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="h-10 px-3.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            <span>Refresh</span>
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

      {/* 3. Filter Bar */}
      <div className="p-4 sm:p-5 bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
        {/* Search */}
        <div className="relative">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Search history by action type, remarks, or resident name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
          />
        </div>

        {/* Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          {/* Property */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Property
            </label>
            <select
              value={selectedPropertyId}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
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

          {/* Room */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Specific Room
            </label>
            <select
              value={selectedRoomId}
              onChange={(e) => {
                setSelectedRoomId(e.target.value);
                setSelectedBedId("");
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            >
              <option value="">All Rooms</option>
              {rooms.map((r) => (
                <option key={r._id} value={r._id}>
                  Room {r.roomNumber} ({r.roomType})
                </option>
              ))}
            </select>
          </div>

          {/* Bed */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Specific Bed
            </label>
            <select
              value={selectedBedId}
              onChange={(e) => setSelectedBedId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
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

          {/* Action */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Action Type
            </label>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            >
              <option value="">All Actions</option>
              <option value="BED_ALLOCATED">BED_ALLOCATED</option>
              <option value="BED_RELEASED">BED_RELEASED</option>
              <option value="STATUS_CHANGED">STATUS_CHANGED</option>
              <option value="ROOM_CREATED">ROOM_CREATED</option>
              <option value="BED_CREATED">BED_CREATED</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4. History Logs Timeline / Table */}
      {isLoading ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-2xs">
          <RefreshCw size={24} className="animate-spin text-orange-500 mx-auto mb-3" />
          <p className="text-xs font-semibold text-slate-600">Loading audit history...</p>
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto border border-orange-100">
            <History size={24} />
          </div>
          <h3 className="text-sm font-bold text-slate-800">No History Records Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            There are no recorded audit events matching the selected room, bed, or action filters.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Timestamp</th>
                  <th className="px-5 py-3.5">Action</th>
                  <th className="px-5 py-3.5">Entity Info</th>
                  <th className="px-5 py-3.5">Associated User</th>
                  <th className="px-5 py-3.5">Remarks / Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((item) => {
                  const formattedDate = item.createdAt
                    ? new Date(item.createdAt).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })
                    : "—";

                  const residentName =
                    typeof item.userId === "object" && item.userId?.profile?.firstName
                      ? `${item.userId.profile.firstName} ${item.userId.profile.lastName || ""}`.trim()
                      : typeof item.userId === "object" && item.userId?.mobile
                      ? item.userId.mobile
                      : typeof item.userId === "string"
                      ? item.userId
                      : "—";

                  const roomName =
                    typeof item.roomId === "object"
                      ? `Room ${item.roomId.roomNumber}`
                      : typeof item.roomId === "string"
                      ? `Room ID ${item.roomId}`
                      : null;

                  const bedName =
                    typeof item.bedId === "object"
                      ? `Bed ${item.bedId.bedNumber}`
                      : typeof item.bedId === "string"
                      ? `Bed ID ${item.bedId}`
                      : null;

                  return (
                    <tr key={item._id} className="hover:bg-slate-50/70 transition">
                      {/* Timestamp */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-slate-600 font-medium">
                          <Clock size={13} className="text-slate-400" />
                          <span>{formattedDate}</span>
                        </div>
                      </td>

                      {/* Action */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        {renderActionBadge(item.action)}
                      </td>

                      {/* Entity Info */}
                      <td className="px-5 py-4">
                        <div className="space-y-0.5">
                          {roomName && (
                            <span className="font-bold text-slate-900 block">{roomName}</span>
                          )}
                          {bedName && (
                            <span className="text-[11px] text-slate-500 font-medium block">
                              {bedName}
                            </span>
                          )}
                          {!roomName && !bedName && (
                            <span className="text-slate-400 italic">General</span>
                          )}
                        </div>
                      </td>

                      {/* Associated User */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          {residentName !== "—" && <User size={13} className="text-slate-400" />}
                          <span>{residentName}</span>
                        </div>
                      </td>

                      {/* Remarks */}
                      <td className="px-5 py-4 text-slate-600 max-w-xs">
                        {item.remarks ? (
                          <p className="line-clamp-2">{item.remarks}</p>
                        ) : item.details && Object.keys(item.details).length > 0 ? (
                          <span className="font-mono text-[10px] text-slate-500">
                            {JSON.stringify(item.details)}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">—</span>
                        )}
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
  );
};

export default RoomBedHistoryPage;
