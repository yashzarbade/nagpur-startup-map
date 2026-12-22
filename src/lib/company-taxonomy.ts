/**
 * Canonical company classification, verification transparency, and
 * duplicate detection helpers.
 *
 * Non-destructive: maps existing DB company_type and verification_source values
 * without deleting or merging records automatically.
 */

export const CANONICAL_COMPANY_CATEGORIES = [
  "Startup",
  "IT Company",
  "Enterprise",
  "Government/Ecosystem Organisation",
  "Incubator/Accelerator",
  "Technology Community",
] as const;

export type CanonicalCompanyCategory = (typeof CANONICAL_COMPANY_CATEGORIES)[number];

export type DisplayVerificationState =
  | "Verified"
  | "Claimed"
  | "Community Submitted"
  | "Pending Verification";

/**
 * Known generic/unverified sources that should NOT be displayed as independently "Verified".
 */
const NON_EVIDENCE_SOURCES = new Set([
  "",
  "csv import",
  "bulk import",
  "import",
  "seed",
  "unknown",
  "n/a",
  "none",
]);

/**
 * Map raw DB company_type strings into canonical ecosystem categories for display & filtering.
 */
export function normalizeCompanyCategory(
  rawType?: string | null,
  companyName?: string | null
): CanonicalCompanyCategory {
  const nameLower = (companyName || "").toLowerCase();
  const typeLower = (rawType || "").toLowerCase().trim();

  // Catch well-known ecosystem/govt bodies that may have been imported as "Startup"
  if (
    typeLower.includes("gov") ||
    typeLower.includes("ecosystem") ||
    /\b(stpi|map_it|mapit|mp startup centre|startup center|startup centre)\b/i.test(nameLower)
  ) {
    return "Government/Ecosystem Organisation";
  }

  if (
    typeLower.includes("incubator") ||
    typeLower.includes("accelerator") ||
    /\b(incubator|accelerator|aic-|b-nest|infed)\b/i.test(nameLower)
  ) {
    return "Incubator/Accelerator";
  }

  if (
    typeLower.includes("community") ||
    typeLower.includes("forum") ||
    typeLower.includes("network")
  ) {
    return "Technology Community";
  }

  if (
    typeLower.includes("enterprise") ||
    typeLower.includes("mnc")
  ) {
    return "Enterprise";
  }

  if (
    typeLower.includes("it services") ||
    typeLower.includes("it company") ||
    typeLower.includes("product company") ||
    typeLower.includes("tech company") ||
    typeLower.includes("it/ites") ||
    typeLower.includes("software")
  ) {
    return "IT Company";
  }

  return "Startup";
}

/**
 * Returns raw DB company_type values that correspond to a canonical category.
 */
export function getRawTypesForCanonicalCategory(category: string): string[] {
  switch (category) {
    case "IT Company":
      return ["IT Company", "IT Services", "Product Company", "Tech Company", "IT/ITES"];
    case "Enterprise":
      return ["Enterprise", "Enterprise Tech", "Tech Company / Enterprise"];
    case "Government/Ecosystem Organisation":
      return ["Government", "Government/Ecosystem Organisation", "Ecosystem"];
    case "Incubator/Accelerator":
      return ["Incubator", "Accelerator", "Incubator/Accelerator"];
    case "Technology Community":
      return ["Technology Community", "Community"];
    case "Startup":
      return ["Startup"];
    default:
      return [category];
  }
}

/**
 * Check whether a verificationSource string represents genuine supporting evidence
 * (e.g., official website URL, admin review note, claim approval) rather than an unverified import.
 */
export function hasVerificationEvidence(source?: string | null): boolean {
  if (!source) return false;
  const trimmed = source.trim().toLowerCase();
  if (NON_EVIDENCE_SOURCES.has(trimmed)) return false;
  return trimmed.length >= 4;
}

/**
 * Derive an honest, transparent verification state from database columns.
 * Never claims a business is "Verified" without supporting evidence.
 */
export function getDisplayVerificationState(company: {
  verificationStatus?: string | null;
  verificationSource?: string | null;
  claimed?: boolean | null;
}): DisplayVerificationState {
  if (company.claimed || company.verificationStatus === "CLAIMED") {
    return "Claimed";
  }

  if (company.verificationStatus === "VERIFIED") {
    if (hasVerificationEvidence(company.verificationSource)) {
      return "Verified";
    }
    return "Pending Verification";
  }

  if (company.verificationStatus === "PENDING") {
    return "Pending Verification";
  }

  return "Community Submitted";
}

/**
 * Normalize a company name aggressively for duplicate candidate detection (NOT auto-merging).
 */
export function normalizeDuplicateKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(india|pvt|private|ltd|limited|llp|inc|corp|technologies|technology|tech|solutions|solution|software|services|service|systems|system|subscriptions|opc)\b/g, " ")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

/**
 * Extract normalized bare hostname from a URL (for duplicate detection).
 */
export function extractNormalizedDomain(url?: string | null): string | null {
  if (!url) return null;
  try {
    const withProto = url.startsWith("http") ? url : `https://${url}`;
    const host = new URL(withProto).hostname.toLowerCase().replace(/^www\./, "");
    return host || null;
  } catch {
    return null;
  }
}

export interface DuplicateCandidate {
  reason: "similar_name" | "same_domain";
  scope: "same_city" | "cross_city_branch";
  a: { id: number; name: string; slug: string; cityId: number | null; websiteUrl?: string | null };
  b: { id: number; name: string; slug: string; cityId: number | null; websiteUrl?: string | null };
}

/**
 * Identify potential duplicate company records for admin review.
 * Distinguishes same-city duplicates from regional offices across different cities.
 * Never merges or deletes records automatically.
 */
export function findPotentialDuplicateCompanies(
  list: Array<{
    id: number;
    name: string;
    slug: string;
    cityId: number | null;
    websiteUrl?: string | null;
  }>
): DuplicateCandidate[] {
  const candidates: DuplicateCandidate[] = [];
  const seenPairs = new Set<string>();

  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    const keyA = normalizeDuplicateKey(a.name);
    const domainA = extractNormalizedDomain(a.websiteUrl);

    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      const pairKey = a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`;
      if (seenPairs.has(pairKey)) continue;

      const keyB = normalizeDuplicateKey(b.name);
      const domainB = extractNormalizedDomain(b.websiteUrl);

      let reason: DuplicateCandidate["reason"] | null = null;
      if (keyA.length >= 4 && keyA === keyB) {
        reason = "similar_name";
      } else if (domainA && domainB && domainA === domainB) {
        reason = "same_domain";
      }

      if (reason) {
        seenPairs.add(pairKey);
        const scope: DuplicateCandidate["scope"] =
          a.cityId && b.cityId && a.cityId !== b.cityId
            ? "cross_city_branch"
            : "same_city";

        candidates.push({
          reason,
          scope,
          a: { id: a.id, name: a.name, slug: a.slug, cityId: a.cityId, websiteUrl: a.websiteUrl },
          b: { id: b.id, name: b.name, slug: b.slug, cityId: b.cityId, websiteUrl: b.websiteUrl },
        });
      }
    }
  }

  return candidates.sort((x, y) => {
    if (x.scope !== y.scope) return x.scope === "same_city" ? -1 : 1;
    return x.a.name.localeCompare(y.a.name);
  });
}

