import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Building2, ArrowUpRight, CheckCircle2 } from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { Bed, Room } from "../../../types/roomBed.types";
import { useAppSelector } from "../../../Redux/store";
import { getBedsAPI } from "../../beds/bedsAPI";
import { getRoomsAPI } from "../../rooms/roomsAPI";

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

interface RankedPropertyPoint {
  id: string;
  name: string;
  pgType: string;
  status: string;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  occupancyRate: number;
}

const Y_AXIS_TICKS = [100, 75, 50, 25, 0];

/**
 * Generates smooth, bounded cubic Bezier paths (horizontal-tangent S-curves)
 * so the curve never overshoots above 100% or below 0%.
 */
const buildSmoothPaths = (
  points: { x: number; y: number }[],
  height: number,
): { linePath: string; areaPath: string } => {
  if (points.length === 0) {
    return { linePath: "", areaPath: "" };
  }

  if (points.length === 1) {
    const p = points[0];
    const xStart = Math.max(0, p.x - 90);
    const xEnd = Math.min(1000, p.x + 90);
    return {
      linePath: `M ${xStart} ${p.y} L ${xEnd} ${p.y}`,
      areaPath: `M ${xStart} ${height} L ${xStart} ${p.y} L ${xEnd} ${p.y} L ${xEnd} ${height} Z`,
    };
  }

  let linePath = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const curr = points[i];
    const next = points[i + 1];
    const midX = (curr.x + next.x) / 2;
    linePath += ` C ${midX} ${curr.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
  }

  const first = points[0];
  const last = points[points.length - 1];
  const areaPath = `${linePath} L ${last.x} ${height} L ${first.x} ${height} Z`;

  return { linePath, areaPath };
};

export const PropertyOccupancyComparisonChart: React.FC<
  PropertyOccupancyComparisonChartProps
> = ({
  properties,
  selectedPropertyId,
  currentPropertyOverview,
  isLoading = false,
  onSelectProperty,
  onNavigateProperties,
}) => {
  const isAllSelected = selectedPropertyId === "ALL";
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Reuse enriched properties from Redux property slice if already loaded
  const enrichedReduxProperties = useAppSelector((state) => state.property.properties);

  // Fallback bed/room enrichment if /api/pg/properties omitted bed counts
  const [bedCountsByProperty, setBedCountsByProperty] = useState<
    Record<string, { totalBeds: number; occupiedBeds: number }>
  >({});

  const needsBedFallback = useMemo(() => {
    if (!properties || properties.length === 0) return false;
    return properties.some((p) => {
      const reduxMatch = enrichedReduxProperties.find((ep) => ep._id === p._id);
      const total = p.totalBeds ?? p.bedsCount ?? reduxMatch?.totalBeds ?? reduxMatch?.bedsCount;
      const occupied = p.occupiedBeds ?? reduxMatch?.occupiedBeds;
      return total === undefined || occupied === undefined;
    });
  }, [properties, enrichedReduxProperties]);

  useEffect(() => {
    if (!needsBedFallback) return;
    if (properties.length === 1 && currentPropertyOverview && currentPropertyOverview.totalBeds > 0) {
      return;
    }

    let isMounted = true;
    const loadBedCounts = async () => {
      try {
        const [bedsRes, roomsRes] = await Promise.allSettled([
          getBedsAPI(),
          getRoomsAPI(),
        ]);

        const beds: Bed[] =
          bedsRes.status === "fulfilled" && Array.isArray(bedsRes.value.data)
            ? bedsRes.value.data
            : [];
        const rooms: Room[] =
          roomsRes.status === "fulfilled" && Array.isArray(roomsRes.value.data)
            ? roomsRes.value.data
            : [];

        const roomPropertyMap = new Map<string, string>();
        for (const r of rooms) {
          const pId = typeof r.propertyId === "string" ? r.propertyId : r.propertyId?._id;
          if (r._id && pId) roomPropertyMap.set(r._id, pId);
        }

        const counts: Record<string, { totalBeds: number; occupiedBeds: number }> = {};
        for (const bed of beds) {
          let pId = typeof bed.propertyId === "string" ? bed.propertyId : bed.propertyId?._id;
          if (!pId) {
            const rId = typeof bed.roomId === "string" ? bed.roomId : bed.roomId?._id;
            if (rId) pId = roomPropertyMap.get(rId);
          }
          if (!pId) continue;
          if (!counts[pId]) counts[pId] = { totalBeds: 0, occupiedBeds: 0 };
          counts[pId].totalBeds += 1;
          if (bed.status === "OCCUPIED") counts[pId].occupiedBeds += 1;
        }

        if (isMounted) {
          setBedCountsByProperty(counts);
        }
      } catch {
        // Keep graceful 0 fallback if bed enrichment request fails
      }
    };

    loadBedCounts();
    return () => {
      isMounted = false;
    };
  }, [needsBedFallback, properties.length, currentPropertyOverview]);

  // Active single property object if one is selected
  const activeProperty = useMemo(() => {
    if (isAllSelected) return null;
    return properties.find((p) => p._id === selectedPropertyId) || null;
  }, [isAllSelected, selectedPropertyId, properties]);

  // Compute occupancy percentage and sort descending (highest occupancy first)
  const rankedProperties: RankedPropertyPoint[] = useMemo(() => {
    if (!properties || properties.length === 0) return [];

    return properties
      .map((p) => {
        const reduxMatch = enrichedReduxProperties.find((ep) => ep._id === p._id);
        const fallbackCounts = bedCountsByProperty[p._id];
        const singlePropOverview =
          properties.length === 1 && currentPropertyOverview ? currentPropertyOverview : undefined;

        const totalBeds =
          p.totalBeds ??
          p.bedsCount ??
          reduxMatch?.totalBeds ??
          reduxMatch?.bedsCount ??
          fallbackCounts?.totalBeds ??
          singlePropOverview?.totalBeds ??
          0;

        const occupiedBeds =
          p.occupiedBeds ??
          reduxMatch?.occupiedBeds ??
          fallbackCounts?.occupiedBeds ??
          singlePropOverview?.occupiedBeds ??
          0;

        const availableBeds =
          p.availableBeds ??
          reduxMatch?.availableBeds ??
          Math.max(0, totalBeds - occupiedBeds);

        const occupancyRate =
          totalBeds > 0
            ? Math.min(100, Math.max(0, (occupiedBeds / totalBeds) * 100))
            : 0;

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
      })
      .sort((a, b) => b.occupancyRate - a.occupancyRate);
  }, [properties, enrichedReduxProperties, bedCountsByProperty, currentPropertyOverview]);

  // Compute plot coordinates inside 1000 x 200 SVG space and matching % positions
  const chartData = useMemo(() => {
    const count = rankedProperties.length;
    if (count === 0) return { points: [], linePath: "", areaPath: "" };

    const svgWidth = 1000;
    const svgHeight = 200;
    const padPct = count <= 2 ? 18 : count === 3 ? 13 : 9;

    const points = rankedProperties.map((prop, index) => {
      const xPct =
        count === 1
          ? 50
          : padPct + (index / (count - 1)) * (100 - padPct * 2);
      const yPct = Math.min(100, Math.max(0, prop.occupancyRate));
      const svgX = (xPct / 100) * svgWidth;
      const svgY = ((100 - yPct) / 100) * svgHeight;

      return {
        ...prop,
        index,
        xPct,
        yPct,
        svgX,
        svgY,
      };
    });

    const { linePath, areaPath } = buildSmoothPaths(
      points.map((pt) => ({ x: pt.svgX, y: pt.svgY })),
      svgHeight,
    );

    return { points, linePath, areaPath };
  }, [rankedProperties]);

  const portfolioTotalBeds = useMemo(
    () => rankedProperties.reduce((acc, p) => acc + p.totalBeds, 0),
    [rankedProperties],
  );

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
                {isAllSelected
                  ? "Property Occupancy Ranking"
                  : `${activeProperty?.name || "Property"} Allocation`}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {isAllSelected
                  ? `Occupancy rate across ${properties.length} propert${properties.length === 1 ? "y" : "ies"}`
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
          <div className="py-5">
            <div className="h-[225px] bg-slate-100/80 rounded-xl animate-pulse" />
          </div>
        ) : isAllSelected ? (
          rankedProperties.length > 0 ? (
            <div className="pt-3.5">
              {/* Minimal Smooth Line Chart Card (220-260px height) */}
              <div className="p-3 sm:p-3.5 rounded-xl bg-[#FBF9F3]/90 border border-[#EDE8DA] h-[232px] sm:h-[244px] flex flex-col">
                <div className="flex flex-1 min-h-0 gap-2 sm:gap-2.5">
                  {/* Y-Axis Percentage Ticks (0% - 100%) */}
                  <div className="flex flex-col justify-between h-[168px] sm:h-[176px] pr-1 text-right select-none shrink-0">
                    {Y_AXIS_TICKS.map((tick) => (
                      <span
                        key={tick}
                        className="text-[10px] leading-none font-semibold text-slate-400 tabular-nums"
                      >
                        {tick}%
                      </span>
                    ))}
                  </div>

                  {/* Scrollable Plot Area for many properties */}
                  <div className="flex-1 min-w-0 overflow-x-auto overflow-y-visible custom-scrollbar">
                    <div
                      className="relative h-full flex flex-col"
                      style={{
                        minWidth:
                          rankedProperties.length > 4
                            ? `${rankedProperties.length * 88}px`
                            : "100%",
                      }}
                    >
                      {/* Plot Canvas */}
                      <div className="relative h-[168px] sm:h-[176px] w-full">
                        {/* Subtle Horizontal Grid Lines */}
                        <div
                          className="absolute inset-0 flex flex-col justify-between pointer-events-none"
                          aria-hidden="true"
                        >
                          {Y_AXIS_TICKS.map((tick, idx) => (
                            <div
                              key={tick}
                              className={
                                idx === Y_AXIS_TICKS.length - 1
                                  ? "w-full border-b border-[#D5CFC0]"
                                  : "w-full border-b border-dashed border-[#E6E0D2]"
                              }
                            />
                          ))}
                        </div>

                        {/* Smooth Line + Subtle Area Fill SVG */}
                        <svg
                          viewBox="0 0 1000 200"
                          preserveAspectRatio="none"
                          className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
                          aria-label="Property occupancy percentage line chart"
                        >
                          <defs>
                            <linearGradient
                              id="propertyOccupancyAreaFill"
                              x1="0"
                              y1="0"
                              x2="0"
                              y2="1"
                            >
                              <stop offset="0%" stopColor="#245640" stopOpacity={0.18} />
                              <stop offset="100%" stopColor="#245640" stopOpacity={0.01} />
                            </linearGradient>
                          </defs>

                          {/* Subtle Light Green Area Fill */}
                          {chartData.areaPath && (
                            <motion.path
                              d={chartData.areaPath}
                              fill="url(#propertyOccupancyAreaFill)"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ duration: 0.45, ease: "easeOut" }}
                            />
                          )}

                          {/* Smooth Dark Green Line */}
                          {chartData.linePath && (
                            <motion.path
                              d={chartData.linePath}
                              fill="none"
                              stroke="#245640"
                              strokeWidth={2.5}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              vectorEffect="non-scaling-stroke"
                              initial={{ pathLength: 0, opacity: 0.4 }}
                              animate={{ pathLength: 1, opacity: 1 }}
                              transition={{
                                duration: 0.65,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                            />
                          )}
                        </svg>

                        {/* Interactive Hit Zones, Circular Markers & Hover Tooltips */}
                        {chartData.points.map((pt) => {
                          const isHovered = hoveredId === pt.id;
                          const hitWidthPct = Math.min(
                            24,
                            Math.max(10, 82 / Math.max(1, chartData.points.length)),
                          );
                          const tooltipAlignClass =
                            pt.xPct < 24
                              ? "left-0"
                              : pt.xPct > 76
                                ? "right-0"
                                : "left-1/2 -translate-x-1/2";
                          const showBelow = pt.yPct > 68;

                          return (
                            <button
                              type="button"
                              key={pt.id}
                              onMouseEnter={() => setHoveredId(pt.id)}
                              onMouseLeave={() => setHoveredId(null)}
                              onFocus={() => setHoveredId(pt.id)}
                              onBlur={() => setHoveredId(null)}
                              onClick={() => onSelectProperty && onSelectProperty(pt.id)}
                              style={{
                                left: `${pt.xPct}%`,
                                width: `${hitWidthPct}%`,
                                transform: "translateX(-50%)",
                              }}
                              className="absolute inset-y-0 z-10 cursor-pointer focus:outline-none select-none"
                              aria-label={`${pt.name}: ${pt.occupiedBeds} of ${pt.totalBeds} beds occupied (${pt.occupancyRate.toFixed(1)}%)`}
                            >
                              {/* Vertical subtle guide line on hover */}
                              {isHovered && (
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-[#245640]/25 pointer-events-none"
                                />
                              )}

                              {/* Small Circular Marker */}
                              <motion.span
                                initial={{ scale: 0, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{
                                  duration: 0.35,
                                  delay: 0.2 + pt.index * 0.05,
                                }}
                                style={{ bottom: `${pt.yPct}%` }}
                                className={`absolute left-1/2 -translate-x-1/2 translate-y-1/2 rounded-full bg-white border-[#245640] transition-all duration-150 ${
                                  isHovered
                                    ? "w-3 h-3 border-[2.5px] ring-4 ring-[#245640]/15 shadow-xs"
                                    : "w-2.5 h-2.5 border-2"
                                }`}
                              />

                              {/* Tooltip on Hover */}
                              {isHovered && (
                                <div
                                  role="tooltip"
                                  style={
                                    showBelow
                                      ? { top: `calc(${100 - pt.yPct}% + 12px)` }
                                      : { bottom: `calc(${pt.yPct}% + 12px)` }
                                  }
                                  className={`absolute ${tooltipAlignClass} z-30 pointer-events-none whitespace-nowrap rounded-xl bg-[#17251D] text-white px-3 py-2 shadow-lg border border-white/10 text-left`}
                                >
                                  <div className="text-[11px] font-bold text-white leading-snug max-w-[180px] truncate">
                                    {pt.name}
                                  </div>
                                  <div className="text-[10.5px] text-emerald-100/90 mt-0.5 tabular-nums flex items-center gap-2">
                                    <span>
                                      {pt.occupiedBeds}/{pt.totalBeds} beds
                                    </span>
                                    <span className="text-white/30">•</span>
                                    <span className="font-extrabold text-[#A8E8BE]">
                                      {pt.occupancyRate.toFixed(1).replace(/\.0$/, "")}%
                                    </span>
                                  </div>
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* X-Axis Property Name Labels */}
                      <div className="relative h-7 mt-1.5 w-full">
                        {chartData.points.map((pt) => {
                          const maxLabelWidthPct = Math.max(
                            14,
                            Math.floor(88 / Math.max(1, chartData.points.length)),
                          );
                          const isHovered = hoveredId === pt.id;
                          return (
                            <button
                              type="button"
                              key={pt.id}
                              onMouseEnter={() => setHoveredId(pt.id)}
                              onMouseLeave={() => setHoveredId(null)}
                              onClick={() => onSelectProperty && onSelectProperty(pt.id)}
                              style={{
                                left: `${pt.xPct}%`,
                                maxWidth: `${maxLabelWidthPct}%`,
                                transform: "translateX(-50%)",
                              }}
                              title={pt.name}
                              className={`absolute top-0 text-[10.5px] leading-tight truncate cursor-pointer select-none transition-colors ${
                                isHovered
                                  ? "font-bold text-[#245640]"
                                  : "font-medium text-slate-600 hover:text-[#17251D]"
                              }`}
                            >
                              {pt.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-[232px] sm:h-[244px] flex flex-col items-center justify-center text-center space-y-1.5">
              <p className="text-xs font-bold text-slate-700">No Properties Found</p>
              <p className="text-[11px] text-slate-500">
                Create a property to visualize occupancy ranking.
              </p>
            </div>
          )
        ) : (
          // Single Property Allocation Breakdown (preserved when user filters by one property)
          <div className="pt-3.5 space-y-3.5">
            {activeProperty && (
              <div className="p-3 rounded-xl bg-[#F5F1E8]/70 border border-[#EDE8DA] flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#17251D]">
                      {activeProperty.name}
                    </span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-[#EAF4EF] text-[#28513D] border border-[#C5DCCE]">
                      {activeProperty.pgType}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {[activeProperty.address?.city, activeProperty.address?.state]
                      .filter(Boolean)
                      .join(", ") || "Active branch"}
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
                  style={{
                    width: `${Math.min(100, Math.max(0, currentPropertyOverview?.occupancyRate ?? 0))}%`,
                  }}
                  className="h-full bg-[#28513D] rounded-full transition-all duration-500 ease-out"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="pt-3 border-t border-[#EDE8DA] flex items-center justify-between text-[11px] text-slate-500 mt-3">
        <span>
          {isAllSelected
            ? `Portfolio Total: ${portfolioTotalBeds} Beds`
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
