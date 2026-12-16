import { useState, useEffect } from "react";

// Global cache across the app session so canvas processing only runs once
let cachedProcessedLogo: string | null = null;

/**
 * Custom hook to cleanly strip black background from Logo.jpeg for crisp rendering
 * on white, cream, or transparent surfaces.
 */
export function useProcessedLogo(src: string): string {
  const [processedSrc, setProcessedSrc] = useState<string>(cachedProcessedLogo || src);

  useEffect(() => {
    if (cachedProcessedLogo) {
      setProcessedSrc(cachedProcessedLogo);
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src;
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);

        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // Determine black background luminance threshold
          const maxVal = Math.max(r, g, b);
          if (maxVal < 40) {
            data[i + 3] = Math.round((maxVal / 40) * data[i + 3]);
          }
        }

        ctx.putImageData(imgData, 0, 0);
        const dataUrl = canvas.toDataURL("image/png");
        cachedProcessedLogo = dataUrl;
        setProcessedSrc(dataUrl);
      } catch {
        // Fallback to original image if canvas manipulation is blocked
        setProcessedSrc(src);
      }
    };
  }, [src]);

  return processedSrc;
}
