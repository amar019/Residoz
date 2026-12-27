import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Building2,
  Layers,
  Plus,
  RefreshCw,
  Search,
  AlertCircle,
  Edit,
  Trash2,
  Power,
  MoreVertical,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  X,
} from "lucide-react";
import { useActiveProperty } from "../../../utils/useActiveProperty";
import type { Building, Floor, EntityStatus } from "../../../types/roomBed.types";
import {
  getBuildingsAPI,
  updateBuildingAPI,
  deleteBuildingAPI,
} from "../../buildings/buildingsAPI";
import {
  getFloorsAPI,
  updateFloorAPI,
  deleteFloorAPI,
} from "../../floors/floorsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import {
  showToastSuccess,
  showConfirmDialog,
  showErrorAlert,
} from "../../../lib/sweetalert";

import { CreateBuildingModal } from "../../buildings/components/CreateBuildingModal";
import { EditBuildingModal } from "../../buildings/components/EditBuildingModal";
import { CreateFloorModal } from "../../floors/components/CreateFloorModal";
import { EditFloorModal } from "../../floors/components/EditFloorModal";

export const BuildingsFloorsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialPropertyId = searchParams.get("propertyId") || "";
  const initialBuildingId = searchParams.get("buildingId") || "";

  const {
    activePropertyId: selectedPropertyId,
    properties,
    setActivePropertyId: setGlobalActivePropertyId,
  } = useActiveProperty();

  const [buildings, setBuildings] = useState<Building[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);

  // Filters
  const [statusFilter, setStatusFilter] = useState<EntityStatus | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Loading & error
  const [isLoadingBuildings, setIsLoadingBuildings] = useState(false);
  const [isLoadingFloors, setIsLoadingFloors] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Expand / collapse building cards (all expanded by default)
  const [collapsedBuildingIds, setCollapsedBuildingIds] = useState<Set<string>>(
    () => new Set(),
  );

  // Single active ⋮ menu at a time
  const [openMenu, setOpenMenu] = useState<{
    type: "building" | "floor";
    id: string;
  } | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  // Modals state
  const [isCreateBuildingOpen, setIsCreateBuildingOpen] = useState(false);
  const [isEditBuildingOpen, setIsEditBuildingOpen] = useState(false);
  const [activeBuildingToEdit, setActiveBuildingToEdit] = useState<Building | null>(null);

  const [isCreateFloorOpen, setIsCreateFloorOpen] = useState(false);
  const [defaultBuildingIdForNewFloor, setDefaultBuildingIdForNewFloor] =
    useState<string>(initialBuildingId);
  const [isEditFloorOpen, setIsEditFloorOpen] = useState(false);
  const [activeFloorToEdit, setActiveFloorToEdit] = useState<Floor | null>(null);

  // Close menus on outside click or Escape
  useEffect(() => {
    if (!openMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [openMenu]);

  // Sync deep-link ?propertyId=... into global active property once
  useEffect(() => {
    if (initialPropertyId && initialPropertyId !== selectedPropertyId) {
      setGlobalActivePropertyId(initialPropertyId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPropertyId]);

  // Fetch buildings (single call per property/status change)
  const loadBuildings = useCallback(
    async (propertyId?: string) => {
      setIsLoadingBuildings(true);
      setErrorMessage(null);
      try {
        const res = await getBuildingsAPI({
          propertyId: propertyId || undefined,
          status: statusFilter !== "ALL" ? statusFilter : undefined,
        });
        if (res.success && Array.isArray(res.data)) {
          setBuildings(res.data);
        }
      } catch (err: unknown) {
        setErrorMessage(extractApiErrorMessage(err, "Failed to load buildings"));
      } finally {
        setIsLoadingBuildings(false);
      }
    },
    [statusFilter],
  );

  // Fetch floors (single call per property/status change)
  const loadFloors = useCallback(
    async (propertyId?: string) => {
      setIsLoadingFloors(true);
      try {
        const res = await getFloorsAPI({
          propertyId: propertyId || undefined,
          status: statusFilter !== "ALL" ? statusFilter : undefined,
        });
        if (res.success && Array.isArray(res.data)) {
          setFloors(res.data);
        }
      } catch (err: unknown) {
        setErrorMessage(extractApiErrorMessage(err, "Failed to load floors"));
      } finally {
        setIsLoadingFloors(false);
      }
    },
    [statusFilter],
  );

  useEffect(() => {
    loadBuildings(selectedPropertyId || undefined);
    loadFloors(selectedPropertyId || undefined);
  }, [selectedPropertyId, statusFilter, loadBuildings, loadFloors]);

  // Group floors by buildingId sorted ascending by floorNumber
  const floorsByBuildingId = useMemo(() => {
    const map = new Map<string, Floor[]>();
    for (const flr of floors) {
      const bId =
        typeof flr.buildingId === "object" ? flr.buildingId?._id : flr.buildingId;
      if (!bId) continue;
      if (!map.has(bId)) map.set(bId, []);
      map.get(bId)!.push(flr);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.floorNumber ?? 0) - (b.floorNumber ?? 0));
    }
    return map;
  }, [floors]);

  // Filtered buildings (matches building name, description, OR any nested floor name)
  const filteredBuildings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return buildings.filter((b) => {
      const bPropId =
        typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId;
      if (selectedPropertyId && bPropId !== selectedPropertyId) return false;
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (!q) return true;

      const bFloors = floorsByBuildingId.get(b._id) || [];
      const matchesBuilding =
        b.name.toLowerCase().includes(q) ||
        (b.description || "").toLowerCase().includes(q);
      const matchesFloor = bFloors.some(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          `floor ${f.floorNumber}`.includes(q) ||
          `f${f.floorNumber}`.includes(q),
      );
      return matchesBuilding || matchesFloor;
    });
  }, [buildings, selectedPropertyId, statusFilter, searchQuery, floorsByBuildingId]);

  // Summary metrics
  const summaryStats = useMemo(() => {
    const activeBuildings = buildings.filter((b) => b.status === "ACTIVE").length;
    const activeFloors = floors.filter((f) => f.status === "ACTIVE").length;
    return {
      totalBuildings: buildings.length,
      totalFloors: floors.length,
      activeBuildings,
      activeFloors,
    };
  }, [buildings, floors]);

  const hasActiveFilters = Boolean(searchQuery.trim() || statusFilter !== "ALL");

  const toggleExpandBuilding = (buildingId: string) => {
    setCollapsedBuildingIds((prev) => {
      const next = new Set(prev);
      if (next.has(buildingId)) next.delete(buildingId);
      else next.add(buildingId);
      return next;
    });
  };

  const handleOpenAddFloor = (buildingId: string) => {
    setDefaultBuildingIdForNewFloor(buildingId);
    setIsCreateFloorOpen(true);
  };

  // Existing floor numbers for the building selected in CreateFloorModal
  const existingFloorNumbers = useMemo(() => {
    if (!defaultBuildingIdForNewFloor) return [];
    const list = floorsByBuildingId.get(defaultBuildingIdForNewFloor) || [];
    return list.map((f) => f.floorNumber);
  }, [floorsByBuildingId, defaultBuildingIdForNewFloor]);

  // Action: Toggle Building Status
  const handleToggleBuildingStatus = async (building: Building) => {
    const nextStatus: EntityStatus =
      building.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const confirmed = await showConfirmDialog({
      title: `${nextStatus === "INACTIVE" ? "Deactivate" : "Activate"} Building?`,
      text: `Are you sure you want to mark "${building.name}" as ${nextStatus}? ${
        nextStatus === "INACTIVE"
          ? "Deactivating this building will prevent new room allocations inside it."
          : ""
      }`,
      confirmButtonText: `Yes, Set to ${nextStatus}`,
      isDestructive: nextStatus === "INACTIVE",
    });
    if (!confirmed) return;

    try {
      const res = await updateBuildingAPI(building._id, { status: nextStatus });
      if (res.success) {
        showToastSuccess(`Building "${building.name}" is now ${nextStatus}`);
        loadBuildings(selectedPropertyId || undefined);
      }
    } catch (err: unknown) {
      showErrorAlert("Status Update Failed", extractApiErrorMessage(err));
    }
  };

  // Action: Delete Building
  const handleDeleteBuilding = async (building: Building) => {
    const confirmed = await showConfirmDialog({
      title: "Delete Building?",
      text: `Are you sure you want to permanently delete "${building.name}"? This action cannot be undone.`,
      confirmButtonText: "Yes, Delete",
      isDestructive: true,
    });
    if (!confirmed) return;

    try {
      const res = await deleteBuildingAPI(building._id);
      if (res.success) {
        showToastSuccess(`Building "${building.name}" deleted.`);
        loadBuildings(selectedPropertyId || undefined);
        loadFloors(selectedPropertyId || undefined);
      }
    } catch (err: unknown) {
      showErrorAlert("Delete Failed", extractApiErrorMessage(err));
    }
  };

  // Action: Toggle Floor Status
  const handleToggleFloorStatus = async (floor: Floor) => {
    const nextStatus: EntityStatus =
      floor.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const confirmed = await showConfirmDialog({
      title: `${nextStatus === "INACTIVE" ? "Deactivate" : "Activate"} Floor?`,
      text: `Are you sure you want to set "${floor.name}" (Floor ${floor.floorNumber}) to ${nextStatus}?`,
      confirmButtonText: `Yes, Set to ${nextStatus}`,
      isDestructive: nextStatus === "INACTIVE",
    });
    if (!confirmed) return;

    try {
      const res = await updateFloorAPI(floor._id, { status: nextStatus });
      if (res.success) {
        showToastSuccess(`Floor "${floor.name}" is now ${nextStatus}`);
        loadFloors(selectedPropertyId || undefined);
      }
    } catch (err: unknown) {
      showErrorAlert("Status Update Failed", extractApiErrorMessage(err));
    }
  };

  // Action: Delete Floor
  const handleDeleteFloor = async (floor: Floor) => {
    const confirmed = await showConfirmDialog({
      title: "Delete Floor?",
      text: `Are you sure you want to delete "${floor.name}" (Floor ${floor.floorNumber})?`,
      confirmButtonText: "Yes, Delete",
      isDestructive: true,
    });
    if (!confirmed) return;

    try {
      const res = await deleteFloorAPI(floor._id);
      if (res.success) {
        showToastSuccess(`Floor "${floor.name}" deleted.`);
        loadFloors(selectedPropertyId || undefined);
      }
    } catch (err: unknown) {
      showErrorAlert("Delete Failed", extractApiErrorMessage(err));
    }
  };

  const isLoading = isLoadingBuildings || isLoadingFloors;

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* 1. Compact Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#164E35] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Building2 size={20} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#17251D] tracking-tight leading-tight">
              Buildings &amp; Floors
            </h1>
            <p className="text-xs text-[#5C6B62]">
              Organize buildings and floor levels across your PG
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateBuildingOpen(true)}
          className="h-10 px-4.5 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm shadow-[#164E35]/20 transition cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus size={15} />
          <span>Add Building</span>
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

      {/* 3. Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-[#DCE5DF] px-4 py-3.5 flex items-center gap-3.5 shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <div className="w-10 h-10 rounded-xl bg-[#EEF5F0] text-[#1E6042] border border-[#D8E7DD] flex items-center justify-center shrink-0">
            <Building2 size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6B62]">
              Total Buildings
            </p>
            <p className="text-xl font-black text-[#17251D] leading-tight tabular-nums">
              {summaryStats.totalBuildings}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE5DF] px-4 py-3.5 flex items-center gap-3.5 shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <div className="w-10 h-10 rounded-xl bg-[#EEF5F0] text-[#1E6042] border border-[#D8E7DD] flex items-center justify-center shrink-0">
            <Layers size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6B62]">
              Total Floors
            </p>
            <p className="text-xl font-black text-[#17251D] leading-tight tabular-nums">
              {summaryStats.totalFloors}
            </p>
          </div>
        </div>

        <div className="bg-[#F2FBF5] rounded-2xl border border-[#CBEAD6] px-4 py-3.5 flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#DAF3E3] text-[#1E6042] border border-[#BCE5CC] flex items-center justify-center shrink-0">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2F6A4A]">
                Active
              </p>
              <p className="text-xl font-black text-[#17251D] leading-tight tabular-nums">
                {summaryStats.activeBuildings}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-[#1E6042] bg-white/80 border border-[#BCE5CC] px-2.5 py-0.5 rounded-full whitespace-nowrap tabular-nums">
            {summaryStats.activeFloors} Floors
          </span>
        </div>
      </div>

      {/* 4. Compact Search + Status Toolbar */}
      <div className="bg-white rounded-2xl border border-[#DCE5DF] p-3 shadow-[0_1px_2px_rgba(23,37,29,0.03)] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C8A81] pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search building or floor..."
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

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative w-40">
            <select
              aria-label="Filter by Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as EntityStatus | "ALL")}
              className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            <ChevronDown
              size={14}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("ALL");
              }}
              className="h-9 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer transition"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* 5. Responsive Grid of Compact Expandable Building Cards */}
      {isLoading ? (
        <div className="p-10 text-center bg-white rounded-2xl border border-[#DCE5DF]">
          <RefreshCw size={22} className="animate-spin text-[#28513D] mx-auto mb-2.5" />
          <p className="text-xs font-semibold text-slate-600">
            Loading buildings and floors...
          </p>
        </div>
      ) : filteredBuildings.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-2xl border border-[#DCE5DF] space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#E6F5EC] text-[#1E6042] flex items-center justify-center mx-auto">
            <Building2 size={24} />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#17251D]">
              {hasActiveFilters ? "No matching buildings" : "Add your first building"}
            </h3>
            <p className="text-xs text-[#5C6B62] max-w-sm mx-auto">
              {hasActiveFilters
                ? "Try clearing your search or status filter."
                : "Create a building to organize floors, rooms, and beds in your PG."}
            </p>
          </div>
          {!hasActiveFilters && (
            <button
              type="button"
              onClick={() => setIsCreateBuildingOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold transition cursor-pointer"
            >
              <Plus size={14} />
              <span>Add Building</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {filteredBuildings.map((building) => {
            const propId =
              typeof building.propertyId === "object"
                ? building.propertyId._id
                : building.propertyId;
            const propName =
              typeof building.propertyId === "object"
                ? building.propertyId.name
                : properties.find((p) => p._id === building.propertyId)?.name ||
                  "Property";

            const buildingFloors = floorsByBuildingId.get(building._id) || [];
            const isExpanded = !collapsedBuildingIds.has(building._id);
            const isBuildingMenuOpen =
              openMenu?.type === "building" && openMenu.id === building._id;

            return (
              <section
                key={building._id}
                aria-label={building.name}
                className="bg-white rounded-2xl border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)] overflow-visible"
              >
                {/* Compact Building Header */}
                <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-[#EDF1EE]">
                  <button
                    type="button"
                    onClick={() => toggleExpandBuilding(building._id)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
                    aria-expanded={isExpanded}
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#164E35] text-white flex items-center justify-center shrink-0">
                      <Building2 size={15} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-sm font-extrabold text-[#17251D] leading-tight truncate">
                          {building.name}
                        </h2>
                        {building.status === "INACTIVE" && (
                          <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-[#FDF2F2] text-[#B42318] border border-[#F1CACA]">
                            INACTIVE
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#5C6B62] truncate">
                        {propName} • {buildingFloors.length}{" "}
                        {buildingFloors.length === 1 ? "Floor" : "Floors"}
                      </p>
                    </div>
                    <ChevronDown
                      size={15}
                      className={`text-[#6B7A71] group-hover:text-[#17251D] transition-transform shrink-0 ${
                        isExpanded ? "" : "-rotate-90"
                      }`}
                    />
                  </button>

                  {/* Right Actions: Visible + Add Floor + ⋮ Menu */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenAddFloor(building._id)}
                      className="h-7 px-2.5 rounded-lg bg-[#EEF5F0] hover:bg-[#DCECE2] text-[#164E35] border border-[#CBE0D2] text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                    >
                      <Plus size={12} strokeWidth={2.5} />
                      <span className="hidden sm:inline">Add Floor</span>
                    </button>

                    <div
                      ref={isBuildingMenuOpen ? menuContainerRef : undefined}
                      className="relative"
                    >
                      <button
                        type="button"
                        aria-label={`${building.name} actions`}
                        aria-haspopup="menu"
                        aria-expanded={isBuildingMenuOpen}
                        onClick={() =>
                          setOpenMenu(
                            isBuildingMenuOpen
                              ? null
                              : { type: "building", id: building._id },
                          )
                        }
                        className="w-7 h-7 rounded-lg hover:bg-[#F2F6F3] text-[#5C6B62] hover:text-[#17251D] flex items-center justify-center transition cursor-pointer"
                      >
                        <MoreVertical size={15} />
                      </button>

                      {isBuildingMenuOpen && (
                        <div
                          role="menu"
                          className="absolute right-0 top-full mt-1 w-44 bg-white rounded-xl border border-[#D9DED7] shadow-lg shadow-slate-900/10 py-1.5 z-40"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenu(null);
                              setActiveBuildingToEdit(building);
                              setIsEditBuildingOpen(true);
                            }}
                            className="w-full px-3 py-1.5 text-left text-xs font-medium text-[#17251D] hover:bg-[#F5F1E8] flex items-center gap-2 cursor-pointer"
                          >
                            <Edit size={13} className="text-[#5C6B62]" />
                            <span>Edit Building</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenu(null);
                              handleToggleBuildingStatus(building);
                            }}
                            className="w-full px-3 py-1.5 text-left text-xs font-medium text-[#17251D] hover:bg-[#F5F1E8] flex items-center gap-2 cursor-pointer"
                          >
                            <Power size={13} className="text-[#5C6B62]" />
                            <span>
                              {building.status === "ACTIVE"
                                ? "Deactivate"
                                : "Activate"}
                            </span>
                          </button>

                          <div className="my-1 border-t border-[#EEF2EE]" />

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenu(null);
                              handleDeleteBuilding(building);
                            }}
                            className="w-full px-3 py-1.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                          >
                            <Trash2 size={13} />
                            <span>Delete Building</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expandable Nested Floors Grid */}
                {isExpanded && (
                  <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-[#F8FAF8] rounded-b-2xl">
                    {buildingFloors.map((floor) => {
                      const roomCount = floor.roomsCount ?? floor.totalRooms;
                      const isFloorMenuOpen =
                        openMenu?.type === "floor" && openMenu.id === floor._id;

                      return (
                        <div
                          key={floor._id}
                          ref={isFloorMenuOpen ? menuContainerRef : undefined}
                          className={`relative rounded-xl border bg-white transition-all ${
                            floor.status === "INACTIVE"
                              ? "border-[#EBCACA] bg-[#FDF8F8]"
                              : "border-[#DCE5DF] hover:border-[#28513D]/55"
                          } ${isFloorMenuOpen ? "z-30" : ""}`}
                        >
                          {/* Entire floor tile is clickable -> navigates to Rooms & Beds for this floor */}
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/rooms-beds?propertyId=${propId}&buildingId=${building._id}&floorId=${floor._id}`,
                              )
                            }
                            className="w-full p-3 pr-9 text-left flex items-center gap-2.5 cursor-pointer rounded-xl"
                          >
                            <span className="w-9 h-9 rounded-lg bg-[#E5F6EC] text-[#164E35] border border-[#C7E6D3] flex items-center justify-center text-xs font-extrabold shrink-0">
                              F{floor.floorNumber}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-bold text-[#17251D] truncate">
                                  {floor.name}
                                </span>
                                {floor.status === "INACTIVE" && (
                                  <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[#FDECEC] text-[#B42318]">
                                    INACTIVE
                                  </span>
                                )}
                              </div>
                              <p className="text-[10.5px] text-[#5C6B62] flex items-center gap-1 mt-0.5">
                                <span>
                                  {roomCount !== undefined
                                    ? `${roomCount} ${roomCount === 1 ? "Room" : "Rooms"}`
                                    : `Level ${floor.floorNumber}`}
                                </span>
                                <ChevronRight size={11} className="text-[#28513D] shrink-0" />
                              </p>
                            </div>
                          </button>

                          {/* Floor ⋮ Menu */}
                          <button
                            type="button"
                            aria-label={`${floor.name} actions`}
                            aria-haspopup="menu"
                            aria-expanded={isFloorMenuOpen}
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenu(
                                isFloorMenuOpen
                                  ? null
                                  : { type: "floor", id: floor._id },
                              );
                            }}
                            className="absolute top-2 right-2 w-6 h-6 rounded-md text-[#5C6B62]/80 hover:text-[#17251D] hover:bg-[#F2F6F3] flex items-center justify-center cursor-pointer"
                          >
                            <MoreVertical size={13} />
                          </button>

                          {isFloorMenuOpen && (
                            <div
                              role="menu"
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-1.5 top-8 w-40 bg-white rounded-xl border border-[#D9DED7] shadow-lg shadow-slate-900/12 py-1 z-40"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenu(null);
                                  setActiveFloorToEdit(floor);
                                  setIsEditFloorOpen(true);
                                }}
                                className="w-full px-3 py-1.5 text-left text-xs font-medium text-[#17251D] hover:bg-[#F5F1E8] flex items-center gap-2 cursor-pointer"
                              >
                                <Edit size={12} className="text-[#5C6B62]" />
                                <span>Edit Floor</span>
                              </button>

                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenu(null);
                                  handleToggleFloorStatus(floor);
                                }}
                                className="w-full px-3 py-1.5 text-left text-xs font-medium text-[#17251D] hover:bg-[#F5F1E8] flex items-center gap-2 cursor-pointer"
                              >
                                <Power size={12} className="text-[#5C6B62]" />
                                <span>
                                  {floor.status === "ACTIVE"
                                    ? "Deactivate"
                                    : "Activate"}
                                </span>
                              </button>

                              <div className="my-1 border-t border-[#EEF2EE]" />

                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenu(null);
                                  handleDeleteFloor(floor);
                                }}
                                className="w-full px-3 py-1.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                              >
                                <Trash2 size={12} />
                                <span>Delete Floor</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Warm Brass Dashed + Add Floor Tile (consistent with Add Bed card) */}
                    <button
                      type="button"
                      onClick={() => handleOpenAddFloor(building._id)}
                      className="min-h-[62px] rounded-xl border-2 border-dashed border-[#D4B98C] hover:border-[#B08A52] bg-[#FBF6EE] hover:bg-[#F5ECDD] px-3 py-2.5 flex items-center justify-center gap-2 cursor-pointer transition group"
                    >
                      <span className="w-7 h-7 rounded-lg bg-[#846431] group-hover:bg-[#6E5227] text-white flex items-center justify-center shrink-0 transition-colors">
                        <Plus size={14} strokeWidth={2.5} />
                      </span>
                      <span className="text-xs font-bold text-[#846431]">
                        Add Floor
                      </span>
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <CreateBuildingModal
        isOpen={isCreateBuildingOpen}
        onClose={() => setIsCreateBuildingOpen(false)}
        properties={properties}
        defaultPropertyId={selectedPropertyId}
        onSuccess={() => loadBuildings(selectedPropertyId || undefined)}
      />

      <EditBuildingModal
        isOpen={isEditBuildingOpen}
        onClose={() => {
          setIsEditBuildingOpen(false);
          setActiveBuildingToEdit(null);
        }}
        building={activeBuildingToEdit}
        properties={properties}
        onSuccess={() => loadBuildings(selectedPropertyId || undefined)}
      />

      <CreateFloorModal
        isOpen={isCreateFloorOpen}
        onClose={() => setIsCreateFloorOpen(false)}
        properties={properties}
        buildings={buildings}
        defaultPropertyId={selectedPropertyId}
        defaultBuildingId={defaultBuildingIdForNewFloor}
        existingFloorNumbers={existingFloorNumbers}
        onSuccess={() => loadFloors(selectedPropertyId || undefined)}
      />

      <EditFloorModal
        isOpen={isEditFloorOpen}
        onClose={() => {
          setIsEditFloorOpen(false);
          setActiveFloorToEdit(null);
        }}
        floor={activeFloorToEdit}
        existingFloorNumbers={
          activeFloorToEdit
            ? (
                floorsByBuildingId.get(
                  typeof activeFloorToEdit.buildingId === "object"
                    ? activeFloorToEdit.buildingId._id
                    : activeFloorToEdit.buildingId,
                ) || []
              ).map((f) => f.floorNumber)
            : []
        }
        onSuccess={() => loadFloors(selectedPropertyId || undefined)}
      />
    </div>
  );
};

export default BuildingsFloorsPage;
