import React, { useMemo } from "react";
import type { Bed, RoomSection } from "../../../types/roomBed.types";

interface PhysicalRoomCanvasProps {
  roomNumber: string;
  sharingType: string;
  beds: Bed[];
  sections?: RoomSection[];
  selectedBedId: string;
  onSelectBed: (bed: Bed) => void;
  getOccupantName: (bed: Bed) => string | null;
}

interface ComputedBedSlot {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  bed: Bed;
  compact: boolean;
}

interface ComputedZone {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  capacity?: number;
  availableCount: number;
  totalCount: number;
  hasSelectedBed: boolean;
  accent: string;
  slots: ComputedBedSlot[];
}

const ZONE_ACCENTS = ["#28513D", "#3B6E8C", "#8C6239", "#6B5B95", "#2A7B76"];

export const PhysicalRoomCanvas: React.FC<PhysicalRoomCanvasProps> = ({
  beds,
  sections = [],
  selectedBedId,
  onSelectBed,
  getOccupantName,
}) => {
  // Build layout geometry (dynamic viewBox height so beds & door NEVER collide or overlap)
  const layout = useMemo(() => {
    const viewWidth = 420;
    const roomX = 18;
    const roomY = 18;
    const roomW = viewWidth - roomX * 2; // 384
    const innerPadX = 14;
    const topWindowPad = 24;
    const doorClearance = 66; // dedicated space at bottom for entrance door swing

    // Determine whether to render grouped compartment zones
    const hasExplicitSections = Array.isArray(sections) && sections.length > 0;
    const hasBedSectionMeta = beds.some((b) => Boolean(b.sectionId || b.sectionName));
    const isSectioned = hasExplicitSections || hasBedSectionMeta;

    const sortBedsNumeric = (list: Bed[]) =>
      [...list].sort((a, b) =>
        (a.bedNumber || "").localeCompare(b.bedNumber || "", undefined, {
          numeric: true,
          sensitivity: "base",
        }),
      );

    if (isSectioned) {
      const grouped: Array<{ id: string; name: string; capacity?: number; beds: Bed[] }> = [];
      const matched = new Set<string>();

      if (hasExplicitSections) {
        for (const sec of sections) {
          const secBeds = sortBedsNumeric(beds.filter((b) => b.sectionId === sec._id));
          secBeds.forEach((b) => matched.add(b._id));
          grouped.push({
            id: sec._id,
            name: sec.name,
            capacity: sec.totalBeds ?? sec.sharingCount,
            beds: secBeds,
          });
        }
      } else {
        const map = new Map<string, { id: string; name: string; capacity?: number; beds: Bed[] }>();
        for (const b of beds) {
          const key = b.sectionId || b.sectionName || "__unassigned__";
          if (!map.has(key)) {
            map.set(key, {
              id: key,
              name: b.sectionName || "General",
              capacity: b.sectionSharingCount ?? undefined,
              beds: [],
            });
          }
          map.get(key)!.beds.push(b);
          matched.add(b._id);
        }
        for (const g of map.values()) {
          grouped.push({ ...g, beds: sortBedsNumeric(g.beds) });
        }
      }

      const leftovers = sortBedsNumeric(beds.filter((b) => !matched.has(b._id)));
      if (leftovers.length > 0) {
        grouped.push({ id: "__unassigned__", name: "Unassigned", beds: leftovers });
      }

      // Compute stacked architectural compartment zones
      const zones: ComputedZone[] = [];
      const zoneX = roomX + innerPadX;
      const zoneW = roomW - innerPadX * 2; // 356
      const zonePadX = 12;
      const zoneHeaderH = 26;
      const zonePadBottom = 12;
      const zoneGap = 12;
      const bedGapX = 12;
      const bedGapY = 14;
      const bedH = 104;

      let cursorY = roomY + topWindowPad;

      grouped.forEach((g, idx) => {
        const count = g.beds.length;
        const cols = count === 1 ? 1 : count === 2 ? 2 : 3;
        const rows = Math.max(1, Math.ceil(count / cols));
        const innerW = zoneW - zonePadX * 2;
        const maxBedW = cols === 1 ? 116 : cols === 2 ? 124 : Math.floor((innerW - bedGapX * 2) / 3);
        const bedW = Math.min(maxBedW, Math.floor((innerW - bedGapX * (cols - 1)) / cols));

        const contentH = count === 0 ? 44 : rows * bedH + (rows - 1) * bedGapY;
        const zoneH = zoneHeaderH + 8 + contentH + zonePadBottom;

        const slots: ComputedBedSlot[] = g.beds.map((bed, bIdx) => {
          const r = Math.floor(bIdx / cols);
          const c = bIdx % cols;
          const itemsInThisRow = Math.min(cols, count - r * cols);
          const rowTotalW = itemsInThisRow * bedW + (itemsInThisRow - 1) * bedGapX;
          const rowStartX = zoneX + zonePadX + (innerW - rowTotalW) / 2;
          return {
            x: rowStartX + c * (bedW + bedGapX),
            y: cursorY + zoneHeaderH + 8 + r * (bedH + bedGapY),
            width: bedW,
            height: bedH,
            label: bed.bedNumber,
            bed,
            compact: cols >= 3,
          };
        });

        zones.push({
          id: g.id,
          name: g.name,
          x: zoneX,
          y: cursorY,
          width: zoneW,
          height: zoneH,
          capacity: g.capacity,
          availableCount: g.beds.filter((b) => b.status === "AVAILABLE").length,
          totalCount: count,
          hasSelectedBed: g.beds.some((b) => b._id === selectedBedId),
          accent: ZONE_ACCENTS[idx % ZONE_ACCENTS.length],
          slots,
        });

        cursorY += zoneH + zoneGap;
      });

      const roomH = cursorY - zoneGap + doorClearance - roomY;
      const viewHeight = roomY + roomH + 18;

      return {
        isSectioned: true,
        viewWidth,
        viewHeight,
        roomX,
        roomY,
        roomW,
        roomH,
        zones,
        flatSlots: [] as ComputedBedSlot[],
      };
    }

    // Standard non-sectioned room layout (clean, generous spacing, zero collisions)
    const sorted = sortBedsNumeric(beds);
    const count = sorted.length;
    const cols = count === 1 ? 1 : count <= 4 ? 2 : 3;
    const rows = Math.max(1, Math.ceil(count / cols));
    const innerW = roomW - innerPadX * 2;
    const bedGapX = count <= 4 ? 30 : 14;
    const bedGapY = 24;
    const bedW = count === 1 ? 124 : count <= 4 ? 116 : 102;
    const bedH = count <= 2 ? 170 : count <= 4 ? 132 : 108;

    const topSpace = roomY + 42;
    const flatSlots: ComputedBedSlot[] = sorted.map((bed, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const itemsInRow = Math.min(cols, count - r * cols);
      const rowTotalW = itemsInRow * bedW + (itemsInRow - 1) * bedGapX;
      const rowStartX = roomX + innerPadX + (innerW - rowTotalW) / 2;
      return {
        x: rowStartX + c * (bedW + bedGapX),
        y: topSpace + r * (bedH + bedGapY),
        width: bedW,
        height: bedH,
        label: bed.bedNumber,
        bed,
        compact: count >= 5,
      };
    });

    const bedsBottomY = topSpace + rows * bedH + (rows - 1) * bedGapY;
    const roomH = Math.max(360, bedsBottomY + doorClearance + 16 - roomY);
    const viewHeight = roomY + roomH + 18;

    return {
      isSectioned: false,
      viewWidth,
      viewHeight,
      roomX,
      roomY,
      roomW,
      roomH,
      zones: [] as ComputedZone[],
      flatSlots,
    };
  }, [beds, sections, selectedBedId]);

  if (beds.length === 0) {
    return (
      <div className="w-full h-80 rounded-2xl bg-[#F5F2EB] border border-[#D9DED7] flex flex-col items-center justify-center p-6 text-center text-slate-500">
        <p className="text-xs font-semibold">No bed records found in this room.</p>
        <p className="text-[11px] text-slate-400 mt-1">
          Add beds in Rooms &amp; Beds management or select another room.
        </p>
      </div>
    );
  }

  const renderBed = (slot: ComputedBedSlot) => {
    const { bed, x, y, width, height, label, compact } = slot;
    const isSelected = bed._id === selectedBedId;
    const isOccupied = bed.status === "OCCUPIED";
    const isAvailable = bed.status === "AVAILABLE";
    const isInactive = !isAvailable && !isOccupied;
    const occupantName = isOccupied ? getOccupantName(bed) : null;

    let duvetFill = "#E4F1EA";
    let duvetStroke = "#6BA384";
    let frameStroke = "#59544C";
    let ringStroke = "#28513D";

    if (isSelected) {
      if (isOccupied) {
        duvetFill = "#FBF0EE";
        duvetStroke = "#C97B7B";
        frameStroke = "#8F3434";
        ringStroke = "#C97B7B";
      } else {
        duvetFill = "#28513D";
        duvetStroke = "#19382A";
        frameStroke = "#19382A";
        ringStroke = "#28513D";
      }
    } else if (isOccupied) {
      duvetFill = "#FAF0EF";
      duvetStroke = "#DFB8B5";
      frameStroke = "#9A8F83";
    } else if (isInactive) {
      duvetFill = "#ECEFF1";
      duvetStroke = "#CBD5E1";
      frameStroke = "#94A3B8";
    }

    const headH = compact ? 16 : 18;
    const pillowTop = y + headH + 4;
    const pillowH = compact ? 18 : 22;
    const duvetTop = pillowTop + pillowH + 5;
    const duvetH = Math.max(36, y + height - duvetTop - 3);
    const duvetCenterY = duvetTop + duvetH / 2 + 2;
    const centerX = x + width / 2;

    return (
      <g
        key={bed._id}
        onClick={() => onSelectBed(bed)}
        role="button"
        tabIndex={0}
        aria-label={`${label}, ${bed.status}`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelectBed(bed);
          }
        }}
        className="cursor-pointer transition-opacity duration-150 hover:opacity-95 focus:outline-none"
        filter={isSelected ? "url(#selectedGlow)" : "url(#bedShadow)"}
      >
        {/* Selection Ring */}
        {isSelected && (
          <rect
            x={x - 4}
            y={y - 4}
            width={width + 8}
            height={height + 8}
            rx="12"
            fill="none"
            stroke={ringStroke}
            strokeWidth="2"
            strokeDasharray="5 3"
          />
        )}

        {/* Wooden Headboard */}
        <rect
          x={x}
          y={y}
          width={width}
          height={headH}
          rx="4"
          fill="url(#woodTone)"
          stroke={frameStroke}
          strokeWidth="1.2"
        />

        {/* Bed Label cleanly centered on headboard (zero collision with rows above!) */}
        <text
          x={centerX}
          y={y + headH / 2 + 3.5}
          fill="#FFFFFF"
          fontSize={compact ? "8.5" : "9.5"}
          fontWeight="700"
          textAnchor="middle"
        >
          {label.length > 11 ? `${label.slice(0, 10)}…` : label}
        </text>

        {/* Mattress Base */}
        <rect
          x={x + 2}
          y={y + headH - 1}
          width={width - 4}
          height={height - headH}
          rx="5"
          fill="#FFFFFF"
          stroke="#D6CEBF"
          strokeWidth="1.2"
        />

        {/* Pillow */}
        <rect
          x={x + 10}
          y={pillowTop}
          width={width - 20}
          height={pillowH}
          rx="5"
          fill="#F8FAFC"
          stroke="#CBD5E1"
          strokeWidth="1"
        />
        <line
          x1={x + 18}
          y1={pillowTop + pillowH / 2}
          x2={x + width - 18}
          y2={pillowTop + pillowH / 2}
          stroke="#E2E8F0"
          strokeWidth="0.9"
        />

        {/* Duvet / Blanket */}
        <rect
          x={x + 4}
          y={duvetTop}
          width={width - 8}
          height={duvetH}
          rx="5"
          fill={duvetFill}
          stroke={duvetStroke}
          strokeWidth="1.2"
        />

        {/* Folded Sheet Trim */}
        <rect
          x={x + 6}
          y={duvetTop}
          width={width - 12}
          height={8}
          rx="2.5"
          fill="#FFFFFF"
          opacity={isSelected ? "0.92" : "0.75"}
        />

        {/* Clean Status Content inside Duvet (NO overlapping section text!) */}
        {isSelected ? (
          <g transform={`translate(${centerX}, ${duvetCenterY})`}>
            <circle
              cx="0"
              cy="-5"
              r={compact ? 10 : 12}
              fill="#FFFFFF"
              stroke={isOccupied ? "#C97B7B" : "#19382A"}
              strokeWidth="1.3"
            />
            <path
              d={
                compact
                  ? "M -4 -5 L -1 -2 L 4.5 -8"
                  : "M -5 -5 L -1.5 -1.5 L 5.5 -8.5"
              }
              fill="none"
              stroke={isOccupied ? "#8F3434" : "#28513D"}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text
              x="0"
              y={compact ? 14 : 17}
              fill={isOccupied ? "#8F3434" : "#FFFFFF"}
              fontSize={compact ? "7.5" : "8.5"}
              fontWeight="800"
              textAnchor="middle"
              letterSpacing="0.4"
            >
              SELECTED
            </text>
          </g>
        ) : isOccupied ? (
          <g transform={`translate(${centerX}, ${duvetCenterY})`}>
            <text
              x="0"
              y={occupantName ? "-2" : "3"}
              fill="#8F3434"
              fontSize={compact ? "7.5" : "8.5"}
              fontWeight="800"
              textAnchor="middle"
              letterSpacing="0.3"
            >
              OCCUPIED
            </text>
            {occupantName && (
              <text
                x="0"
                y="11"
                fill="#7A2E2E"
                fontSize={compact ? "7" : "8"}
                fontWeight="600"
                textAnchor="middle"
              >
                {occupantName.length > 11 ? `${occupantName.slice(0, 10)}…` : occupantName}
              </text>
            )}
          </g>
        ) : isAvailable ? (
          <g transform={`translate(${centerX}, ${duvetCenterY})`}>
            <text
              x="0"
              y={compact ? "1" : "0"}
              fill="#1E4D36"
              fontSize={compact ? "7.5" : "8.5"}
              fontWeight="800"
              textAnchor="middle"
              letterSpacing="0.35"
            >
              AVAILABLE
            </text>
            <text
              x="0"
              y={compact ? "12" : "12"}
              fill="#46795E"
              fontSize={compact ? "6.8" : "7.5"}
              fontWeight="500"
              textAnchor="middle"
            >
              Tap to select
            </text>
          </g>
        ) : (
          <text
            x={centerX}
            y={duvetCenterY + 3}
            fill="#64748B"
            fontSize={compact ? "7" : "8"}
            fontWeight="800"
            textAnchor="middle"
          >
            {bed.status}
          </text>
        )}
      </g>
    );
  };

  const doorCenterX = layout.roomX + layout.roomW / 2;
  const doorBottomY = layout.roomY + layout.roomH;

  return (
    <div className="relative w-full bg-[#F5F1E8] rounded-2xl border border-[#DCE4DE] p-2.5 flex items-center justify-center select-none overflow-hidden shadow-inner">
      <svg
        viewBox={`0 0 ${layout.viewWidth} ${layout.viewHeight}`}
        className="w-full h-auto max-h-[540px]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="floorTilesV2" width="28" height="28" patternUnits="userSpaceOnUse">
            <rect width="28" height="28" fill="#F4EFE6" />
            <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#E5DEC9" strokeWidth="0.7" opacity="0.65" />
          </pattern>

          <linearGradient id="woodTone" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6B4C35" />
            <stop offset="50%" stopColor="#825E42" />
            <stop offset="100%" stopColor="#5C402B" />
          </linearGradient>

          <filter id="bedShadow" x="-12%" y="-12%" width="128%" height="128%">
            <feDropShadow dx="0" dy="2.5" stdDeviation="2.5" floodOpacity="0.1" floodColor="#17251D" />
          </filter>
          <filter id="selectedGlow" x="-22%" y="-22%" width="144%" height="144%">
            <feDropShadow dx="0" dy="0" stdDeviation="4.5" floodOpacity="0.35" floodColor="#28513D" />
          </filter>
        </defs>

        {/* Room Walls & Tiled Floor */}
        <rect
          x={layout.roomX}
          y={layout.roomY}
          width={layout.roomW}
          height={layout.roomH}
          rx="8"
          fill="url(#floorTilesV2)"
          stroke="#43403B"
          strokeWidth="8"
        />
        <rect
          x={layout.roomX + 4}
          y={layout.roomY + 4}
          width={layout.roomW - 8}
          height={layout.roomH - 8}
          rx="5"
          fill="none"
          stroke="#CFC5B7"
          strokeWidth="1.2"
        />

        {/* Top Window */}
        <g id="window-top">
          <rect
            x={doorCenterX - 66}
            y={layout.roomY - 4}
            width="132"
            height="8"
            rx="2"
            fill="#E0F1F8"
            stroke="#3F3934"
            strokeWidth="1.8"
          />
          <line x1={doorCenterX - 22} y1={layout.roomY - 4} x2={doorCenterX - 22} y2={layout.roomY + 4} stroke="#7BA4B8" strokeWidth="1.5" />
          <line x1={doorCenterX + 22} y1={layout.roomY - 4} x2={doorCenterX + 22} y2={layout.roomY + 4} stroke="#7BA4B8" strokeWidth="1.5" />
        </g>

        {/* Entrance Door (Bottom center with guaranteed clearance!) */}
        <g id="door-bottom">
          <rect
            x={doorCenterX - 36}
            y={doorBottomY - 5}
            width="72"
            height="10"
            fill="#F5F1E8"
          />
          <rect x={doorCenterX - 38} y={doorBottomY - 6} width="5" height="12" rx="1" fill="#3F3934" />
          <rect x={doorCenterX + 33} y={doorBottomY - 6} width="5" height="12" rx="1" fill="#3F3934" />
          <line
            x1={doorCenterX - 33}
            y1={doorBottomY - 2}
            x2={doorCenterX - 33}
            y2={doorBottomY - 48}
            stroke="#7A5638"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d={`M ${doorCenterX - 33} ${doorBottomY - 48} A 46 46 0 0 1 ${doorCenterX + 13} ${doorBottomY - 2}`}
            fill="none"
            stroke="#A59B8E"
            strokeWidth="1.2"
            strokeDasharray="3.5 3"
          />
          <text
            x={doorCenterX}
            y={doorBottomY - 12}
            fill="#8D8376"
            fontSize="7"
            fontWeight="700"
            textAnchor="middle"
            letterSpacing="0.8"
          >
            ENTRANCE
          </text>
        </g>

        {/* Sectioned Compartment Zones */}
        {layout.isSectioned &&
          layout.zones.map((zone) => {
            const capText = zone.capacity
              ? `${zone.availableCount}/${zone.capacity} avail`
              : `${zone.availableCount}/${zone.totalCount} avail`;
            return (
              <g key={zone.id}>
                {/* Zone Container */}
                <rect
                  x={zone.x}
                  y={zone.y}
                  width={zone.width}
                  height={zone.height}
                  rx="10"
                  fill={zone.hasSelectedBed ? "#EDF5F0" : "#FFFFFF"}
                  fillOpacity={zone.hasSelectedBed ? 0.85 : 0.62}
                  stroke={zone.hasSelectedBed ? "#28513D" : "#B8C7BE"}
                  strokeWidth={zone.hasSelectedBed ? 1.8 : 1.2}
                  strokeDasharray={zone.hasSelectedBed ? "none" : "5 3"}
                />

                {/* Zone Header Bar */}
                <rect
                  x={zone.x + 8}
                  y={zone.y + 6}
                  width={zone.width - 16}
                  height="20"
                  rx="6"
                  fill={zone.hasSelectedBed ? "#DCEBE2" : "#F3F6F4"}
                />
                <circle
                  cx={zone.x + 19}
                  cy={zone.y + 16}
                  r="3.5"
                  fill={zone.accent}
                />
                <text
                  x={zone.x + 28}
                  y={zone.y + 19.5}
                  fill="#17251D"
                  fontSize="9"
                  fontWeight="800"
                  letterSpacing="0.3"
                >
                  {zone.name.toUpperCase()}
                </text>
                <text
                  x={zone.x + zone.width - 15}
                  y={zone.y + 19.5}
                  fill="#3B5B4A"
                  fontSize="8.2"
                  fontWeight="700"
                  textAnchor="end"
                >
                  {capText}
                </text>

                {/* Empty Zone Message */}
                {zone.slots.length === 0 ? (
                  <text
                    x={zone.x + zone.width / 2}
                    y={zone.y + 58}
                    fill="#94A3B8"
                    fontSize="8.5"
                    fontWeight="600"
                    textAnchor="middle"
                  >
                    No beds added to this section yet
                  </text>
                ) : (
                  zone.slots.map(renderBed)
                )}
              </g>
            );
          })}

        {/* Flat Non-Sectioned Beds */}
        {!layout.isSectioned && layout.flatSlots.map(renderBed)}
      </svg>
    </div>
  );
};
