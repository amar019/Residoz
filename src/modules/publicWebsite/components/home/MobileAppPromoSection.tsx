import React from "react";
import { showToastInfo } from "../../../../lib/sweetalert";

// Replace with live Google Play listing URL once published
const PLAY_STORE_URL = "";

const QR_SIZE = 25;

const isFinderCell = (r: number, c: number, top: number, left: number): boolean => {
  const dr = r - top;
  const dc = c - left;
  if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return false;
  if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
  return dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
};

const isReservedZone = (r: number, c: number): boolean => {
  if (r <= 7 && c <= 7) return true;
  if (r <= 7 && c >= QR_SIZE - 8) return true;
  if (r >= QR_SIZE - 8 && c <= 7) return true;
  if (r === 6 || c === 6) return true;
  if (r >= 16 && r <= 20 && c >= 16 && c <= 20) return true;
  return false;
};

const isAlignmentCell = (r: number, c: number): boolean => {
  const dr = r - 16;
  const dc = c - 16;
  if (dr < 0 || dr > 4 || dc < 0 || dc > 4) return false;
  if (dr === 0 || dr === 4 || dc === 0 || dc === 4) return true;
  return dr === 2 && dc === 2;
};

// Deterministic pseudo-random matrix for visual QR placeholder
const QR_MODULES: boolean[][] = Array.from({ length: QR_SIZE }, (_, r) =>
  Array.from({ length: QR_SIZE }, (_, c) => {
    if (
      isFinderCell(r, c, 0, 0) ||
      isFinderCell(r, c, 0, QR_SIZE - 7) ||
      isFinderCell(r, c, QR_SIZE - 7, 0)
    ) {
      return true;
    }
    if (isAlignmentCell(r, c)) {
      return true;
    }
    if (isReservedZone(r, c)) {
      if ((r === 6 && c >= 8 && c <= QR_SIZE - 9) || (c === 6 && r >= 8 && r <= QR_SIZE - 9)) {
        return (r + c) % 2 === 0;
      }
      return false;
    }
    const seed = (r * 31 + c * 17 + r * c * 7 + 13) % 11;
    return seed === 0 || seed === 2 || seed === 4 || seed === 7 || seed === 9;
  }),
);

// Organic puffy cloud-wave SVG path (rising upward from bottom baseline)
const CLOUD_WAVE_PATH =
  "M 0 52 A 46 28 0 0 1 82 42 A 52 34 0 0 1 174 36 A 44 26 0 0 1 250 48 A 56 36 0 0 1 350 34 A 48 28 0 0 1 434 44 A 54 34 0 0 1 530 38 A 46 26 0 0 1 610 50 A 58 38 0 0 1 714 34 A 46 28 0 0 1 796 44 A 52 34 0 0 1 890 36 A 44 26 0 0 1 966 48 A 56 36 0 0 1 1068 32 A 48 28 0 0 1 1152 44 A 54 34 0 0 1 1248 36 A 46 28 0 0 1 1330 46 A 58 34 0 0 1 1440 42 L 1440 84 L 0 84 Z";

export const MobileAppPromoSection: React.FC = () => {
  const handlePlayStoreClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!PLAY_STORE_URL) {
      e.preventDefault();
      showToastInfo("Residoz mobile app is coming soon on Google Play!");
    }
  };

  return (
    <section
      aria-label="Download Residoz Mobile App"
      className="relative w-full bg-[#DCF5E6] overflow-hidden"
    >
      {/* Top Cloud-Wave Divider: White section above transitioning into Mint (#DCF5E6) */}
      <div className="w-full bg-white leading-none pointer-events-none select-none -mt-px" aria-hidden="true">
        <svg
          viewBox="0 0 1440 84"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-5 sm:h-7 md:h-8 block"
          preserveAspectRatio="none"
        >
          <path d={CLOUD_WAVE_PATH} fill="#DCF5E6" />
        </svg>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 md:gap-10">
          {/* Left: Download Pill, Headline, Subtitle & Play Store CTA */}
          <div className="text-center md:text-left max-w-xl">

            <h2 className="text-xl sm:text-2xl font-black text-[#17251D] tracking-tight font-display leading-tight">
              Download Residoz – Smarter Living &amp; PG Stays
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-[#355243] font-medium leading-relaxed">
              Download our mobile app now to discover verified PGs, track monthly rent,
              and manage your stay anytime, anywhere.
            </p>

            {/* Play Store Button */}
            <div className="mt-4 flex flex-col sm:flex-row items-center justify-center md:justify-start gap-3">
              <a
                href={PLAY_STORE_URL || "#"}
                target={PLAY_STORE_URL ? "_blank" : undefined}
                rel={PLAY_STORE_URL ? "noopener noreferrer" : undefined}
                onClick={handlePlayStoreClick}
                className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white shadow-sm hover:shadow-md transition-all cursor-pointer select-none"
                aria-label="Get Residoz on Google Play"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-6 h-6 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    fill="#34A853"
                    d="M3.6 2.3C3.2 2.7 3 3.3 3 4.1v15.8c0 .8.2 1.4.6 1.8l.1.1 8.8-8.8v-.2L3.7 2.2l-.1.1z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M15.4 15.9l-2.9-2.9v-.2l2.9-2.9.1.1 3.5 2c1 .6 1 1.5 0 2l-3.5 2-.1-.1z"
                  />
                  <path
                    fill="#EA4335"
                    d="M15.5 15.8L12.5 12.8 3.6 21.7c.3.3.9.4 1.6 0l10.3-5.9z"
                  />
                  <path
                    fill="#4285F4"
                    d="M15.5 8.2L5.2 2.3C4.5 1.9 3.9 2 3.6 2.3l8.9 8.9 3-3z"
                  />
                </svg>

                <div className="flex flex-col text-left leading-none">
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-300">
                    Available on
                  </span>
                  <span className="text-[15px] font-bold tracking-tight text-white mt-0.5">
                    Google Play
                  </span>
                </div>
              </a>
            </div>
          </div>

          {/* Right: Scan QR Code Card (No mobile device image) */}
          <div className="flex flex-col items-center shrink-0">
            <span className="text-[11px] font-semibold text-[#28513D] mb-2 tracking-wide">
              Scan QR Code
            </span>
            <div className="p-2.5 rounded-2xl bg-white border border-white shadow-[0_10px_24px_rgba(25,56,42,0.10)]">
              <svg
                viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`}
                className="w-24 h-24 sm:w-[96px] sm:h-[96px] block"
                role="img"
                aria-label="QR code to download Residoz mobile app"
                shapeRendering="crispEdges"
              >
                <rect width={QR_SIZE} height={QR_SIZE} fill="#FFFFFF" />
                {QR_MODULES.map((row, r) =>
                  row.map((filled, c) =>
                    filled ? (
                      <rect
                        key={`${r}-${c}`}
                        x={c}
                        y={r}
                        width={1}
                        height={1}
                        fill="#111827"
                      />
                    ) : null,
                  ),
                )}
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Cloud-Wave Divider: Seamlessly transitions into PublicFooter (#19382A) */}
      <div className="w-full leading-none pointer-events-none select-none -mb-px" aria-hidden="true">
        <svg
          viewBox="0 0 1440 84"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-7 sm:h-9 md:h-11 block"
          preserveAspectRatio="none"
        >
          <path d={CLOUD_WAVE_PATH} fill="#19382A" />
        </svg>
      </div>
    </section>
  );
};

export default MobileAppPromoSection;
