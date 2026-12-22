import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ArrowLeft, Building2, Briefcase, ShieldAlert } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/db";
import { companies, jobs, cities } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import {
  findPotentialDuplicateCompanies,
  hasVerificationEvidence,
  normalizeCompanyCategory,
} from "@/lib/company-taxonomy";
import { isJobEffectivelyExpired, getJobLifecycleReason } from "@/lib/jobs-policy";
import { isValidHttpUrl } from "@/lib/utils";
import { resolveCitySlug } from "@/lib/cities";

export const metadata: Metadata = {
  title: "Data Quality & Duplicate Review | Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminDataQualityPage() {
  // Strictly protected — redirects/blocks non-admin access
  await requireAdmin();

  const [dbCities, dbCompanies, dbActiveJobs] = await Promise.all([
    db.select().from(cities).orderBy(asc(cities.id)),
    db.select().from(companies).orderBy(asc(companies.cityId), asc(companies.name)),
    db.select().from(jobs).where(eq(jobs.status, "ACTIVE")).orderBy(asc(jobs.cityId), asc(jobs.postedAt)),
  ]);

  const cityMap = Object.fromEntries(dbCities.map((c) => [c.id, c.name]));
  const citySlugMap = Object.fromEntries(dbCities.map((c) => [c.id, c.slug]));

  const duplicates = findPotentialDuplicateCompanies(
    dbCompanies.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      cityId: c.cityId,
      websiteUrl: c.websiteUrl,
    }))
  );

  const sameCityDupes = duplicates.filter((d) => d.scope === "same_city");
  const crossCityBranches = duplicates.filter((d) => d.scope === "cross_city_branch");

  const misclassified = dbCompanies.filter((c) => {
    const canonical = normalizeCompanyCategory(c.companyType, c.name);
    return (
      (canonical === "Government/Ecosystem Organisation" || canonical === "Incubator/Accelerator") &&
      (c.companyType || "").toLowerCase() === "startup"
    );
  });

  const unverifiedMarkedVerified = dbCompanies.filter(
    (c) => c.verificationStatus === "VERIFIED" && !hasVerificationEvidence(c.verificationSource)
  );

  const staleJobs = dbActiveJobs.filter((j) =>
    isJobEffectivelyExpired({
      status: j.status,
      expiresAt: j.expiresAt,
      postedAt: j.postedAt,
      lastSeenAt: j.lastSeenAt,
      isWalkin: j.isWalkin,
      walkinDate: j.walkinDate,
    })
  );

  const invalidJobUrls = dbActiveJobs.filter(
    (j) => j.applicationUrl && !isValidHttpUrl(j.applicationUrl)
  );

  return (
    <div className="container-page py-8 max-w-5xl mx-auto space-y-8">
      <div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin Console
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Data Quality &amp; Duplicate Review</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Read-only audit report. No records are automatically merged or deleted.
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border bg-card p-4">
          <div className="text-xs text-muted-foreground">Same-City Duplicates</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{sameCityDupes.length}</div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="text-xs text-muted-foreground">Misclassified Orgs</div>
          <div className="text-2xl font-bold text-orange-600 mt-1">{misclassified.length}</div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="text-xs text-muted-foreground">Verified Without Evidence</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">{unverifiedMarkedVerified.length}</div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="text-xs text-muted-foreground">Stale Active Jobs</div>
          <div className="text-2xl font-bold text-red-600 mt-1">{staleJobs.length}</div>
        </div>
      </div>

      {/* Same-city duplicate candidates */}
      <section className="rounded-2xl border bg-card p-6 space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          Potential Same-City Duplicate Companies ({sameCityDupes.length})
        </h2>
        {sameCityDupes.length === 0 ? (
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" /> No same-city duplicate candidates found.
          </p>
        ) : (
          <div className="space-y-2 text-sm">
            {sameCityDupes.map((d) => {
              const slugCity = resolveCitySlug({ cityId: d.a.cityId, cityIdMap: citySlugMap });
              return (
                <div
                  key={`${d.a.id}-${d.b.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border bg-muted/20"
                >
                  <div>
                    <span className="text-xs font-semibold text-muted-foreground mr-2">
                      [{cityMap[d.a.cityId ?? 0] || "Unknown"}]
                    </span>
                    <Link href={`/${slugCity}/company/${d.a.slug}`} className="font-semibold hover:underline">
                      {d.a.name}
                    </Link>
                    <span className="text-muted-foreground mx-2">vs</span>
                    <Link href={`/${slugCity}/company/${d.b.slug}`} className="font-semibold hover:underline">
                      {d.b.name}
                    </Link>
                  </div>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400">
                    {d.reason === "same_domain" ? "Same Website Domain" : "Similar Name"}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          {crossCityBranches.length} cross-city regional office pair(s) (e.g., Infosys Nagpur vs Indore) are intentionally kept separate.
        </p>
      </section>

      {/* Misclassified ecosystem orgs */}
      <section className="rounded-2xl border bg-card p-6 space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Building2 className="h-5 w-5 text-orange-500" />
          Ecosystem / Incubator Orgs Tagged as &ldquo;Startup&rdquo; ({misclassified.length})
        </h2>
        {misclassified.length === 0 ? (
          <p className="text-sm text-muted-foreground">None detected.</p>
        ) : (
          <div className="space-y-2 text-sm">
            {misclassified.map((c) => {
              const slugCity = resolveCitySlug({ cityId: c.cityId, cityIdMap: citySlugMap });
              return (
                <div
                  key={c.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border bg-muted/20"
                >
                  <div>
                    <span className="text-xs font-semibold text-muted-foreground mr-2">
                      [{cityMap[c.cityId ?? 0] || "Unknown"}]
                    </span>
                    <Link href={`/${slugCity}/company/${c.slug}`} className="font-semibold hover:underline">
                      {c.name}
                    </Link>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    DB: <strong className="text-foreground">{c.companyType}</strong> → Display:{" "}
                    <strong className="text-primary">{normalizeCompanyCategory(c.companyType, c.name)}</strong>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Verification transparency summary */}
      <section className="rounded-2xl border bg-card p-6 space-y-3">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-blue-500" />
          Verification Source Audit
        </h2>
        <p className="text-sm text-muted-foreground">
          <strong>{unverifiedMarkedVerified.length}</strong> of {dbCompanies.length} records have{" "}
          <code>verification_status = VERIFIED</code> without a documented evidence source (e.g., <code>CSV Import</code> or empty). These are now displayed honestly as <strong>Pending Verification</strong> on public pages until supporting evidence is added.
        </p>
      </section>

      {/* Stale & invalid jobs */}
      <section className="rounded-2xl border bg-card p-6 space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-red-500" />
          Active Jobs Hidden by Freshness/Expiry Policy ({staleJobs.length})
        </h2>
        {staleJobs.length === 0 ? (
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" /> All active jobs are fresh and valid.
          </p>
        ) : (
          <div className="space-y-2 text-sm max-h-96 overflow-y-auto">
            {staleJobs.map((j) => {
              const reason = getJobLifecycleReason({
                status: j.status,
                expiresAt: j.expiresAt,
                postedAt: j.postedAt,
                lastSeenAt: j.lastSeenAt,
                isWalkin: j.isWalkin,
                walkinDate: j.walkinDate,
              });
              return (
                <div
                  key={j.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border bg-muted/20"
                >
                  <div>
                    <span className="text-xs font-semibold text-muted-foreground mr-2">
                      [{cityMap[j.cityId ?? 0] || "Unknown"}] #{j.id}
                    </span>
                    <span className="font-semibold">{j.title}</span>
                  </div>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-red-500/10 text-red-700 dark:text-red-400">
                    {reason.replace(/_/g, " ")}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        {invalidJobUrls.length > 0 && (
          <p className="text-xs text-amber-600">
            {invalidJobUrls.length} active job(s) have invalid application URLs and have been flagged in the UI.
          </p>
        )}
      </section>
    </div>
  );
}

