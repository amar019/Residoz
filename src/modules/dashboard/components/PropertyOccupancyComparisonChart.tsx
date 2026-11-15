import React, { useMemo } from "react";
import { Building2, ArrowUpRight, CheckCircle2 } from "lucide-react";
import type { Property } from "../../../types/property.types";

interface PropertyOccupancyComparisonChartProps {
  properties: Property[];
  selectedPropertyId: string;
  currentPropertyOverview?: {
    totalBeds: number;
    occupiedBeds: number;
    availableBeds: number;
    reservedBeds?: number;
    maintenanceBeds?: number;
    occupancyRate?: number;
  };
  isLoading?: boolean;
  onSelectProperty?: (propertyId: string) => void;
  onNavigateProperties?: () => void;
}

export const PropertyOccupancyComparisonChart: React.FC<PropertyOccupancyComparisonChartProps> = ({
  properties,
  selectedPropertyId,
  currentPropertyOverview,
  isLoading = false,
  onSelectProperty,
  onNavigateProperties,
}) => {
  const isAllSelected = selectedPropertyId === "ALL";

  // Active single property object if one is selected
  const activeProperty = useMemo(() => {
    if (isAllSelected) return null;
    return properties.find((p) => p._id === selectedPropertyId) || null;
  }, [isAllSelected, selectedPropertyId, properties]);

  // Compute rankings for all properties
  const rankedProperties = useMemo(() => {
    if (!properties || properties.length === 0) return [];

    return properties.map((p) => {
      const totalBeds = p.totalBeds ?? p.bedsCount ?? 0;
      const occupiedBeds = p.occupiedBeds ?? 0;
      const availableBeds = p.availableBeds ?? Math.max(0, totalBeds - occupiedBeds);
      const occupancyRate = totalBeds > 0 ? (occupiedBeds / totalBeds) * 100 : 0;

      return {
        id: p._id,
        name: p.name,
        pgType: p.pgType,
        status: p.status,
        totalBeds,
        occupiedBeds,
        availableBeds,
        occupancyRate,
      };
    }).sort((a, b) => b.occupancyRate - a.occupancyRate);
  }, [properties]);

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl border border-[#EDE8DA] p-4 sm:p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col justify-between transition-shadow">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-[#EDE8DA]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] flex items-center justify-center font-bold text-xs shrink-0">
              <Building2 size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#17251D] leading-tight">
                {isAllSelected ? "Property Occupancy Ranking" : `${activeProperty?.name || "Property"} Allocation`}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {isAllSelected
                  ? `Comparing operational load across ${properties.length} propert${properties.length === 1 ? "y" : "ies"}`
                  : "Verified capacity and active bed allocation"}
              </p>
            </div>
          </div>
          {onNavigateProperties && (
            <button
              type="button"
              onClick={onNavigateProperties}
              className="text-xs font-bold text-[#28513D] hover:underline flex items-center gap-1 cursor-pointer select-none"
            >
              <span>Directory</span>
              <ArrowUpRight size={13} />
            </button>
          )}
        </div>

        {/* Content Area */}
        {isLoading ? (
          <div className="py-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-1.5 p-2 rounded-xl bg-slate-50 animate-pulse">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-2.5 bg-slate-200 rounded w-full" />
              </div>
            ))}
          </div>
        ) : isAllSelected ? (
          // View 1: ALL PROPERTIES COMPARISON BARS
          rankedProperties.length > 0 ? (
            <div className="pt-3.5 space-y-2.5 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
              {rankedProperties.map((prop, idx) => {
                const isSelected = selectedPropertyId === prop.id;
                const clamped = Math.min(100, Math.max(0, prop.occupancyRate));

                // Color tier by occupancy health
                const barColor =
                  clamped >= 80 ? "bg-[#28513D]" : clamped >= 50 ? "bg-emerald-500" : "bg-amber-500";

                return (
                  <div
                    key={prop.id}
                    onClick={() => onSelectProperty && onSelectProperty(prop.id)}
                    className={`p-2.5 rounded-xl border transition cursor-pointer select-none ${
                      isSelected
                        ? "bg-[#F5F1E8] border-[#28513D]/40 shadow-2xs"
                        : "bg-[#F5F1E8]/40 hover:bg-[#F5F1E8] border-[#EDE8DA]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10px] text-slate-400 font-mono">#{idx + 1}</span>
                        <span className="text-[#17251D] truncate max-w-[150px] sm:max-w-[200px]">
                          {prop.name}
                        </span>
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-white text-[#28513D] border border-[#C5DCCE] shrink-0">
                          {prop.pgType}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-1.5 shrink-0">
                        <span className="text-[11px] text-slate-500 font-semibold">
                          {prop.occupiedBeds}/{prop.totalBeds} beds
                        </span>
                        <span className="text-xs font-black text-[#17251D]">
                          {clamped.toFixed(0)}%
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="h-2 w-full bg-slate-200/80 rounded-full overflow-hidden flex">
                      <div
                        style={{ width: `${clamped}%` }}
                        className={`h-full ${barColor} rounded-full transition-all duration-500 ease-out`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center space-y-1.5">
              <p className="text-xs font-bold text-slate-700">No Properties Found</p>
              <p className="text-[11px] text-slate-500">Create a property to visualize occupancy ranking.</p>
            </div>
          )
        ) : (
          // View 2: SINGLE PROPERTY ALLOCATION BREAKDOWN (supported by real API only)
          <div className="pt-3.5 space-y-3.5">
            {activeProperty && (
              <div className="p-3 rounded-xl bg-[#F5F1E8]/70 border border-[#EDE8DA] flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#17251D]">{activeProperty.name}</span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-[#EAF4EF] text-[#28513D] border border-[#C5DCCE]">
                      {activeProperty.pgType}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {[activeProperty.address?.city, activeProperty.address?.state].filter(Boolean).join(", ") || "Active branch"}
                  </p>
                </div>
                {onSelectProperty && (
                  <button
                    type="button"
                    onClick={() => onSelectProperty("ALL")}
                    className="text-[10.5px] font-bold text-[#28513D] hover:underline cursor-pointer"
                  >
                    View All Properties
                  </button>
                )}
              </div>
            )}

            {/* Allocation Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA] text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Total Beds
                </span>
                <span className="text-base font-black text-[#17251D] mt-0.5 block">
                  {currentPropertyOverview?.totalBeds ?? 0}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#EAF4EF] border border-[#C5DCCE] text-center">
                <span className="text-[10px] font-bold text-[#28513D] uppercase tracking-wider block">
                  Occupied
                </span>
                <span className="text-base font-black text-[#28513D] mt-0.5 block">
                  {currentPropertyOverview?.occupiedBeds ?? 0}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center col-span-2 sm:col-span-1">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
                  Available
                </span>
                <span className="text-base font-black text-emerald-800 mt-0.5 block">
                  {currentPropertyOverview?.availableBeds ?? 0}
                </span>
              </div>
            </div>

            {/* Occupancy Meter */}
            <div className="space-y-1.5 p-3 rounded-xl bg-[#F5F1E8]/70 border border-[#EDE8DA]">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-600">Branch Occupancy</span>
                <span className="text-[#28513D] font-black">
                  {(currentPropertyOverview?.occupancyRate ?? 0).toFixed(1)}%
                </span>
              </div>
              <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden flex shadow-2xs">
                <div
                  style={{ width: `${Math.min(100, Math.max(0, currentPropertyOverview?.occupancyRate ?? 0))}%` }}
                  className="h-full bg-[#28513D] rounded-full transition-all duration-500 ease-out"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="pt-3 border-t border-[#EDE8DA] flex items-center justify-between text-[11px] text-slate-500 mt-2">
        <span>
          {isAllSelected
            ? `Portfolio Total: ${rankedProperties.reduce((acc, p) => acc + p.totalBeds, 0)} Beds`
            : `Status: ${activeProperty?.status || "Active"}`}
        </span>
        <span className="flex items-center gap-1 font-semibold text-[#28513D]">
          <CheckCircle2 size={12} />
          <span>Real-time sync</span>
        </span>
      </div>
    </div>
  );
};

export default PropertyOccupancyComparisonChart;

