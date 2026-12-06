import React from "react";
import { motion } from "framer-motion";
import doorInteriorImg from "../../../assets/door-interior.jpg";

export type AnimationState =
  | "idle"
  | "authenticating"
  | "door-opening"
  | "completed";

interface MagicalDoorProps {
  animationState: AnimationState;
  reducedMotion?: boolean;
}

export const MagicalDoor: React.FC<MagicalDoorProps> = ({
  animationState,
  reducedMotion = false,
}) => {
  const isDoorOpen =
    animationState === "door-opening" ||
    animationState === "completed";

  return (
    <div
      className="relative flex flex-col items-center justify-center select-none"
      id="residoz-magical-door-container"
    >
      {/* 3D Perspective Scene Container */}
      <div
        className="relative"
        style={{
          perspective: "1400px",
          perspectiveOrigin: "50% 50%",
        }}
      >
        {/* ============================================================== */}
        {/* FLOOR LIGHT CAST (Golden sunlight pool spreading from doorway) */}
        {/* ============================================================== */}
        <motion.div
          className="absolute -bottom-12 -left-14 -right-14 h-40 pointer-events-none z-10"
          initial={{ opacity: 0, scaleY: 0.6 }}
          animate={{
            opacity: isDoorOpen ? 0.9 : 0,
            scaleY: isDoorOpen ? 1 : 0.6,
            scaleX: isDoorOpen ? 1.08 : 0.8,
          }}
          transition={{
            duration: reducedMotion ? 0.3 : 1.3,
            ease: [0.16, 1, 0.3, 1],
          }}
          style={{
            background:
              "radial-gradient(ellipse 70% 60% at 50% 15%, rgba(255, 235, 160, 0.9) 0%, rgba(254, 218, 130, 0.55) 45%, rgba(252, 190, 80, 0.2) 75%, transparent 100%)",
            filter: "blur(10px)",
            transformOrigin: "50% 0%",
          }}
        />

        {/* Ambient Door Glow behind Arch */}
        <motion.div
          className="absolute -inset-6 rounded-t-[230px] pointer-events-none z-0"
          animate={{
            opacity: isDoorOpen ? 0.85 : 0.2,
            scale: isDoorOpen ? 1.05 : 1,
          }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          style={{
            background:
              "radial-gradient(ellipse at 50% 40%, rgba(160, 230, 195, 0.5) 0%, rgba(254, 235, 175, 0.35) 50%, transparent 75%)",
            filter: "blur(24px)",
          }}
        />

        {/* ============================================================== */}
        {/* ARCHED DOOR CASING / FRAME                                     */}
        {/* Pure White / Soft Cream Multi-Layer Architectural Molding      */}
        {/* ============================================================== */}
        <div
          className="relative z-20 w-[256px] min-[375px]:w-[290px] sm:w-[330px] md:w-[360px] h-[380px] min-[375px]:h-[430px] sm:h-[480px] md:h-[520px] rounded-t-[150px] min-[375px]:rounded-t-[165px] sm:rounded-t-[185px] md:rounded-t-[200px] p-[14px] min-[375px]:p-[16px] sm:p-[18px] md:p-[20px] pb-0 flex flex-col justify-end"
          style={{
            // Clean white architectural casing with realistic 3D bevel & drop shadow
            background:
              "linear-gradient(180deg, #FFFFFF 0%, #F8FAF9 60%, #EEF3F0 100%)",
            boxShadow:
              "0 25px 50px -12px rgba(8, 124, 72, 0.16), 0 12px 24px -6px rgba(24, 57, 44, 0.08), inset 0 2px 4px rgba(255, 255, 255, 1), inset 0 -2px 6px rgba(18, 56, 40, 0.08)",
          }}
        >
          {/* Inner Arch Step / Molding Layer */}
          <div
            className="w-full h-full rounded-t-[150px] sm:rounded-t-[170px] md:rounded-t-[182px] p-[8px] sm:p-[10px] pb-0 flex flex-col justify-end relative"
            style={{
              background:
                "linear-gradient(180deg, #E6EFEA 0%, #D8E5DF 100%)",
              boxShadow:
                "inset 0 3px 8px rgba(15, 45, 32, 0.15), inset 0 -1px 3px rgba(255, 255, 255, 0.6)",
            }}
          >
            {/* Inner Jamb Frame (Deep door recess) */}
            <div
              className="w-full h-full rounded-t-[142px] sm:rounded-t-[160px] md:rounded-t-[172px] relative overflow-hidden flex flex-col justify-end"
              style={{
                background: "#084F30",
                boxShadow: "inset 0 10px 28px rgba(0, 0, 0, 0.65)",
              }}
            >
              {/* ============================================================== */}
              {/* INTERIOR ROOM (Visible through doorway when opened)            */}
              {/* ============================================================== */}
              <div className="absolute inset-0 z-0 overflow-hidden">
                <img
                  src={doorInteriorImg}
                  alt="Residoz Warm Interior Room"
                  className="w-full h-full object-cover object-center"
                />

                {/* Golden Sunlight Wash Layer inside room */}
                <motion.div
                  className="absolute inset-0 pointer-events-none"
                  animate={{
                    opacity: isDoorOpen ? 0.35 : 0.05,
                  }}
                  transition={{ duration: 1.2 }}
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(255, 235, 170, 0.7) 0%, rgba(255, 200, 110, 0.4) 50%, rgba(8, 124, 72, 0.1) 100%)",
                    mixBlendMode: "screen",
                  }}
                />

                {/* Volumetric Radial Light Burst from inside room */}
                <motion.div
                  className="absolute inset-0 pointer-events-none"
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: isDoorOpen ? 0.85 : 0,
                  }}
                  transition={{ duration: 1.1, ease: "easeOut" }}
                  style={{
                    background:
                      "radial-gradient(circle at 45% 45%, rgba(255, 248, 210, 0.95) 0%, rgba(255, 220, 140, 0.6) 35%, rgba(254, 190, 80, 0.25) 60%, transparent 80%)",
                  }}
                />
              </div>

              {/* ============================================================== */}
              {/* THE 3D DOOR LEAF (Hinged on the RIGHT, swinging INWARD)        */}
              {/* Vibrant Emerald Green matching reference image                */}
              {/* ============================================================== */}
              <motion.div
                id="residoz-door-leaf"
                className="absolute inset-0 z-10 rounded-t-[142px] sm:rounded-t-[160px] md:rounded-t-[172px]"
                style={{
                  transformOrigin: "100% 50%", // Hinged on the RIGHT edge
                  transformStyle: "preserve-3d",
                  background:
                    "linear-gradient(115deg, #108A55 0%, #0D7E4D 40%, #0A6B40 80%, #075633 100%)",
                  boxShadow: isDoorOpen
                    ? "-16px 5px 32px rgba(0, 0, 0, 0.5), inset 2px 2px 5px rgba(255, 255, 255, 0.3)"
                    : "inset 0 0 12px rgba(0, 0, 0, 0.28), inset 2px 2px 4px rgba(255, 255, 255, 0.25)",
                }}
                initial={{ rotateY: 0 }}
                animate={{
                  // Swings inward into the room (-76deg moves the left edge into 3D space)
                  rotateY: isDoorOpen ? (reducedMotion ? -30 : -76) : 0,
                }}
                transition={{
                  duration: reducedMotion ? 0.5 : 1.35,
                  delay: isDoorOpen && !reducedMotion ? 0.22 : 0, // Wait for door knob to rotate first!
                  ease: [0.18, 0.95, 0.25, 1], // Natural heavy wooden door physics
                }}
              >
                {/* 3D Physical Left Edge of the Door (Visible when opened) */}
                <div
                  className="absolute top-0 bottom-0 left-0 w-[14px] pointer-events-none"
                  style={{
                    transformOrigin: "left center",
                    transform: "rotateY(-90deg)",
                    background:
                      "linear-gradient(180deg, #095F39 0%, #06472A 100%)",
                    boxShadow: "inset 0 0 4px rgba(0, 0, 0, 0.5)",
                  }}
                />

                {/* Subtle Door Woodgrain / Satin Vertical Sheen */}
                <div
                  className="absolute inset-0 rounded-t-[142px] sm:rounded-t-[160px] md:rounded-t-[172px] pointer-events-none"
                  style={{
                    background:
                      "repeating-linear-gradient(90deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 6px)",
                  }}
                />

                {/* Decorative Inset Door Panels (Reference Image Match) */}
                <div className="absolute inset-x-4 sm:inset-x-5 md:inset-x-6 top-5 sm:top-6 bottom-5 sm:bottom-6 flex flex-col gap-4 sm:gap-5 pointer-events-none">
                  {/* UPPER PANEL: Arched recessed panel */}
                  <div
                    className="flex-1 rounded-t-[110px] sm:rounded-t-[125px] md:rounded-t-[135px] rounded-b-md relative p-[4px]"
                    style={{
                      background:
                        "linear-gradient(145deg, #064D2D 0%, #0F8250 100%)",
                      boxShadow:
                        "inset 2px 3px 6px rgba(5, 40, 22, 0.6), 1px 1px 2px rgba(255, 255, 255, 0.25)",
                    }}
                  >
                    <div
                      className="w-full h-full rounded-t-[106px] sm:rounded-t-[121px] md:rounded-t-[131px] rounded-b-sm"
                      style={{
                        background:
                          "linear-gradient(180deg, #0C7446 0%, #09633B 100%)",
                        boxShadow:
                          "inset 0 2px 6px rgba(0, 0, 0, 0.3)",
                      }}
                    />
                  </div>

                  {/* LOWER PANEL: Rectangular recessed panel */}
                  <div
                    className="h-[36%] rounded-md relative p-[4px]"
                    style={{
                      background:
                        "linear-gradient(145deg, #064D2D 0%, #0F8250 100%)",
                      boxShadow:
                        "inset 2px 3px 6px rgba(5, 40, 22, 0.6), 1px 1px 2px rgba(255, 255, 255, 0.25)",
                    }}
                  >
                    <div
                      className="w-full h-full rounded-sm"
                      style={{
                        background:
                          "linear-gradient(180deg, #0C7446 0%, #09633B 100%)",
                        boxShadow:
                          "inset 0 2px 6px rgba(0, 0, 0, 0.3)",
                      }}
                    />
                  </div>
                </div>

                {/* ============================================================== */}
                {/* GOLDEN BRASS DOOR KNOB (Rotates slightly upon success)         */}
                {/* ============================================================== */}
                <div
                  className="absolute left-3.5 sm:left-4.5 top-[48%] -translate-y-1/2 z-20 flex items-center"
                  style={{ transformOrigin: "center center" }}
                >
                  <motion.div
                    className="relative cursor-pointer"
                    initial={{ rotate: 0 }}
                    animate={{
                      // Step 3 requirement: Handle rotates slightly upon successful login!
                      rotate: isDoorOpen ? (reducedMotion ? 0 : 25) : 0,
                    }}
                    transition={{
                      duration: 0.28,
                      ease: [0.34, 1.56, 0.64, 1], // Mechanical spring latch click
                    }}
                  >
                    {/* Golden Backplate (Escutcheon) */}
                    <div
                      className="w-5 sm:w-6 h-5 sm:h-6 rounded-full flex items-center justify-center relative"
                      style={{
                        background:
                          "radial-gradient(circle at 35% 35%, #FFF0AA 0%, #E6B942 45%, #B38622 80%, #7A5710 100%)",
                        boxShadow:
                          "0 2px 6px rgba(0, 0, 0, 0.4), inset 0 1px 2px rgba(255, 255, 255, 0.7)",
                      }}
                    >
                      {/* Keyhole notch */}
                      <div className="w-1 h-1.5 bg-[#422C05] rounded-xs opacity-75" />
                    </div>

                    {/* Spherical Golden Door Knob */}
                    <div
                      className="w-4 sm:w-5 h-4 sm:h-5 rounded-full absolute -top-1 -right-2.5 sm:-right-3"
                      style={{
                        background:
                          "radial-gradient(circle at 30% 25%, #FFFFFF 0%, #FFE98A 25%, #EBB533 55%, #AA7B18 85%, #6B4D0D 100%)",
                        boxShadow:
                          "-2px 3px 6px rgba(0, 0, 0, 0.45), 0 0 12px rgba(255, 225, 110, 0.6)",
                      }}
                    />
                  </motion.div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* TWO-TIER STEPPED WHITE STONE PLATFORM BASE (Reference match)   */}
        {/* ============================================================== */}
        <div className="relative z-30 flex flex-col items-center">
          {/* Top Step (Directly beneath door casing) */}
          <div
            className="w-[104%] h-3.5 sm:h-4 rounded-sm relative"
            style={{
              background:
                "linear-gradient(180deg, #FFFFFF 0%, #F5F7F6 70%, #E5ECE8 100%)",
              boxShadow:
                "0 4px 8px rgba(24, 57, 44, 0.12), inset 0 1px 2px rgba(255, 255, 255, 1)",
            }}
          />

          {/* Bottom Platform Step */}
          <div
            className="w-[112%] sm:w-[116%] h-4 sm:h-5 rounded-sm relative -mt-0.5"
            style={{
              background:
                "linear-gradient(180deg, #FFFFFF 0%, #F0F4F2 60%, #E0E8E4 100%)",
              boxShadow:
                "0 8px 18px rgba(24, 57, 44, 0.15), inset 0 1px 2px rgba(255, 255, 255, 1)",
            }}
          />
        </div>
      </div>

      {/* ============================================================== */}
      {/* FLOATING PILL CARD: "Sign in to step inside" & Dots            */}
      {/* (Pixel-perfect match to newly attached reference image)        */}
      {/* ============================================================== */}
      <div className="mt-6 z-20">
        <div className="bg-white/95 backdrop-blur-md border border-[#E3ECE6] rounded-2xl px-6 py-2.5 shadow-[0_8px_20px_rgba(24,57,44,0.08)] flex flex-col items-center gap-1.5">
          <span className="text-xs font-semibold text-[#18392C] tracking-tight">
            Sign in to step inside
          </span>

          {/* Carousel / Progress Dots */}
          <div className="flex items-center gap-2 pt-0.5">
            <motion.div
              className="w-2.5 h-2.5 rounded-full bg-[#087C48]"
              animate={{
                scale: isDoorOpen ? [1, 1.25, 1] : 1,
              }}
              transition={{ repeat: Infinity, duration: 2 }}
            />
            <div className="w-2 h-2 rounded-full bg-[#A4DBC0]" />
            <div className="w-2 h-2 rounded-full bg-[#D4E7DC]" />
          </div>
        </div>
      </div>
    </div>
  );
};
