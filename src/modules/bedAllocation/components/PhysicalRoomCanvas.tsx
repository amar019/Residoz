import React from "react";
import type { Bed } from "../../../types/roomBed.types";

interface PhysicalRoomCanvasProps {
  roomNumber: string;
  sharingType: string;
  beds: Bed[];
  selectedBedId: string;
  onSelectBed: (bed: Bed) => void;
  getOccupantName: (bed: Bed) => string | null;
}

export const PhysicalRoomCanvas: React.FC<PhysicalRoomCanvasProps> = ({
  beds,
  selectedBedId,
  onSelectBed,
  getOccupantName,
}) => {
  // If there are no configured beds yet for this room
  if (beds.length === 0) {
    return (
      <div className="w-full h-80 rounded-2xl bg-[#F5F2EB] border border-[#D9DED7] flex flex-col items-center justify-center p-6 text-center text-slate-500">
        <p className="text-xs font-semibold">No bed records found in this room.</p>
        <p className="text-[11px] text-slate-400 mt-1">
          Add beds in Rooms & Beds management or select another room.
        </p>
      </div>
    );
  }

  // Calculate bed slot coordinates inside the 400x480 coordinate space
  // Outer room dimensions: x=20, y=20, width=360, height=440
  // Left wall wardrobe: x=24, y=260, w=56, h=130
  // Right wall desk: x=320, y=290, w=56, h=90
  // Top window: x=140, y=14, w=120, h=10
  // Bottom door: x=160, y=456, w=70, swing arc at bottom
  const getBedLayout = (totalBeds: number) => {
    if (totalBeds === 1) {
      // 1 single bed centered at top
      return [
        { x: 145, y: 55, width: 110, height: 180, label: beds[0]?.bedNumber || "Bed 1", bed: beds[0] },
      ];
    }

    if (totalBeds === 2) {
      // 2 beds side by side (matches reference image perfectly!)
      return [
        { x: 50, y: 55, width: 115, height: 180, label: beds[0]?.bedNumber || "Bed 1", bed: beds[0] },
        { x: 235, y: 55, width: 115, height: 180, label: beds[1]?.bedNumber || "Bed 2", bed: beds[1] },
      ];
    }

    if (totalBeds === 3) {
      // 3 beds: 2 top side by side, 1 bottom left
      return [
        { x: 45, y: 55, width: 95, height: 155, label: beds[0]?.bedNumber || "Bed 1", bed: beds[0] },
        { x: 260, y: 55, width: 95, height: 155, label: beds[1]?.bedNumber || "Bed 2", bed: beds[1] },
        { x: 45, y: 245, width: 95, height: 155, label: beds[2]?.bedNumber || "Bed 3", bed: beds[2] },
      ];
    }

    if (totalBeds === 4) {
      // 4 beds: 2 on left, 2 on right
      return [
        { x: 45, y: 50, width: 95, height: 150, label: beds[0]?.bedNumber || "Bed 1", bed: beds[0] },
        { x: 260, y: 50, width: 95, height: 150, label: beds[1]?.bedNumber || "Bed 2", bed: beds[1] },
        { x: 45, y: 235, width: 95, height: 150, label: beds[2]?.bedNumber || "Bed 3", bed: beds[2] },
        { x: 260, y: 235, width: 95, height: 150, label: beds[3]?.bedNumber || "Bed 4", bed: beds[3] },
      ];
    }

    // 5 or more beds: grid arrangement
    return beds.map((bed, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const rowHeight = Math.min(130, Math.floor(360 / Math.ceil(totalBeds / 2)));
      return {
        x: col === 0 ? 45 : 260,
        y: 45 + row * (rowHeight + 12),
        width: 95,
        height: rowHeight,
        label: bed.bedNumber,
        bed,
      };
    });
  };

  const bedSlots = getBedLayout(beds.length);

  return (
    <div className="relative w-full aspect-[4/5] max-h-[460px] bg-[#F5F1E8] rounded-2xl border border-[#D9DED7] p-2 flex items-center justify-center select-none overflow-hidden shadow-inner">
      <svg
        viewBox="0 0 400 480"
        className="w-full h-full max-h-[450px]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Floor Tile Pattern */}
          <pattern id="floorTiles" width="30" height="30" patternUnits="userSpaceOnUse">
            <rect width="30" height="30" fill="#F4EFE6" />
            <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#E6DEC8" strokeWidth="0.8" opacity="0.6" />
          </pattern>

          {/* Wood Grain Texture for Headboard / Wardrobe */}
          <linearGradient id="woodTone" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8A6240" />
            <stop offset="50%" stopColor="#9C724E" />
            <stop offset="100%" stopColor="#785333" />
          </linearGradient>

          {/* Desk Surface Gradient */}
          <linearGradient id="deskTone" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#D5C5AE" />
            <stop offset="100%" stopColor="#BAA487" />
          </linearGradient>

          {/* Drop Shadows */}
          <filter id="bedShadow" x="-10%" y="-10%" width="125%" height="125%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodOpacity="0.12" floodColor="#000000" />
          </filter>
          <filter id="selectedGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0" stdDeviation="6" floodOpacity="0.5" floodColor="#28513D" />
          </filter>
        </defs>

        {/* 1. ROOM INTERIOR & TILED FLOOR */}
        <rect
          x="20"
          y="20"
          width="360"
          height="440"
          rx="6"
          fill="url(#floorTiles)"
          stroke="#5A534A"
          strokeWidth="10"
        />

        {/* 2. INNER WALL CONTOUR */}
        <rect
          x="25"
          y="25"
          width="350"
          height="430"
          fill="none"
          stroke="#C8BEB2"
          strokeWidth="2"
        />

        {/* 3. ARCHITECTURAL FEATURES */}
        {/* Top Window (Glass panes with mullions) */}
        <g id="window-top">
          <rect x="135" y="15" width="130" height="10" fill="#E2F1F8" stroke="#3F3934" strokeWidth="2.5" />
          <line x1="178" y1="15" x2="178" y2="25" stroke="#7BA4B8" strokeWidth="2" />
          <line x1="222" y1="15" x2="222" y2="25" stroke="#7BA4B8" strokeWidth="2" />
          {/* Subtle light rays */}
          <polygon points="140,25 110,90 290,90 260,25" fill="#FFFFFF" opacity="0.1" />
        </g>

        {/* Bottom Entrance Door with 90 degree swing arc */}
        <g id="door-bottom">
          {/* Wall gap for door */}
          <rect x="155" y="455" width="80" height="12" fill="#F5F1E8" />
          {/* Door Frame Posts */}
          <rect x="150" y="452" width="6" height="15" fill="#3F3934" />
          <rect x="234" y="452" width="6" height="15" fill="#3F3934" />
          {/* Door Panel */}
          <line x1="156" y1="455" x2="156" y2="390" stroke="#8A6240" strokeWidth="4" strokeLinecap="round" />
          {/* Door Swing Arc */}
          <path
            d="M 156 390 A 65 65 0 0 1 228 455"
            fill="none"
            stroke="#A09689"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
        </g>

        {/* Wardrobe / Closet (Corner furniture) */}
        {beds.length <= 4 && (
          <g id="wardrobe" transform="translate(25, 275)">
            <rect
              width="50"
              height="115"
              rx="3"
              fill="url(#woodTone)"
              stroke="#543C27"
              strokeWidth="2"
              filter="url(#bedShadow)"
            />
            {/* Double door separation */}
            <line x1="0" y1="57" x2="50" y2="57" stroke="#48321E" strokeWidth="1.5" />
            {/* Door handles */}
            <circle cx="42" cy="51" r="2.5" fill="#DFBA75" />
            <circle cx="42" cy="63" r="2.5" fill="#DFBA75" />
            <text x="25" y="61" fill="#FFFFFF" opacity="0.6" fontSize="8" fontWeight="bold" textAnchor="middle" transform="rotate(-90 25 61)">
              WARDROBE
            </text>
          </g>
        )}

        {/* Study Desk & Chair */}
        {beds.length <= 4 && (
          <g id="study-desk" transform="translate(325, 290)">
            <rect
              width="48"
              height="80"
              rx="3"
              fill="url(#deskTone)"
              stroke="#8C7A60"
              strokeWidth="2"
              filter="url(#bedShadow)"
            />
            {/* Laptop / Notebook */}
            <rect x="12" y="24" width="24" height="18" rx="2" fill="#2E3440" />
            <rect x="15" y="27" width="18" height="12" rx="1" fill="#4C566A" />
            {/* Lamp base */}
            <circle cx="36" cy="14" r="5" fill="#EBCB8B" />
            {/* Office Chair */}
            <ellipse cx="-10" cy="40" rx="12" ry="14" fill="#3B4252" stroke="#2E3440" strokeWidth="1.5" />
            <rect x="-8" y="28" width="6" height="24" rx="2" fill="#4C566A" />
          </g>
        )}

        {/* 4. PHYSICAL BEDS */}
        {bedSlots.map((slot) => {
          const bed = slot.bed;
          if (!bed) return null;

          const isSelected = bed._id === selectedBedId;
          const isOccupied = bed.status === "OCCUPIED";
          const isAvailable = bed.status === "AVAILABLE";
          const isInactive = !isAvailable && !isOccupied; // RESERVED or MAINTENANCE
          const occupantName = isOccupied ? getOccupantName(bed) : null;

          // Bed color styling
          let duvetFill = "#D1E7DD"; // soft sage green
          let duvetStroke = "#659A7C";
          let frameStroke = "#5A534A";
          let ringStroke = "#28513D";

          if (isSelected) {
            if (isOccupied) {
              duvetFill = "#FFE4E6"; // faint light rose/red for selected occupied bed
              duvetStroke = "#FDA4AF";
              frameStroke = "#BE123C";
              ringStroke = "#FB7185";
            } else {
              duvetFill = "#28513D"; // official Residoz forest green for selected available bed
              duvetStroke = "#19382A";
              frameStroke = "#19382A";
              ringStroke = "#28513D";
            }
          } else if (isOccupied) {
            duvetFill = "#FFF1F2"; // ultra-faint soft rose
            duvetStroke = "#FECDD3";
            frameStroke = "#A89F91";
          } else if (isInactive) {
            duvetFill = "#E2E8F0"; // grey
            duvetStroke = "#CBD5E1";
            frameStroke = "#94A3B8";
          }

          return (
            <g
              key={bed._id}
              onClick={() => onSelectBed(bed)}
              className="transition-all duration-200 cursor-pointer group hover:opacity-95"
              filter={isSelected ? "url(#selectedGlow)" : "url(#bedShadow)"}
            >
              {/* Outer Selection Highlight Ring */}
              {isSelected && (
                <rect
                  x={slot.x - 5}
                  y={slot.y - 5}
                  width={slot.width + 10}
                  height={slot.height + 10}
                  rx="14"
                  fill="none"
                  stroke={ringStroke}
                  strokeWidth="3.5"
                  strokeDasharray="6 3"
                />
              )}

              {/* Headboard (Wooden Tone) */}
              <rect
                x={slot.x}
                y={slot.y}
                width={slot.width}
                height={16}
                rx="4"
                fill="url(#woodTone)"
                stroke={frameStroke}
                strokeWidth="1.5"
              />

              {/* Mattress Base (Clean White) */}
              <rect
                x={slot.x + 3}
                y={slot.y + 12}
                width={slot.width - 6}
                height={slot.height - 14}
                rx="6"
                fill="#FFFFFF"
                stroke="#D6CEBF"
                strokeWidth="1.5"
              />

              {/* Soft Pillow */}
              <rect
                x={slot.x + 14}
                y={slot.y + 18}
                width={slot.width - 28}
                height={26}
                rx="6"
                fill="#F7F9FA"
                stroke="#CBD5E1"
                strokeWidth="1.2"
              />
              {/* Pillow crease */}
              <line
                x1={slot.x + 22}
                y1={slot.y + 31}
                x2={slot.x + slot.width - 22}
                y2={slot.y + 31}
                stroke="#E2E8F0"
                strokeWidth="1"
              />

              {/* Bed Duvet / Blanket */}
              <rect
                x={slot.x + 4}
                y={slot.y + 50}
                width={slot.width - 8}
                height={slot.height - 52}
                rx="6"
                fill={duvetFill}
                stroke={duvetStroke}
                strokeWidth="1.5"
              />

              {/* Folded Sheet Hem at Top of Duvet */}
              <rect
                x={slot.x + 6}
                y={slot.y + 50}
                width={slot.width - 12}
                height={12}
                rx="3"
                fill="#FFFFFF"
                opacity={isSelected ? "0.9" : "0.75"}
              />

              {/* Bed Label Badge (Pill at top of Bed) */}
              <g transform={`translate(${slot.x + slot.width / 2}, ${slot.y - 12})`}>
                <rect
                  x="-35"
                  y="-11"
                  width="70"
                  height="22"
                  rx="11"
                  fill={
                    isSelected
                      ? isOccupied
                        ? "#FFE4E6"
                        : "#28513D"
                      : isOccupied
                      ? "#FFF1F2"
                      : "#FFFFFF"
                  }
                  stroke={
                    isSelected
                      ? isOccupied
                        ? "#FB7185"
                        : "#19382A"
                      : isOccupied
                      ? "#FECDD3"
                      : "#28513D"
                  }
                  strokeWidth="1.5"
                  filter="url(#bedShadow)"
                />
                <text
                  x="0"
                  y="4"
                  fill={
                    isSelected
                      ? isOccupied
                        ? "#9F1239"
                        : "#FFFFFF"
                      : isOccupied
                      ? "#9F1239"
                      : "#28513D"
                  }
                  fontSize="10"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  {slot.label}
                </text>
              </g>

              {/* Central Indicator Icon or Status on Bed Duvet */}
              {isSelected ? (
                <g transform={`translate(${slot.x + slot.width / 2}, ${slot.y + slot.height / 2 + 10})`}>
                  <circle
                    cx="0"
                    cy="0"
                    r="14"
                    fill="#FFFFFF"
                    stroke={isOccupied ? "#FB7185" : "#28513D"}
                    strokeWidth="1.5"
                  />
                  <path
                    d="M -5 -0.5 L -1.5 3.5 L 6 -4"
                    fill="none"
                    stroke={isOccupied ? "#A64A42" : "#28513D"}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <text
                    x="0"
                    y="24"
                    fill={isOccupied ? "#9F1239" : "#FFFFFF"}
                    fontSize="9"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    SELECTED
                  </text>
                </g>
              ) : isOccupied ? (
                <g transform={`translate(${slot.x + slot.width / 2}, ${slot.y + slot.height / 2 + 10})`}>
                  <circle cx="0" cy="0" r="12" fill="#FEE2E2" stroke="#FCA5A5" strokeWidth="1" />
                  <text x="0" y="4" fill="#991B1B" fontSize="10" fontWeight="bold" textAnchor="middle">
                    OCCUPIED
                  </text>
                  {occupantName && (
                    <text
                      x="0"
                      y="20"
                      fill="#7F1D1D"
                      fontSize="9"
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      {occupantName.length > 13 ? `${occupantName.slice(0, 12)}…` : occupantName}
                    </text>
                  )}
                </g>
              ) : isAvailable ? (
                <g transform={`translate(${slot.x + slot.width / 2}, ${slot.y + slot.height / 2 + 10})`}>
                  <text
                    x="0"
                    y="4"
                    fill="#19382A"
                    fontSize="9"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    AVAILABLE
                  </text>
                  <text
                    x="0"
                    y="18"
                    fill="#3F7657"
                    fontSize="7.5"
                    fontWeight="medium"
                    textAnchor="middle"
                  >
                    Click to select
                  </text>
                </g>
              ) : (
                <g transform={`translate(${slot.x + slot.width / 2}, ${slot.y + slot.height / 2 + 10})`}>
                  <text
                    x="0"
                    y="4"
                    fill="#64748B"
                    fontSize="9"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {bed.status}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
