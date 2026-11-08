import React, { useState, useRef, useEffect } from "react";
import {
  Building2,
  Layers,
  DoorOpen,
  BedDouble,
  ChevronRight,
  ChevronDown,
  Check,
  Building as PropertyIcon,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { Building, Floor, Room } from "../../../types/roomBed.types";
import { getPropertyCode } from "../../properties/propertyUtils";

interface LocationBreadcrumbProps {
  properties: Property[];
  buildings: Building[];
  floors: Floor[];
  rooms: Room[];
  selectedPropertyId: string;
  selectedBuildingId: string;
  selectedFloorId: string;
  selectedRoomId: string;
  onSelectProperty: (propertyId: string) => void;
  onSelectBuilding: (buildingId: string) => void;
  onSelectFloor: (floorId: string) => void;
  onSelectRoom: (roomId: string) => void;
  availableBedsCount: number;
  totalBedsCount?: number;
}

export const LocationBreadcrumb: React.FC<LocationBreadcrumbProps> = ({
  properties,
  buildings,
  floors,
  rooms,
  selectedPropertyId,
  selectedBuildingId,
  selectedFloorId,
  selectedRoomId,
  onSelectProperty,
  onSelectBuilding,
  onSelectFloor,
  onSelectRoom,
  availableBedsCount,
}) => {
  const [openDropdown, setOpenDropdown] = useState<
    "property" | "building" | "floor" | "room" | null
  >(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedProperty = properties.find((p) => String(p._id) === String(selectedPropertyId));
  const selectedBuilding = buildings.find((b) => String(b._id) === String(selectedBuildingId));
  const selectedFloor = floors.find((f) => String(f._id) === String(selectedFloorId));
  const selectedRoom = rooms.find((r) => String(r._id) === String(selectedRoomId));

  // Filtered lists for dropdowns
  const currentBuildings = buildings.filter((b) => {
    if (!selectedPropertyId) return true;
    const pId = typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId;
    return String(pId) === String(selectedPropertyId);
  });

  const currentFloors = floors.filter((f) => {
    if (selectedBuildingId) {
      const bId = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
      if (bId && String(bId) !== String(selectedBuildingId)) return false;
    }
    if (selectedPropertyId) {
      const pId = typeof f.propertyId === "object" ? f.propertyId._id : f.propertyId;
      if (pId && String(pId) !== String(selectedPropertyId)) return false;
    }
    return true;
  });

  const currentRooms = rooms.filter((r) => {
    if (selectedFloorId) {
      const fId = typeof r.floorId === "object" ? r.floorId._id : r.floorId;
      if (fId && String(fId) !== String(selectedFloorId)) return false;
    }
    if (selectedBuildingId) {
      const bId = typeof r.buildingId === "object" ? r.buildingId._id : r.buildingId;
      if (bId && String(bId) !== String(selectedBuildingId)) return false;
    }
    if (selectedPropertyId) {
      const pId = typeof r.propertyId === "object" ? r.propertyId._id : r.propertyId;
      if (pId && String(pId) !== String(selectedPropertyId)) return false;
    }
    return true;
  });

  return (
    <div
      ref={containerRef}
      className="bg-[#F5F1E8] border border-[#D9DED7] rounded-2xl px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs"
    >
      {/* Breadcrumb path items */}
      <div className="flex items-center flex-wrap gap-1.5 text-xs">
        {/* 1. Property */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenDropdown(openDropdown === "property" ? null : "property")
            }
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-bold transition cursor-pointer select-none ${
              openDropdown === "property"
                ? "bg-[#28513D] text-white shadow-xs"
                : "text-slate-800 hover:bg-[#F5F1E8] hover:text-[#28513D]"
            }`}
            title="Switch Property"
          >
            <PropertyIcon size={14} className={openDropdown === "property" ? "text-white" : "text-[#28513D]"} />
            <span className="truncate max-w-[140px]">
              {selectedProperty ? selectedProperty.name : "Select Property"}
            </span>
            <ChevronDown size={12} className="opacity-70" />
          </button>

          {openDropdown === "property" && (
            <div className="absolute left-0 top-full mt-1.5 w-60 max-h-60 overflow-y-auto bg-white border border-[#D9DED7] rounded-2xl shadow-lg z-50 py-1.5 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Switch Property
              </div>
              {properties.length === 0 ? (
                <div className="px-3 py-2 text-xs text-slate-400 italic">No properties available</div>
              ) : (
                properties.map((p) => {
                  const isSelected = String(p._id) === String(selectedPropertyId);
                  const code = getPropertyCode(p);
                  return (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => {
                        onSelectProperty(p._id);
                        setOpenDropdown(null);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition cursor-pointer ${
                        isSelected
                          ? "bg-[#F5F1E8] text-[#28513D] font-bold"
                          : "text-slate-700 hover:bg-[#F5F1E8]"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 truncate min-w-0">
                        <span className="truncate">{p.name}</span>
                        {code && (
                          <span className="font-mono text-[9px] px-1 py-0.2 rounded bg-white text-[#28513D] border border-[#D9DED7] shrink-0 font-bold">
                            {code}
                          </span>
                        )}
                      </div>
                      {isSelected && <Check size={13} className="text-[#28513D] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        <ChevronRight size={13} className="text-slate-400 shrink-0" />

        {/* 2. Building */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenDropdown(openDropdown === "building" ? null : "building")
            }
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-bold transition cursor-pointer select-none ${
              openDropdown === "building"
                ? "bg-[#28513D] text-white shadow-xs"
                : "text-slate-800 hover:bg-[#F5F1E8] hover:text-[#28513D]"
            }`}
            title="Switch Building"
          >
            <Building2 size={14} className={openDropdown === "building" ? "text-white" : "text-[#28513D]"} />
            <span className="truncate max-w-[130px]">
              {selectedBuilding ? selectedBuilding.name : "Select Building"}
            </span>
            <ChevronDown size={12} className="opacity-70" />
          </button>

          {openDropdown === "building" && (
            <div className="absolute left-0 top-full mt-1.5 w-52 max-h-60 overflow-y-auto bg-white border border-[#D9DED7] rounded-2xl shadow-lg z-50 py-1.5 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Switch Building
              </div>
              {currentBuildings.length === 0 ? (
                <div className="px-3 py-2 text-xs text-slate-400 italic">No buildings in property</div>
              ) : (
                currentBuildings.map((b) => {
                  const isSelected = b._id === selectedBuildingId;
                  return (
                    <button
                      key={b._id}
                      type="button"
                      onClick={() => {
                        onSelectBuilding(b._id);
                        setOpenDropdown(null);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition cursor-pointer ${
                        isSelected
                          ? "bg-[#F5F1E8] text-[#28513D] font-bold"
                          : "text-slate-700 hover:bg-[#F5F1E8]"
                      }`}
                    >
                      <span className="truncate">{b.name}</span>
                      {isSelected && <Check size={13} className="text-[#28513D] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        <ChevronRight size={13} className="text-slate-400 shrink-0" />

        {/* 3. Floor */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenDropdown(openDropdown === "floor" ? null : "floor")
            }
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-bold transition cursor-pointer select-none ${
              openDropdown === "floor"
                ? "bg-[#28513D] text-white shadow-xs"
                : "text-slate-800 hover:bg-[#F5F1E8] hover:text-[#28513D]"
            }`}
            title="Switch Floor"
          >
            <Layers size={14} className={openDropdown === "floor" ? "text-white" : "text-[#28513D]"} />
            <span className="truncate max-w-[120px]">
              {selectedFloor
                ? selectedFloor.name || `Floor ${selectedFloor.floorNumber}`
                : "Select Floor"}
            </span>
            <ChevronDown size={12} className="opacity-70" />
          </button>

          {openDropdown === "floor" && (
            <div className="absolute left-0 top-full mt-1.5 w-52 max-h-60 overflow-y-auto bg-white border border-[#D9DED7] rounded-2xl shadow-lg z-50 py-1.5 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Switch Floor
              </div>
              {currentFloors.length === 0 ? (
                <div className="px-3 py-2 text-xs text-slate-400 italic">No floors in building</div>
              ) : (
                currentFloors.map((f) => {
                  const isSelected = f._id === selectedFloorId;
                  const label = f.name || `Floor ${f.floorNumber}`;
                  return (
                    <button
                      key={f._id}
                      type="button"
                      onClick={() => {
                        onSelectFloor(f._id);
                        setOpenDropdown(null);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition cursor-pointer ${
                        isSelected
                          ? "bg-[#F5F1E8] text-[#28513D] font-bold"
                          : "text-slate-700 hover:bg-[#F5F1E8]"
                      }`}
                    >
                      <span className="truncate">{label}</span>
                      {isSelected && <Check size={13} className="text-[#28513D] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        <ChevronRight size={13} className="text-slate-400 shrink-0" />

        {/* 4. Room */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenDropdown(openDropdown === "room" ? null : "room")
            }
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-bold transition cursor-pointer select-none ${
              openDropdown === "room"
                ? "bg-[#28513D] text-white shadow-xs"
                : "text-slate-800 hover:bg-[#F5F1E8] hover:text-[#28513D]"
            }`}
            title="Switch Room"
          >
            <DoorOpen size={14} className={openDropdown === "room" ? "text-white" : "text-[#28513D]"} />
            <span className="truncate max-w-[120px]">
              {selectedRoom ? `Room ${selectedRoom.roomNumber}` : "Select Room"}
            </span>
            <ChevronDown size={12} className="opacity-70" />
          </button>

          {openDropdown === "room" && (
            <div className="absolute left-0 top-full mt-1.5 w-56 max-h-60 overflow-y-auto bg-white border border-[#D9DED7] rounded-2xl shadow-lg z-50 py-1.5 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Switch Room
              </div>
              {currentRooms.length === 0 ? (
                <div className="px-3 py-2 text-xs text-slate-400 italic">No rooms on floor</div>
              ) : (
                currentRooms.map((r) => {
                  const isSelected = r._id === selectedRoomId;
                  return (
                    <button
                      key={r._id}
                      type="button"
                      onClick={() => {
                        onSelectRoom(r._id);
                        setOpenDropdown(null);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition cursor-pointer ${
                        isSelected
                          ? "bg-[#F5F1E8] text-[#28513D] font-bold"
                          : "text-slate-700 hover:bg-[#F5F1E8]"
                      }`}
                    >
                      <span className="truncate">
                        Room {r.roomNumber} ({r.roomType || "Standard"})
                      </span>
                      {isSelected && <Check size={13} className="text-[#28513D] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right side: Available Beds Badge */}
      <div className="flex items-center shrink-0">
        {selectedRoom ? (
          availableBedsCount > 0 ? (
            <div className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/90 flex items-center gap-2 font-bold text-xs shadow-2xs">
              <BedDouble size={14} className="text-emerald-600 shrink-0" />
              <span>
                {availableBedsCount} {availableBedsCount === 1 ? "bed" : "beds"} available
              </span>
            </div>
          ) : (
            <div className="px-3 py-1.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-2 font-bold text-xs shadow-2xs">
              <BedDouble size={14} className="text-rose-500 shrink-0" />
              <span>Fully occupied</span>
            </div>
          )
        ) : (
          <div className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 flex items-center gap-2 font-semibold text-xs">
            <BedDouble size={14} className="text-slate-500 shrink-0" />
            <span>Select a room</span>
          </div>
        )}
      </div>
    </div>
  );
};

