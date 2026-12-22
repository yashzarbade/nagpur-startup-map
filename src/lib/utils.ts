import { cn } from "cn";

export { cn };

/**
 * Generate a URL-friendly slug from a string
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Format a number with Indian numbering system
 */
export function formatIndianNumber(num: number): string {
  if (num >= 10000000) return `${(num / 10000000).toFixed(1)}Cr`;
  if (num >= 100000) return `${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toLocaleString("en-IN");
}

/**
 * Sanitize search query string from URL params.
 * Treats empty strings and literal boolean flags ("true"/"false") as no search term.
 */
export function sanitizeSearchQuery(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const lower = trimmed.toLowerCase();
  if (lower === "true" || lower === "false" || lower === "null" || lower === "undefined") {
    return undefined;
  }
  return trimmed.slice(0, 120);
}

/**
 * Validate that a URL is an http/https external URL.
 */
export function isValidHttpUrl(url?: string | null): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Canonical salary formatter shared across job cards, detail pages, and APIs.
 * - Never displays ₹0 or misleading figures when missing/ambiguous.
 * - Preserves currency without guessing exchange conversions.
 * - Avoids mislabeling stipends / small values (< ₹1L) as LPA.
 */
export function formatSalary(
  min?: number | null,
  max?: number | null,
  currency = "INR",
  options?: { period?: "YEAR" | "MONTH" | "HOUR" | null; employmentType?: string | null }
): string {
  const validMin = typeof min === "number" && Number.isFinite(min) && min > 0 ? min : null;
  const validMax = typeof max === "number" && Number.isFinite(max) && max > 0 ? max : null;

  if (validMin === null && validMax === null) return "Not Disclosed";

  // Normalize reversed bounds safely without inventing numbers
  const lo = validMin !== null && validMax !== null ? Math.min(validMin, validMax) : validMin;
  const hi = validMin !== null && validMax !== null ? Math.max(validMin, validMax) : validMax;

  const cur = (currency || "INR").toUpperCase();

  // For INR values >= 1,00,000, format consistently in Lakhs/Crores without rounding ambiguity
  const formatInrAnnual = (n: number) => {
    const lakhs = n / 100000;
    const formatted = Number.isInteger(lakhs) ? lakhs.toString() : lakhs.toFixed(1).replace(/\.0$/, "");
    return `₹${formatted}L`;
  };

  const formatSingle = (n: number) => {
    if (cur === "INR") {
      if (n >= 100000 && options?.period !== "MONTH" && options?.period !== "HOUR") {
        return formatInrAnnual(n);
      }
      return `₹${n.toLocaleString("en-IN")}`;
    }
    return `${cur} ${n.toLocaleString("en-US")}`;
  };

  const periodSuffix = (() => {
    if (options?.period === "YEAR") return " / yr";
    if (options?.period === "MONTH") return " / mo";
    if (options?.period === "HOUR") return " / hr";
    // When period is not stored explicitly: only label "/ yr" for clearly annual INR salaries (>= 1L, non-internship)
    if (
      cur === "INR" &&
      (lo ?? hi ?? 0) >= 100000 &&
      options?.employmentType !== "INTERNSHIP"
    ) {
      return " / yr";
    }
    return "";
  })();

  if (lo !== null && hi !== null && lo !== hi) {
    return `${formatSingle(lo)} – ${formatSingle(hi)}${periodSuffix}`;
  }
  if (lo !== null && hi !== null && lo === hi) {
    return `${formatSingle(lo)}${periodSuffix}`;
  }
  if (lo !== null) {
    return `${formatSingle(lo)}+${periodSuffix}`;
  }
  return `Up to ${formatSingle(hi!)}${periodSuffix}`;
}

/**
 * Format experience range
 */
export function formatExperience(min?: number | null, max?: number | null): string {
  if (min === 0 && !max) return "Fresher";
  if (min === 0 && max) return `0–${max} years`;
  if (min && max) return `${min}–${max} years`;
  if (min) return `${min}+ years`;
  if (max) return `Up to ${max} years`;
  return "Any experience";
}

/**
 * Get relative time string (e.g., "Posted 2 days ago", "Posted today")
 */
export function getRelativeTime(date: Date | string): string {
  const now = new Date();
  const d = new Date(date);
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Posted today";
  if (diffDays === 1) return "Posted yesterday";
  if (diffDays < 7) return `Posted ${diffDays} days ago`;
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `Posted ${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;
  }
  if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return `Posted ${months} ${months === 1 ? "month" : "months"} ago`;
  }
  return `Posted over a year ago`;
}

/**
 * Get freshness level for job badges
 */
export function getFreshnessLevel(date: Date | string): "new" | "recent" | "aging" | "old" {
  const d = new Date(date);
  const diffDays = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 1) return "new";
  if (diffDays <= 7) return "recent";
  if (diffDays <= 14) return "aging";
  return "old";
}

/**
 * Format a date for display
 */
export function formatDate(date: Date | string, options?: Intl.DateTimeFormatOptions): string {
  const d = new Date(date);
  return d.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    ...options,
  });
}

/**
 * Format a date for short display (e.g., "Sep 2026")
 */
export function formatDateShort(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString("en-IN", { year: "numeric", month: "short" });
}

/**
 * Truncate text with ellipsis
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + "…";
}

/**
 * Extract domain from URL
 */
export function extractDomain(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname.replace("www.", "");
  } catch {
    return url;
  }
}

/**
 * Normalize a company name for duplicate detection
 */
export function normalizeCompanyName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\b(pvt|private|ltd|limited|inc|llp|llc|technologies|tech|solutions|software)\b\.?/g, "")
    .replace(/[^\w]/g, "")
    .trim();
}

/**
 * Check if a job is expired
 */
export function isJobExpired(expiresAt: Date | string | null, postedAt: Date | string): boolean {
  if (expiresAt) return new Date(expiresAt) < new Date();
  const posted = new Date(postedAt);
  posted.setDate(posted.getDate() + 30);
  return posted < new Date();
}

// ─── URL generators ─────────────────────────────────────────────────

export const companyUrl = (slug: string, citySlug: string = "nagpur") => `/${citySlug}/company/${slug}`;
export const jobUrl = (slug: string, citySlug: string = "nagpur") => `/${citySlug}/job/${slug}`;
export const eventUrl = (slug: string, citySlug: string = "nagpur") => `/${citySlug}/event/${slug}`;
export const founderUrl = (slug: string, citySlug: string = "nagpur") => `/${citySlug}/founder/${slug}`;
export const talentUrl = (slug: string) => `/talent/${slug}`;
export const sectorUrl = (slug: string, citySlug: string = "nagpur") => `/${citySlug}/startups/${slug}`;
export const areaUrl = (slug: string, citySlug: string = "nagpur") => `/${citySlug}/areas/${slug}`;

