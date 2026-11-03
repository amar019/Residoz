export interface UniqueLocationCity {
  city: string;
  state?: string;
  count?: number;
}

/**
 * Cleanly deduplicates and normalizes city names (case-insensitive).
 * Combines active PG counts if duplicates exist in API response.
 */
export function deduplicateCities(
  popularLocations?: { city: string; state?: string; activePgCount?: number }[],
  rawCities?: string[]
): UniqueLocationCity[] {
  const map = new Map<string, UniqueLocationCity>();

  // 1. Process popularLocations with counts
  if (popularLocations && Array.isArray(popularLocations)) {
    for (const item of popularLocations) {
      if (!item?.city) continue;
      const trimmedCity = item.city.trim();
      const key = trimmedCity.toLowerCase();
      const existing = map.get(key);

      if (existing) {
        if (typeof item.activePgCount === "number") {
          existing.count = (existing.count || 0) + item.activePgCount;
        }
      } else {
        map.set(key, {
          city: trimmedCity,
          state: item.state?.trim(),
          count: item.activePgCount,
        });
      }
    }
  }

  // 2. Process rawCities array
  if (rawCities && Array.isArray(rawCities)) {
    for (const c of rawCities) {
      if (!c) continue;
      const trimmedCity = c.trim();
      const key = trimmedCity.toLowerCase();

      if (!map.has(key)) {
        map.set(key, {
          city: trimmedCity,
          count: undefined,
        });
      }
    }
  }

  return Array.from(map.values());
}

