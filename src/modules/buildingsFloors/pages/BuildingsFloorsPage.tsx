import React, { useState, useEffect, useMemo, useCallback } from "react";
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
  ChevronRight,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { Building, Floor, EntityStatus } from "../../../types/roomBed.types";
import { getPropertiesAPI } from "../../properties/propertyAPI";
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
  showToastError,
  showToastInfo,
  showConfirmDialog,
  showErrorAlert,
} from "../../../lib/sweetalert";

import { CreateBuildingModal } from "../../buildings/components/CreateBuildingModal";
import { EditBuildingModal } from "../../buildings/components/EditBuildingModal";
import { CreateFloorModal } from "../../floors/components/CreateFloorModal";
import { EditFloorModal } from "../../floors/components/EditFloorModal";

export const BuildingsFloorsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Selected filters from query params or state
  const initialPropertyId = searchParams.get("propertyId") || "";
  const initialBuildingId = searchParams.get("buildingId") || "";

  // Data states
  const [properties, setProperties] = useState<Property[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);

  // Filter states
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(initialPropertyId);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>(initialBuildingId);
  const [statusFilter, setStatusFilter] = useState<EntityStatus | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"buildings" | "floors">("buildings");

  // Loading & error states
  const [isLoadingProperties, setIsLoadingProperties] = useState(false);
  const [isLoadingBuildings, setIsLoadingBuildings] = useState(false);
  const [isLoadingFloors, setIsLoadingFloors] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modals state
  const [isCreateBuildingOpen, setIsCreateBuildingOpen] = useState(false);
  const [isEditBuildingOpen, setIsEditBuildingOpen] = useState(false);
  const [activeBuildingToEdit, setActiveBuildingToEdit] = useState<Building | null>(null);

  const [isCreateFloorOpen, setIsCreateFloorOpen] = useState(false);
  const [isEditFloorOpen, setIsEditFloorOpen] = useState(false);
  const [activeFloorToEdit, setActiveFloorToEdit] = useState<Floor | null>(null);

  // 1. Fetch properties
  const loadProperties = useCallback(async () => {
    setIsLoadingProperties(true);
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
    } finally {
      setIsLoadingProperties(false);
    }
  }, [selectedPropertyId]);

  // 2. Fetch buildings
  const loadBuildings = useCallback(async (propertyId?: string) => {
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
      const msg = extractApiErrorMessage(err, "Failed to load buildings");
      setErrorMessage(msg);
    } finally {
      setIsLoadingBuildings(false);
    }
  }, [statusFilter]);

  // 3. Fetch floors
  const loadFloors = useCallback(async (propertyId?: string, buildingId?: string) => {
    setIsLoadingFloors(true);
    try {
      const res = await getFloorsAPI({
        propertyId: propertyId || undefined,
        buildingId: buildingId || undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
      });
      if (res.success && Array.isArray(res.data)) {
        setFloors(res.data);
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to load floors");
      setErrorMessage(msg);
    } finally {
      setIsFloorsLoadingSafe(false);
    }
  }, [statusFilter]);

  // Helper safe setter
  const setIsFloorsLoadingSafe = (val: boolean) => setIsLoadingFloors(val);

  // Initial load
  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  // Reload buildings & floors when property or status changes
  useEffect(() => {
    loadBuildings(selectedPropertyId || undefined);
    loadFloors(selectedPropertyId || undefined, selectedBuildingId || undefined);
  }, [selectedPropertyId, selectedBuildingId, statusFilter, loadBuildings, loadFloors]);

  // Sync selectedPropertyId to URL
  const handlePropertyFilterChange = (propId: string) => {
    setSelectedPropertyId(propId);
    setSelectedBuildingId(""); // reset selected building
    const params = new URLSearchParams(searchParams);
    if (propId) params.set("propertyId", propId);
    else params.delete("propertyId");
    params.delete("buildingId");
    setSearchParams(params);
  };

  const handleBuildingFilterChange = (bldgId: string) => {
    setSelectedBuildingId(bldgId);
    const params = new URLSearchParams(searchParams);
    if (bldgId) params.set("buildingId", bldgId);
    else params.delete("buildingId");
    setSearchParams(params);
  };

  const handleRefreshAll = async () => {
    showToastInfo("Refreshing buildings & floors...");
    await Promise.all([
      loadProperties(),
      loadBuildings(selectedPropertyId || undefined),
      loadFloors(selectedPropertyId || undefined, selectedBuildingId || undefined),
    ]);
    showToastSuccess("Refreshed successfully");
  };

  // Filtered client lists
  const filteredBuildings = useMemo(() => {
    return buildings.filter((b) => {
      const matchProperty =
        !selectedPropertyId ||
        (typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId) ===
          selectedPropertyId;
      const matchStatus = statusFilter === "ALL" || b.status === statusFilter;
      const matchQuery =
        !searchQuery.trim() ||
        b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (b.description && b.description.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchProperty && matchStatus && matchQuery;
    });
  }, [buildings, selectedPropertyId, statusFilter, searchQuery]);

  const filteredFloors = useMemo(() => {
    return floors.filter((f) => {
      const matchProperty =
        !selectedPropertyId ||
        (typeof f.propertyId === "object" ? f.propertyId._id : f.propertyId) ===
          selectedPropertyId;
      const matchBuilding =
        !selectedBuildingId ||
        (typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId) ===
          selectedBuildingId;
      const matchStatus = statusFilter === "ALL" || f.status === statusFilter;
      const matchQuery =
        !searchQuery.trim() ||
        f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        `floor ${f.floorNumber}`.toLowerCase().includes(searchQuery.toLowerCase());
      return matchProperty && matchBuilding && matchStatus && matchQuery;
    });
  }, [floors, selectedPropertyId, selectedBuildingId, statusFilter, searchQuery]);

  // Action: Toggle Building Status
  const handleToggleBuildingStatus = async (building: Building) => {
    const nextStatus: EntityStatus = building.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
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
      }
    } catch (err: unknown) {
      showErrorAlert("Delete Failed", extractApiErrorMessage(err));
    }
  };

  // Action: Toggle Floor Status
  const handleToggleFloorStatus = async (floor: Floor) => {
    const nextStatus: EntityStatus = floor.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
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
        loadFloors(selectedPropertyId || undefined, selectedBuildingId || undefined);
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
        loadFloors(selectedPropertyId || undefined, selectedBuildingId || undefined);
      }
    } catch (err: unknown) {
      showErrorAlert("Delete Failed", extractApiErrorMessage(err));
    }
  };

  // Compute existing floor numbers in currently selected building for uniqueness
  const existingFloorNumbers = useMemo(() => {
    const bldgId = selectedBuildingId;
    if (!bldgId) return [];
    return floors
      .filter((f) => {
        const id = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
        return id === bldgId;
      })
      .map((f) => f.floorNumber);
  }, [floors, selectedBuildingId]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* 1. Header Banner */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/25 shrink-0">
            <Building2 size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none">
                Buildings & Floor Hierarchy
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-orange-50 text-orange-700 border border-orange-200">
                PG_ADMIN
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                Tenant Isolated
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Structure property towers, wings, and floor levels. Organize room allocations hierarchically.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleRefreshAll}
            disabled={isLoadingBuildings || isLoadingFloors}
            className="h-10 px-3.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            title="Refresh Catalog"
          >
            <RefreshCw
              size={14}
              className={isLoadingBuildings || isLoadingFloors ? "animate-spin" : ""}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={() => setIsCreateBuildingOpen(true)}
            className="h-10 px-4 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-orange-500/20 transition cursor-pointer"
          >
            <Plus size={16} />
            <span>Add Building</span>
          </button>

          <button
            onClick={() => setIsCreateFloorOpen(true)}
            className="h-10 px-4 rounded-xl border border-orange-300 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Layers size={16} />
            <span>Add Floor</span>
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

      {/* 3. Filters & Search Bar */}
      <div className="p-4 sm:p-5 bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Tabs */}
          <div className="flex items-center p-1 bg-slate-100 rounded-2xl w-fit">
            <button
              onClick={() => setActiveTab("buildings")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "buildings"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Building2 size={15} />
              <span>Buildings ({filteredBuildings.length})</span>
            </button>
            <button
              onClick={() => setActiveTab("floors")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "floors"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Layers size={15} />
              <span>Floors ({filteredFloors.length})</span>
            </button>
          </div>

          {/* Quick Search */}
          <div className="relative flex-1 max-w-md">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder={`Search ${activeTab === "buildings" ? "buildings" : "floors"}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            />
          </div>
        </div>

        {/* Dropdown Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          {/* Property Selector */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Filter By Property
            </label>
            <select
              value={selectedPropertyId}
              onChange={(e) => handlePropertyFilterChange(e.target.value)}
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

          {/* Building Selector (for floors tab) */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Building Filter
            </label>
            <select
              value={selectedBuildingId}
              onChange={(e) => handleBuildingFilterChange(e.target.value)}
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

          {/* Status Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Status Filter
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as EntityStatus | "ALL")}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4. Active Tab Content */}
      {activeTab === "buildings" ? (
        /* Buildings List */
        <div className="space-y-4">
          {isLoadingBuildings ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-2xs">
              <RefreshCw size={24} className="animate-spin text-orange-500 mx-auto mb-3" />
              <p className="text-xs font-semibold text-slate-600">Loading buildings catalog...</p>
            </div>
          ) : filteredBuildings.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto border border-orange-100">
                <Building2 size={24} />
              </div>
              <h3 className="text-sm font-bold text-slate-800">No Buildings Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No buildings match your current filters. Add your first building or change the selected property.
              </p>
              <button
                onClick={() => setIsCreateBuildingOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition shadow-md shadow-orange-600/20 cursor-pointer"
              >
                <Plus size={14} />
                <span>Add Building</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBuildings.map((building) => {
                const propName =
                  typeof building.propertyId === "object"
                    ? building.propertyId.name
                    : properties.find((p) => p._id === building.propertyId)?.name || "Property";

                const buildingFloorsCount = floors.filter((f) => {
                  const bId = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
                  return bId === building._id;
                }).length;

                return (
                  <div
                    key={building._id}
                    className="p-5 bg-white rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100 shrink-0">
                            <Building2 size={20} />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-slate-900 leading-tight">
                              {building.name}
                            </h3>
                            <span className="text-[11px] text-slate-500 font-medium">{propName}</span>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            building.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {building.status}
                        </span>
                      </div>

                      {building.description && (
                        <p className="text-xs text-slate-600 line-clamp-2">{building.description}</p>
                      )}

                      <div className="flex items-center gap-3 text-xs text-slate-500 pt-2 border-t border-slate-100">
                        <span className="flex items-center gap-1 font-semibold text-slate-700">
                          <Layers size={13} className="text-orange-500" />
                          {buildingFloorsCount} Floors Configured
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
                      <button
                        onClick={() => {
                          setSelectedBuildingId(building._id);
                          setActiveTab("floors");
                        }}
                        className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer"
                      >
                        <span>View Floors</span>
                        <ChevronRight size={14} />
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleToggleBuildingStatus(building)}
                          title={`${building.status === "ACTIVE" ? "Deactivate" : "Activate"} building`}
                          className={`p-1.5 rounded-lg border transition cursor-pointer ${
                            building.status === "ACTIVE"
                              ? "text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                              : "text-rose-600 border-rose-200 hover:bg-rose-50"
                          }`}
                        >
                          <Power size={14} />
                        </button>

                        <button
                          onClick={() => {
                            setActiveBuildingToEdit(building);
                            setIsEditBuildingOpen(true);
                          }}
                          title="Edit Building"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition cursor-pointer"
                        >
                          <Edit size={14} />
                        </button>

                        <button
                          onClick={() => handleDeleteBuilding(building)}
                          title="Delete Building"
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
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
      ) : (
        /* Floors List */
        <div className="space-y-4">
          {isLoadingFloors ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-2xs">
              <RefreshCw size={24} className="animate-spin text-orange-500 mx-auto mb-3" />
              <p className="text-xs font-semibold text-slate-600">Loading floor levels...</p>
            </div>
          ) : filteredFloors.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto border border-orange-100">
                <Layers size={24} />
              </div>
              <h3 className="text-sm font-bold text-slate-800">No Floors Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No floors match the current filters. Add a floor to the selected building.
              </p>
              <button
                onClick={() => setIsCreateFloorOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition shadow-md shadow-orange-600/20 cursor-pointer"
              >
                <Plus size={14} />
                <span>Add Floor</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFloors.map((floor) => {
                const bldg = buildings.find((b) => {
                  const id = typeof floor.buildingId === "object" ? floor.buildingId._id : floor.buildingId;
                  return b._id === id;
                });
                const bldgName =
                  typeof floor.buildingId === "object"
                    ? floor.buildingId.name
                    : bldg?.name || "Building";

                return (
                  <div
                    key={floor._id}
                    className="p-5 bg-white rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold text-xs border border-amber-200 shrink-0">
                            FL {floor.floorNumber}
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-slate-900 leading-tight">
                              {floor.name}
                            </h3>
                            <span className="text-[11px] text-slate-500 font-medium">
                              {bldgName} (Level {floor.floorNumber})
                            </span>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            floor.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {floor.status}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
                      <button
                        onClick={() => {
                          const propId =
                            typeof floor.propertyId === "object"
                              ? floor.propertyId._id
                              : floor.propertyId;
                          const bldgId =
                            typeof floor.buildingId === "object"
                              ? floor.buildingId._id
                              : floor.buildingId;
                          navigate(
                            `/rooms-beds?propertyId=${propId}&buildingId=${bldgId}&floorId=${floor._id}`,
                          );
                        }}
                        className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer"
                      >
                        <span>View Rooms</span>
                        <ChevronRight size={14} />
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleToggleFloorStatus(floor)}
                          title={`${floor.status === "ACTIVE" ? "Deactivate" : "Activate"} floor`}
                          className={`p-1.5 rounded-lg border transition cursor-pointer ${
                            floor.status === "ACTIVE"
                              ? "text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                              : "text-rose-600 border-rose-200 hover:bg-rose-50"
                          }`}
                        >
                          <Power size={14} />
                        </button>

                        <button
                          onClick={() => {
                            setActiveFloorToEdit(floor);
                            setIsEditFloorOpen(true);
                          }}
                          title="Edit Floor"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition cursor-pointer"
                        >
                          <Edit size={14} />
                        </button>

                        <button
                          onClick={() => handleDeleteFloor(floor)}
                          title="Delete Floor"
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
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
        defaultBuildingId={selectedBuildingId}
        existingFloorNumbers={existingFloorNumbers}
        onSuccess={() =>
          loadFloors(selectedPropertyId || undefined, selectedBuildingId || undefined)
        }
      />

      <EditFloorModal
        isOpen={isEditFloorOpen}
        onClose={() => {
          setIsEditFloorOpen(false);
          setActiveFloorToEdit(null);
        }}
        floor={activeFloorToEdit}
        existingFloorNumbers={existingFloorNumbers}
        onSuccess={() =>
          loadFloors(selectedPropertyId || undefined, selectedBuildingId || undefined)
        }
      />
    </div>
  );
};

export default BuildingsFloorsPage;
