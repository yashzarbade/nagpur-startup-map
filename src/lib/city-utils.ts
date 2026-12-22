/**
 * Pure, browser-safe city slug helpers (NO database imports).
 * Safe to import from both Client Components and Server Components.
 */

export const DEFAULT_CITY_SLUG = "nagpur";

/**
 * Fallback city ID -> slug mapping matching the primary database seed.
 * Always prefer getCitySlugMap() from @/lib/cities when querying on the server.
 */
export const FALLBACK_CITY_ID_TO_SLUG: Record<number, string> = {
  1: "nagpur",
  3: "indore",
  6: "bhopal",
};

/**
 * Resolve a city slug synchronously from an optional explicit slug, cityId,
 * optional DB id->slug map, or location text (never defaulting Bhopal/Indore to Nagpur).
 */
export function resolveCitySlug(params: {
  citySlug?: string | null;
  cityId?: number | null;
  cityIdMap?: Record<number, string>;
  locationHint?: string | null;
}): string {
  if (params.citySlug) {
    const normalized = params.citySlug.toLowerCase().trim();
    if (normalized) return normalized;
  }

  if (params.cityId !== null && params.cityId !== undefined) {
    const mapped = params.cityIdMap?.[params.cityId] ?? FALLBACK_CITY_ID_TO_SLUG[params.cityId];
    if (mapped) return mapped;
  }

  const hint = (params.locationHint || "").toLowerCase();
  if (hint.includes("indore") || hint.includes("pithampur")) return "indore";
  if (hint.includes("bhopal") || hint.includes("mandideep") || hint.includes("govindpura")) return "bhopal";
  if (hint.includes("nagpur") || hint.includes("mihan") || hint.includes("butibori")) return "nagpur";

  return DEFAULT_CITY_SLUG;
}

