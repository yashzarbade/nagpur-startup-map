/**
 * Read-only Data Quality & Duplicate Audit Script.
 * Does NOT modify or delete any database records.
 *
 * Usage: npx tsx scripts/audit-data-quality.ts
 */
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import postgres from "postgres";
import {
  findPotentialDuplicateCompanies,
  hasVerificationEvidence,
  normalizeCompanyCategory,
} from "../src/lib/company-taxonomy";
import { isJobEffectivelyExpired, getJobLifecycleReason } from "../src/lib/jobs-policy";
import { isValidHttpUrl } from "../src/lib/utils";

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
  }

  const sql = postgres(process.env.DATABASE_URL, { ssl: "require", max: 1, connect_timeout: 10 });

  const cities = await sql<{ id: number; name: string; slug: string }[]>`
    SELECT id, name, slug FROM cities ORDER BY id
  `;
  const cityName = Object.fromEntries(cities.map((c) => [c.id, c.name]));

  const companies = await sql<
    {
      id: number;
      name: string;
      slug: string;
      city_id: number | null;
      company_type: string | null;
      verification_status: string;
      verification_source: string | null;
      website_url: string | null;
      description_short: string | null;
    }[]
  >`
    SELECT id, name, slug, city_id, company_type, verification_status, verification_source, website_url, description_short
    FROM companies
    ORDER BY city_id, name
  `;

  const jobs = await sql<
    {
      id: number;
      title: string;
      slug: string;
      city_id: number | null;
      status: string;
      posted_at: Date;
      expires_at: Date | null;
      last_seen_at: Date | null;
      is_walkin: boolean;
      walkin_date: Date | null;
      application_url: string | null;
      salary_min: number | null;
      salary_max: number | null;
    }[]
  >`
    SELECT id, title, slug, city_id, status, posted_at, expires_at, last_seen_at, is_walkin, walkin_date, application_url, salary_min, salary_max
    FROM jobs
    WHERE status = 'ACTIVE'
    ORDER BY city_id, posted_at ASC
  `;

  const dupes = findPotentialDuplicateCompanies(
    companies.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      cityId: c.city_id,
      websiteUrl: c.website_url,
    }))
  );

  const sameCityDupes = dupes.filter((d) => d.scope === "same_city");
  const crossCityBranches = dupes.filter((d) => d.scope === "cross_city_branch");

  const misclassified = companies.filter((c) => {
    const canonical = normalizeCompanyCategory(c.company_type, c.name);
    return (
      (canonical === "Government/Ecosystem Organisation" || canonical === "Incubator/Accelerator") &&
      (c.company_type || "").toLowerCase() === "startup"
    );
  });

  const unverifiedMarkedVerified = companies.filter(
    (c) => c.verification_status === "VERIFIED" && !hasVerificationEvidence(c.verification_source)
  );

  const staleJobs = jobs.filter((j) =>
    isJobEffectivelyExpired({
      status: j.status,
      expiresAt: j.expires_at,
      postedAt: j.posted_at,
      lastSeenAt: j.last_seen_at,
      isWalkin: j.is_walkin,
      walkinDate: j.walkin_date,
    })
  );

  const invalidJobUrls = jobs.filter(
    (j) => j.application_url && !isValidHttpUrl(j.application_url)
  );

  console.log("=== CENTRAL INDIA TECH — DATA QUALITY AUDIT (READ-ONLY) ===");
  console.log(`Total companies scanned: ${companies.length}`);
  console.log(`Same-city potential duplicates (review required): ${sameCityDupes.length}`);
  for (const d of sameCityDupes) {
    console.log(
      `  [${cityName[d.a.cityId ?? 0] || "Unknown"}] #${d.a.id} "${d.a.name}" vs #${d.b.id} "${d.b.name}" (${d.reason})`
    );
  }
  console.log(`Cross-city regional branches (keep separate): ${crossCityBranches.length}`);

  console.log(`\nEcosystem/Incubator orgs currently tagged "Startup": ${misclassified.length}`);
  for (const m of misclassified) {
    console.log(
      `  [${cityName[m.city_id ?? 0] || "Unknown"}] #${m.id} "${m.name}" (raw="${m.company_type}" -> canonical="${normalizeCompanyCategory(m.company_type, m.name)}")`
    );
  }

  console.log(`\nCompanies marked VERIFIED without documented evidence (e.g. CSV Import/null): ${unverifiedMarkedVerified.length}`);
  console.log(`Active jobs failing lifecycle/expiry policy: ${staleJobs.length} / ${jobs.length}`);
  for (const j of staleJobs) {
    const reason = getJobLifecycleReason({
      status: j.status,
      expiresAt: j.expires_at,
      postedAt: j.posted_at,
      lastSeenAt: j.last_seen_at,
      isWalkin: j.is_walkin,
      walkinDate: j.walkin_date,
    });
    console.log(`  [${cityName[j.city_id ?? 0] || "Unknown"}] #${j.id} "${j.title}" (${reason})`);
  }

  console.log(`\nActive jobs with invalid application URLs: ${invalidJobUrls.length}`);
  for (const j of invalidJobUrls) {
    console.log(`  #${j.id} "${j.title}" -> "${j.application_url}"`);
  }

  await sql.end();
}

main().catch((err) => {
  console.error("AUDIT_ERROR:", err.message);
  process.exit(1);
});

