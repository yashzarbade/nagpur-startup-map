import { sql, eq, and, gte, isNull, or, type SQL } from "drizzle-orm";
import { jobs } from "@/db/schema";
import { DEFAULT_JOB_EXPIRY_DAYS } from "@/lib/constants";

/**
 * Configurable freshness window (in days) for jobs without an explicit expiresAt date.
 * Can be overridden via JOB_EXPIRY_DAYS environment variable.
 */
export function getJobFreshnessDays(): number {
  const raw = process.env.JOB_EXPIRY_DAYS;
  if (raw) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed > 0 && parsed <= 365) {
      return parsed;
    }
  }
  return DEFAULT_JOB_EXPIRY_DAYS;
}

/**
 * Returns the cutoff Date before which unconfirmed jobs without an explicit expiry
 * are considered stale and excluded from active public listings.
 */
export function getJobFreshnessCutoff(now: Date = new Date()): Date {
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - getJobFreshnessDays());
  return cutoff;
}

/**
 * Start of today (local/UTC midnight) for walk-in expiry checks.
 */
export function getStartOfToday(now: Date = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Determine whether a single job record should be treated as effectively expired/stale.
 * Never deletes records — used consistently across queries, cards, detail pages,
 * sitemaps, and JobPosting structured data.
 */
export function isJobEffectivelyExpired(
  job: {
    status?: string | null;
    expiresAt?: Date | string | null;
    postedAt?: Date | string | null;
    lastSeenAt?: Date | string | null;
    isWalkin?: boolean | null;
    walkinDate?: Date | string | null;
  },
  now: Date = new Date()
): boolean {
  if (job.status && job.status !== "ACTIVE") {
    return true;
  }

  // Walk-in drives expire after their scheduled day ends
  if (job.isWalkin && job.walkinDate) {
    const walkinEnd = new Date(job.walkinDate);
    walkinEnd.setHours(23, 59, 59, 999);
    if (walkinEnd.getTime() < now.getTime()) {
      return true;
    }
  }

  // Respect explicit application deadline / validThrough date
  if (job.expiresAt) {
    const expires = new Date(job.expiresAt);
    if (!Number.isNaN(expires.getTime()) && expires.getTime() < now.getTime()) {
      return true;
    }
    return false;
  }

  // No explicit expiry: apply freshness/reconfirmation policy using lastSeenAt or postedAt
  const referenceRaw = job.lastSeenAt || job.postedAt;
  if (!referenceRaw) return false;

  const referenceDate = new Date(referenceRaw);
  if (Number.isNaN(referenceDate.getTime())) return false;

  return referenceDate.getTime() < getJobFreshnessCutoff(now).getTime();
}

/**
 * Drizzle SQL condition that returns only genuinely active, approved, non-expired,
 * and freshly verified jobs.
 */
export function getActiveJobCondition(now: Date = new Date()): SQL {
  const cutoffIso = getJobFreshnessCutoff(now).toISOString();
  const startOfTodayIso = getStartOfToday(now).toISOString();

  return and(
    eq(jobs.status, "ACTIVE"),
    eq(jobs.moderationStatus, "APPROVED"),
    or(isNull(jobs.expiresAt), gte(jobs.expiresAt, now)),
    // Freshness policy when expiresAt is not explicitly set
    or(
      sql`${jobs.expiresAt} IS NOT NULL`,
      sql`COALESCE(${jobs.lastSeenAt}, ${jobs.postedAt}) >= ${cutoffIso}::timestamp`
    ),
    // Exclude passed walk-ins
    sql`(${jobs.isWalkin} = false OR ${jobs.walkinDate} IS NULL OR ${jobs.walkinDate} >= ${startOfTodayIso}::timestamp)`
  )!;
}

/**
 * Explain why a job is unavailable for display/review UI.
 */
export function getJobLifecycleReason(
  job: {
    status?: string | null;
    expiresAt?: Date | string | null;
    postedAt?: Date | string | null;
    lastSeenAt?: Date | string | null;
    isWalkin?: boolean | null;
    walkinDate?: Date | string | null;
  },
  now: Date = new Date()
): "active" | "closed" | "deadline_passed" | "walkin_passed" | "stale_unconfirmed" {
  if (job.status && job.status !== "ACTIVE") return "closed";
  if (job.isWalkin && job.walkinDate) {
    const walkinEnd = new Date(job.walkinDate);
    walkinEnd.setHours(23, 59, 59, 999);
    if (walkinEnd.getTime() < now.getTime()) return "walkin_passed";
  }
  if (job.expiresAt) {
    const expires = new Date(job.expiresAt);
    if (!Number.isNaN(expires.getTime()) && expires.getTime() < now.getTime()) {
      return "deadline_passed";
    }
    return "active";
  }
  const ref = job.lastSeenAt || job.postedAt;
  if (ref) {
    const refDate = new Date(ref);
    if (!Number.isNaN(refDate.getTime()) && refDate.getTime() < getJobFreshnessCutoff(now).getTime()) {
      return "stale_unconfirmed";
    }
  }
  return "active";
}

