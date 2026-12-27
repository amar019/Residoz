import React, { useState, useMemo } from "react";
import { BedDouble, ArrowUpRight } from "lucide-react";

interface BedAllocationDonutChartProps {
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  reservedBeds: number;
  maintenanceBeds: number;
  occupancyRate: number;
  isLoading?: boolean;
  onNavigate?: () => void;
}

interface SegmentData {
  id: "occupied" | "available" | "reserved" | "maintenance";
  label: string;
  count: number;
  percentage: number;
  color: string;
  hoverColor: string;
}

export const BedAllocationDonutChart: React.FC<BedAllocationDonutChartProps> = ({
  totalBeds,
  occupiedBeds,
  availableBeds,
  reservedBeds,
  maintenanceBeds,
  occupancyRate,
  isLoading = false,
  onNavigate,
}) => {
  const [activeSegment, setActiveSegment] = useState<string | null>(null);

  // SVG Geometry constants
  const size = 180;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2; // 81
  const circumference = 2 * Math.PI * radius; // ~508.938

  const segments: SegmentData[] = useMemo(() => {
    if (totalBeds <= 0) return [];

    const raw = [
      {
        id: "occupied" as const,
        label: "Occupied",
        count: Math.max(0, occupiedBeds),
        color: "#28513D", // Residoz Primary Brand Green
        hoverColor: "#1B3729",
      },
      {
        id: "available" as const,
        label: "Available",
        count: Math.max(0, availableBeds),
        color: "#10B981", // Emerald
        hoverColor: "#059669",
      },
      {
        id: "reserved" as const,
        label: "Reserved",
        count: Math.max(0, reservedBeds),
        color: "#F59E0B", // Amber
        hoverColor: "#D97706",
      },
      {
        id: "maintenance" as const,
        label: "Maintenance",
        count: Math.max(0, maintenanceBeds),
        color: "#94A3B8", // Slate
        hoverColor: "#64748B",
      },
    ];

    return raw.map((item) => ({
      ...item,
      percentage: totalBeds > 0 ? (item.count / totalBeds) * 100 : 0,
    }));
  }, [totalBeds, occupiedBeds, availableBeds, reservedBeds, maintenanceBeds]);

  // Compute stroke offsets for each segment
  const renderedSegments = useMemo(() => {
    let accumulatedAngle = 0;

    return segments.map((seg) => {
      const strokeLength = (seg.count / Math.max(1, totalBeds)) * circumference;
      const strokeGap = Math.max(0, circumference - strokeLength);
      const strokeOffset = -accumulatedAngle;
      accumulatedAngle += strokeLength;

      return {
        ...seg,
        strokeLength,
        strokeGap,
        strokeOffset,
      };
    });
  }, [segments, totalBeds, circumference]);

  const activeSegmentData = useMemo(() => {
    if (!activeSegment) return null;
    return segments.find((s) => s.id === activeSegment) || null;
  }, [activeSegment, segments]);

  const formattedOccupancy = useMemo(() => {
    if (isNaN(occupancyRate)) return "0%";
    const clamped = Math.min(100, Math.max(0, occupancyRate));
    return `${clamped.toFixed(1).replace(/\.0$/, "")}%`;
  }, [occupancyRate]);

  return (
    <div className="bg-white rounded-2xl border border-[#DCE5DF] p-4 sm:p-5 shadow-[0_1px_2px_rgba(23,37,29,0.03)] flex flex-col justify-between transition-shadow">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-[#EDF1EE]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EEF5F0] text-[#164E35] border border-[#D8E7DD] flex items-center justify-center shrink-0">
              <BedDouble size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#17251D] leading-tight">Bed Allocation</h3>
              <p className="text-[11px] text-[#5C6B62] mt-0.5">Capacity distribution & occupancy health</p>
            </div>
          </div>
          {onNavigate && (
            <button
              type="button"
              onClick={onNavigate}
              className="text-xs font-bold text-[#164E35] hover:underline flex items-center gap-1 cursor-pointer select-none shrink-0"
            >
              <span>Floor Plan</span>
              <ArrowUpRight size={13} />
            </button>
          )}
        </div>

        {/* Content Area */}
        {isLoading ? (
          <div className="py-6 flex flex-col sm:flex-row items-center justify-center gap-6">
            <div className="w-32 h-32 rounded-full border-[14px] border-[#F0F2EF] bg-white animate-pulse shrink-0" />
            <div className="space-y-2.5 w-full max-w-[180px]">
              <div className="h-3.5 w-full bg-[#F0F2EF] rounded animate-pulse" />
              <div className="h-3.5 w-5/6 bg-[#F0F2EF] rounded animate-pulse" />
              <div className="h-3.5 w-4/6 bg-[#F0F2EF] rounded animate-pulse" />
            </div>
          </div>
        ) : totalBeds <= 0 ? (
          <div className="py-12 text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-[#F5F1E8] text-slate-400 mx-auto flex items-center justify-center">
              <BedDouble size={20} />
            </div>
            <p className="text-xs font-bold text-slate-700">No Beds Configured</p>
            <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
              No bed inventory found for the selected property filter.
            </p>
          </div>
        ) : (
          <div className="pt-4 pb-2 flex flex-col sm:flex-row items-center justify-center gap-5 sm:gap-6">
            {/* Donut Graphic */}
            <div className="relative shrink-0 flex items-center justify-center">
              <svg
                width={size}
                height={size}
                viewBox={`0 0 ${size} ${size}`}
                className="-rotate-90 transform"
                aria-label="Bed allocation donut chart"
              >
                {/* Background Track */}
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke="#F5F1E8"
                  strokeWidth={strokeWidth}
                />

                {/* Slices */}
                {renderedSegments.map((seg) => {
                  if (seg.count <= 0) return null;
                  const isHovered = activeSegment === seg.id;

                  return (
                    <circle
                      key={seg.id}
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="transparent"
                      stroke={isHovered ? seg.hoverColor : seg.color}
                      strokeWidth={isHovered ? strokeWidth + 2 : strokeWidth}
                      strokeDasharray={`${seg.strokeLength} ${seg.strokeGap}`}
                      strokeDashoffset={seg.strokeOffset}
                      strokeLinecap="butt"
                      className="transition-all duration-300 cursor-pointer"
                      onMouseEnter={() => setActiveSegment(seg.id)}
                      onMouseLeave={() => setActiveSegment(null)}
                    />
                  );
                })}
              </svg>

              {/* Center Readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none text-center">
                {activeSegmentData ? (
                  <>
                    <span
                      className="text-lg sm:text-xl font-black leading-none transition-colors"
                      style={{ color: activeSegmentData.color }}
                    >
                      {activeSegmentData.count}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 mt-1 uppercase tracking-wider">
                      {activeSegmentData.label}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 mt-0.5">
                      {activeSegmentData.percentage.toFixed(1)}%
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-xl sm:text-2xl font-black text-[#17251D] leading-none">
                      {formattedOccupancy}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-1">
                      Occupied
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 mt-0.5">
                      {occupiedBeds} of {totalBeds} beds
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Legend & Breakdown Strip */}
            <div className="w-full sm:w-auto grid grid-cols-2 sm:grid-cols-1 gap-2 text-xs">
              {segments.map((seg) => {
                const isHovered = activeSegment === seg.id;
                return (
                  <div
                    key={seg.id}
                    onMouseEnter={() => setActiveSegment(seg.id)}
                    onMouseLeave={() => setActiveSegment(null)}
                    className={`flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg border transition cursor-pointer select-none ${
                      isHovered
                        ? "bg-[#F5F1E8] border-[#D9DED7] shadow-2xs"
                        : "bg-white border-transparent hover:bg-[#F5F1E8]/50"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="font-semibold text-slate-700 truncate">{seg.label}</span>
                    </div>
                    <div className="flex items-baseline gap-1 shrink-0">
                      <span className="font-black text-[#17251D]">{seg.count}</span>
                      <span className="text-[10px] text-slate-400">
                        ({seg.percentage.toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Footer Capacity Strip */}
      <div className="pt-3 border-t border-[#EDE8DA] flex items-center justify-between text-[11px] text-slate-500">
        <span>
          Total Capacity: <b>{totalBeds} Beds</b>
        </span>
        <span className="font-bold text-[#28513D]">
          {availableBeds} Ready to Assign
        </span>
      </div>
    </div>
  );
};

export default BedAllocationDonutChart;

