import React, { useState } from "react";
import { createPortal } from "react-dom";
import { X, ChevronLeft, ChevronRight, ExternalLink, Image as ImageIcon } from "lucide-react";

interface EnquiryImageLightboxProps {
  images: string[];
  initialIndex?: number;
  isOpen: boolean;
  onClose: () => void;
}

export const EnquiryImageLightbox: React.FC<EnquiryImageLightboxProps> = ({
  images,
  initialIndex = 0,
  isOpen,
  onClose,
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [hasError, setHasError] = useState(false);

  // Sync index when initialIndex changes
  React.useEffect(() => {
    setCurrentIndex(initialIndex);
    setHasError(false);
  }, [initialIndex, isOpen]);

  if (!isOpen || images.length === 0) return null;

  const currentUrl = images[currentIndex];

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHasError(false);
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHasError(false);
    setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
  };

  return createPortal(
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        backgroundColor: "rgba(15, 23, 42, 0.85)",
        backdropFilter: "blur(6px)",
      }}
      className="flex flex-col items-center justify-center p-4 select-none animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* Top action bar */}
      <div
        className="w-full max-w-4xl flex items-center justify-between pb-3 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-xs">
            Image {currentIndex + 1} of {images.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={currentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            title="Open original image"
          >
            <ExternalLink size={16} />
          </a>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-rose-500/80 text-white transition-colors cursor-pointer"
            title="Close preview"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Main Image Container */}
      <div
        className="relative max-w-4xl max-h-[75vh] w-full flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {images.length > 1 && (
          <button
            onClick={handlePrev}
            className="absolute left-2 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-xs transition shadow-lg z-10 cursor-pointer"
            aria-label="Previous image"
          >
            <ChevronLeft size={22} />
          </button>
        )}

        <div className="rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-black/40 flex items-center justify-center min-w-[280px] min-h-[200px]">
          {hasError ? (
            <div className="flex flex-col items-center justify-center p-8 text-center text-slate-300">
              <ImageIcon size={48} className="text-slate-500 mb-2" />
              <p className="text-sm font-semibold">Image unavailable</p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs break-all">
                The image link could not be loaded.
              </p>
            </div>
          ) : (
            <img
              src={currentUrl}
              alt={`Enquiry attachment ${currentIndex + 1}`}
              className="max-h-[72vh] max-w-full object-contain rounded-xl"
              onError={() => setHasError(true)}
            />
          )}
        </div>

        {images.length > 1 && (
          <button
            onClick={handleNext}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-xs transition shadow-lg z-10 cursor-pointer"
            aria-label="Next image"
          >
            <ChevronRight size={22} />
          </button>
        )}
      </div>

      {/* Bottom Thumbnail Strip (if multiple) */}
      {images.length > 1 && (
        <div
          className="flex items-center gap-2 mt-4 px-3 py-2 rounded-2xl bg-black/40 border border-white/10 backdrop-blur-sm max-w-md overflow-x-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {images.map((img, idx) => (
            <button
              key={idx}
              onClick={() => {
                setHasError(false);
                setCurrentIndex(idx);
              }}
              className={`relative w-12 h-12 rounded-lg overflow-hidden border-2 transition shrink-0 cursor-pointer ${
                idx === currentIndex
                  ? "border-[#285F49] ring-2 ring-[#285F49]/40 scale-105"
                  : "border-white/20 opacity-60 hover:opacity-100"
              }`}
            >
              <img
                src={img}
                alt={`Thumb ${idx + 1}`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = "none";
                }}
              />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body
  );
};

export default EnquiryImageLightbox;
