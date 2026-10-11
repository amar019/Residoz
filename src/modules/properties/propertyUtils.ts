/**
 * Utility functions for Property Management data normalization and display.
 */

/**
 * Safely normalizes and sanitizes list fields (e.g. amenities, rules)
 * regardless of whether the backend stored them as:
 * - A clean array of strings: ["WiFi", "AC"]
 * - An array containing stringified JSON: ['["WiFi", "AC"]', "Laundry"]
 * - A single stringified JSON string: '["WiFi", "AC"]'
 * - A comma-separated string: "WiFi, AC, Laundry"
 */
export function sanitizeStringList(rawInput: unknown): string[] {
  if (!rawInput) return [];

  let candidates: unknown[] = [];

  if (Array.isArray(rawInput)) {
    candidates = rawInput;
  } else if (typeof rawInput === "string") {
    const trimmed = rawInput.trim();
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          candidates = parsed;
        } else {
          candidates = [trimmed];
        }
      } catch {
        candidates = trimmed.replace(/^\[|\]$/g, "").split(",");
      }
    } else {
      candidates = trimmed.split(",");
    }
  }

  const result: string[] = [];

  for (const item of candidates) {
    if (typeof item === "string") {
      const trimmed = item.trim();
      if (!trimmed) continue;

      // Handle nested JSON-stringified arrays e.g. '["WiFi","AC"]'
      if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
        try {
          const parsedInner = JSON.parse(trimmed);
          if (Array.isArray(parsedInner)) {
            for (const sub of parsedInner) {
              if (typeof sub === "string" && sub.trim()) {
                const cleanSub = sub.trim().replace(/^["']|["']$/g, "").trim();
                if (cleanSub) result.push(cleanSub);
              }
            }
            continue;
          }
        } catch {
          // If JSON parse fails, split by comma and strip quotes
          const rawSplits = trimmed.replace(/^\[|\]$/g, "").split(",");
          for (const s of rawSplits) {
            const cleanSplit = s.trim().replace(/^["']|["']$/g, "").trim();
            if (cleanSplit) result.push(cleanSplit);
          }
          continue;
        }
      }

      const cleanItem = trimmed.replace(/^["']|["']$/g, "").trim();
      if (cleanItem) {
        result.push(cleanItem);
      }
    } else if (typeof item === "number" || typeof item === "boolean") {
      result.push(String(item));
    }
  }

  // Deduplicate items while preserving original ordering
  return Array.from(new Set(result));
}

/**
 * Formats a multi-line or partial property address into a clean single string.
 */
export function formatPropertyAddress(address?: {
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}): string {
  if (!address) return "";
  return [address.street, address.city, address.state, address.zipCode]
    .filter(Boolean)
    .map((s) => s?.trim())
    .filter(Boolean)
    .join(", ");
}
