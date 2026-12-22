/**
 * Safe, Reversible Job Expiry Maintenance Script.
 * NEVER deletes rows — only marks expired/stale ACTIVE jobs as EXPIRED.
 *
 * Usage:
 *   npx tsx scripts/expire-stale-jobs.ts            (dry run — default)
 *   npx tsx scripts/expire-stale-jobs.ts --apply    (persist EXPIRED status)
 */
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import postgres from "postgres";
import { isJobEffectivelyExpired, getJobLifecycleReason, getJobFreshnessDays } from "../src/lib/jobs-policy";

const shouldApply = process.argv.includes("--apply");

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
  }

  const sql = postgres(process.env.DATABASE_URL, { ssl: "require", max: 1, connect_timeout: 10 });
  const now = new Date();

  const activeJobs = await sql<
    {
      id: number;
      city_id: number | null;
      title: string;
      status: string;
      posted_at: Date;
      expires_at: Date | null;
      last_seen_at: Date | null;
      is_walkin: boolean;
      walkin_date: Date | null;
    }[]
  >`
    SELECT id, city_id, title, status, posted_at, expires_at, last_seen_at, is_walkin, walkin_date
    FROM jobs
    WHERE status = 'ACTIVE'
    ORDER BY id
  `;

  const toExpire = activeJobs.filter((j) =>
    isJobEffectivelyExpired(
      {
        status: j.status,
        expiresAt: j.expires_at,
        postedAt: j.posted_at,
        lastSeenAt: j.last_seen_at,
        isWalkin: j.is_walkin,
        walkinDate: j.walkin_date,
      },
      now
    )
  );

  console.log(`Freshness policy: ${getJobFreshnessDays()} days`);
  console.log(`Mode: ${shouldApply ? "APPLY (updating status -> EXPIRED)" : "DRY-RUN (no changes made)"}`);
  console.log(`Jobs to transition: ${toExpire.length} / ${activeJobs.length}`);

  for (const j of toExpire) {
    const reason = getJobLifecycleReason(
      {
        status: j.status,
        expiresAt: j.expires_at,
        postedAt: j.posted_at,
        lastSeenAt: j.last_seen_at,
        isWalkin: j.is_walkin,
        walkinDate: j.walkin_date,
      },
      now
    );
    console.log(`  #${j.id}: ${j.title} [${reason}]`);
  }

  if (shouldApply && toExpire.length > 0) {
    const ids = toExpire.map((j) => j.id);
    await sql`
      UPDATE jobs
      SET status = 'EXPIRED', updated_at = NOW()
      WHERE id = ANY(${ids})
    `;
    console.log(`\nUpdated ${ids.length} jobs to EXPIRED.`);
    console.log(`Rollback SQL: UPDATE jobs SET status = 'ACTIVE' WHERE id IN (${ids.join(", ")});`);
  }

  await sql.end();
}

main().catch((err) => {
  console.error("EXPIRE_SCRIPT_ERROR:", err.message);
  process.exit(1);
});

