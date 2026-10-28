import React from "react";
import {
  BedDouble,
  Building as PropertyIcon,
  Building2,
  Layers,
  DoorOpen,
  ArrowRight,
  CheckCircle2,
  MousePointerClick,
} from "lucide-react";
import type { Bed } from "../../../types/roomBed.types";

interface BedLocationDetails {
  propertyName: string;
  buildingName: string;
  floorName: string;
  roomNumber: string;
  roomType: string;
}

interface SelectedBedSummaryPanelProps {
  selectedBed: Bed | null;
  bedDetails: BedLocationDetails | null;
  onProceedToResident: () => void;
}

export const SelectedBedSummaryPanel: React.FC<SelectedBedSummaryPanelProps> = ({
  selectedBed,
  bedDetails,
  onProceedToResident,
}) => {
  return (
    <div className="bg-[#FAF7F2] rounded-3xl border border-[#E8E0D8] p-5 shadow-xs flex flex-col justify-between space-y-5 h-full">
      {/* Top Header */}
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-[#E8E0D8]">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm shadow-2xs transition-colors shrink-0 ${
              selectedBed
                ? "bg-[#285F49] text-white"
                : "bg-white text-slate-400 border border-[#E8E0D8]"
            }`}
          >
            <BedDouble size={22} />
          </div>
          <div>
            <h3 className="text-base font-black text-[#111827] tracking-tight leading-none">
              Selected Bed
            </h3>
            {selectedBed && bedDetails ? (
              <p className="text-xs text-[#285F49] font-bold mt-1 truncate">
                {selectedBed.bedNumber} • Room {bedDetails.roomNumber}
                {bedDetails.roomType ? ` • ${bedDetails.roomType}` : ""}
              </p>
            ) : (
              <p className="text-xs text-slate-500 mt-1">No bed chosen yet</p>
            )}
          </div>
        </div>

        {/* Selected Bed Details or Empty State */}
        {selectedBed && bedDetails ? (
          <div className="space-y-3 animate-in fade-in duration-200">
            {/* Hierarchy Location List */}
            <div className="space-y-2.5 bg-white p-4 rounded-2xl border border-[#E8E0D8]">
              {/* Property */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                  <PropertyIcon size={14} className="text-[#285F49]" />
                  <span>Property</span>
                </span>
                <span className="font-bold text-[#111827] truncate max-w-[150px]">
                  {bedDetails.propertyName}
                </span>
              </div>

              {/* Building */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                  <Building2 size={14} className="text-[#285F49]" />
                  <span>Building</span>
                </span>
                <span className="font-bold text-[#111827] truncate max-w-[150px]">
                  {bedDetails.buildingName || "Main Building"}
                </span>
              </div>

              {/* Floor */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                  <Layers size={14} className="text-[#285F49]" />
                  <span>Floor</span>
                </span>
                <span className="font-bold text-[#111827] truncate max-w-[150px]">
                  {bedDetails.floorName || "Floor 1"}
                </span>
              </div>

              {/* Room */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                  <DoorOpen size={14} className="text-[#285F49]" />
                  <span>Room</span>
                </span>
                <span className="font-bold text-[#111827] truncate max-w-[150px]">
                  Room {bedDetails.roomNumber}
                </span>
              </div>

              {/* Bed */}
              <div className="flex items-center justify-between text-xs pt-1 border-t border-[#FAF7F2]">
                <span className="text-[#285F49] flex items-center gap-1.5 font-bold">
                  <BedDouble size={14} className="text-[#285F49]" />
                  <span>Bed</span>
                </span>
                <span className="font-black text-[#285F49] text-sm truncate max-w-[150px]">
                  {selectedBed.bedNumber}
                </span>
              </div>
            </div>

            {/* Financial hints if bed has configured baseline amounts */}
            {selectedBed.rentAmount && selectedBed.rentAmount > 0 ? (
              <div className="p-3 bg-white rounded-2xl border border-[#E8E0D8] text-[11px] flex items-center justify-between">
                <span className="text-slate-500 font-medium">Baseline Rent:</span>
                <span className="font-bold text-emerald-800">
                  ₹{selectedBed.rentAmount.toLocaleString()} / mo
                </span>
              </div>
            ) : null}

            {/* Next Step Callout Box */}
            <div className="p-4 bg-emerald-50/80 rounded-2xl border border-emerald-200/90 text-emerald-950 space-y-1 shadow-2xs">
              <div className="flex items-center gap-2 font-bold text-xs text-emerald-900">
                <CheckCircle2 size={16} className="text-emerald-700 shrink-0" />
                <span>Next step</span>
              </div>
              <p className="text-[11px] text-emerald-800/90 leading-relaxed pl-6">
                Choose an eligible resident for this bed and configure lease rent terms.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-8 bg-white rounded-2xl border border-dashed border-[#D6CEBF] text-center space-y-3 my-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF7F2] text-slate-400 flex items-center justify-center mx-auto border border-[#E8E0D8]">
              <MousePointerClick size={22} className="text-[#285F49]" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">Select an available bed to continue</p>
              <p className="text-[11px] text-slate-400 mt-1 max-w-[220px] mx-auto">
                Click any available green bed tile on the visual floor plan or list to proceed.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Primary Action Button */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onProceedToResident}
          disabled={!selectedBed}
          className={`w-full py-3.5 px-4 rounded-2xl text-xs font-black shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer ${
            selectedBed
              ? "bg-[#285F49] hover:bg-[#1e4837] text-white shadow-[#285F49]/25 hover:scale-[1.01] active:scale-[0.99]"
              : "bg-slate-200 text-slate-400 shadow-none cursor-not-allowed opacity-70"
          }`}
        >
          <span>Next: Select Resident</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
};
