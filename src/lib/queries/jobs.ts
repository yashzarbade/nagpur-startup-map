import { db } from "@/db";
import { jobs, companies } from "@/db/schema";
import { eq, and, desc, sql, count, gte, ilike } from "drizzle-orm";
import { JOBS_PER_PAGE } from "@/lib/constants";
import { sanitizeSearchQuery } from "@/lib/utils";
import { getActiveJobCondition, isJobEffectivelyExpired } from "@/lib/jobs-policy";
import { JOBS_DATA, COMPANIES_DATA, getJobsForCity, getAllJobs } from "@/lib/data";
import { resolveCitySlug } from "@/lib/cities";
import type { JobFilters } from "@/types";

/**
 * Get jobs with filters, search, sorting, and pagination.
 * Queries PostgreSQL database; gracefully falls back to static data if DB is offline/unconfigured.
 */
export async function getJobs(filters: JobFilters = {}) {
  const {
    search: rawSearch,
    employmentType,
    remoteType,
    department,
    freshness,
    cityId,
    sort = "newest",
    page = 1,
  } = filters;

  const search = sanitizeSearchQuery(rawSearch);

  if (process.env.DATABASE_URL) {
    try {
      const conditions = [getActiveJobCondition()];

      if (cityId) {
        conditions.push(eq(jobs.cityId, cityId));
      }

      if (search) {
        const pattern = `%${search}%`;
        conditions.push(
          sql`(
            ${jobs.title} ILIKE ${pattern}
            OR ${jobs.skills} ILIKE ${pattern}
            OR ${jobs.description} ILIKE ${pattern}
            OR ${jobs.location} ILIKE ${pattern}
            OR ${jobs.department} ILIKE ${pattern}
            OR ${companies.name} ILIKE ${pattern}
          )`
        );
      }
      if (employmentType) {
        conditions.push(eq(jobs.employmentType, employmentType as any));
      }
      if (remoteType) {
        conditions.push(eq(jobs.remoteType, remoteType as any));
      }
      if (department) {
        conditions.push(ilike(jobs.department, department));
      }
      if (freshness) {
        const now = new Date();
        const cutoff = new Date();
        if (freshness === "today") cutoff.setDate(now.getDate() - 1);
        else if (freshness === "week") cutoff.setDate(now.getDate() - 7);
        else if (freshness === "month") cutoff.setDate(now.getDate() - 30);
        conditions.push(gte(jobs.postedAt, cutoff));
      }

      const where = and(...conditions);

      const orderBy = (() => {
        switch (sort) {
          case "salary-high":
            return sql`${jobs.salaryMax} DESC NULLS LAST`;
          case "salary-low":
            return sql`${jobs.salaryMin} ASC NULLS LAST`;
          case "newest":
          default:
            return desc(jobs.postedAt);
        }
      })();

      const offset = (page - 1) * JOBS_PER_PAGE;

      const [data, totalResult] = await Promise.all([
        db
          .select({
            id: jobs.id,
            cityId: jobs.cityId,
            title: jobs.title,
            slug: jobs.slug,
            location: jobs.location,
            remoteType: jobs.remoteType,
            employmentType: jobs.employmentType,
            experienceMin: jobs.experienceMin,
            experienceMax: jobs.experienceMax,
            salaryMin: jobs.salaryMin,
            salaryMax: jobs.salaryMax,
            currency: jobs.currency,
            skills: jobs.skills,
            postedAt: jobs.postedAt,
            expiresAt: jobs.expiresAt,
            lastSeenAt: jobs.lastSeenAt,
            featured: jobs.featured,
            department: jobs.department,
            companyName: companies.name,
            companySlug: companies.slug,
            companyLogo: companies.logoUrl,
            companyCityId: companies.cityId,
          })
          .from(jobs)
          .innerJoin(companies, eq(jobs.companyId, companies.id))
          .where(where)
          .orderBy(desc(jobs.featured), orderBy)
          .limit(JOBS_PER_PAGE)
          .offset(offset),
        db
          .select({ count: count() })
          .from(jobs)
          .innerJoin(companies, eq(jobs.companyId, companies.id))
          .where(where),
      ]);

      const totalCount = totalResult[0]?.count ?? 0;
      return {
        jobs: data,
        total: totalCount,
        page,
        totalPages: Math.ceil(totalCount / JOBS_PER_PAGE),
      };
    } catch {
      // Fall through to fallback
    }
  }

  // Fallback to static data strictly scoped to requested city and active policy
  const baseList = cityId
    ? getJobsForCity(resolveCitySlug({ cityId }))
    : getAllJobs();

  let filtered = baseList.filter((j: any) => !isJobEffectivelyExpired(j));
  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(
      (j: any) =>
        (j.title || "").toLowerCase().includes(q) ||
        (j.skills || "").toLowerCase().includes(q) ||
        (j.companyName || "").toLowerCase().includes(q) ||
        (j.location || "").toLowerCase().includes(q) ||
        (j.department || "").toLowerCase().includes(q)
    );
  }
  if (employmentType) {
    filtered = filtered.filter((j: any) => j.employmentType === employmentType);
  }
  if (remoteType) {
    filtered = filtered.filter((j: any) => j.remoteType === remoteType);
  }
  if (department) {
    filtered = filtered.filter(
      (j: any) => j.department?.toLowerCase() === department.toLowerCase()
    );
  }
  if (freshness) {
    const cutoff = new Date();
    if (freshness === "today") cutoff.setDate(cutoff.getDate() - 1);
    else if (freshness === "week") cutoff.setDate(cutoff.getDate() - 7);
    else if (freshness === "month") cutoff.setDate(cutoff.getDate() - 30);
    filtered = filtered.filter((j: any) => new Date(j.postedAt) >= cutoff);
  }

  if (sort === "salary-high") {
    filtered.sort((a: any, b: any) => (b.salaryMax ?? 0) - (a.salaryMax ?? 0));
  } else if (sort === "salary-low") {
    filtered.sort((a: any, b: any) => (a.salaryMin ?? Number.MAX_SAFE_INTEGER) - (b.salaryMin ?? Number.MAX_SAFE_INTEGER));
  } else {
    filtered.sort(
      (a: any, b: any) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime()
    );
  }

  const offset = (page - 1) * JOBS_PER_PAGE;
  const paginated = filtered.slice(offset, offset + JOBS_PER_PAGE);

  return {
    jobs: paginated.map((j: any) => ({
      ...j,
      postedAt: new Date(j.postedAt),
    })),
    total: filtered.length,
    page,
    totalPages: Math.ceil(filtered.length / JOBS_PER_PAGE),
  };
}

/**
 * Get a single job by slug with company info
 */
export async function getJobBySlug(slug: string) {
  if (process.env.DATABASE_URL) {
    try {
      const [job] = await db
        .select({
          id: jobs.id,
          title: jobs.title,
          slug: jobs.slug,
          description: jobs.description,
          location: jobs.location,
          remoteType: jobs.remoteType,
          employmentType: jobs.employmentType,
          experienceMin: jobs.experienceMin,
          experienceMax: jobs.experienceMax,
          salaryMin: jobs.salaryMin,
          salaryMax: jobs.salaryMax,
          currency: jobs.currency,
          skills: jobs.skills,
          applicationUrl: jobs.applicationUrl,
          sourceUrl: jobs.sourceUrl,
          department: jobs.department,
          postedAt: jobs.postedAt,
          expiresAt: jobs.expiresAt,
          status: jobs.status,
          featured: jobs.featured,
          companyId: companies.id,
          companyName: companies.name,
          companySlug: companies.slug,
          companyLogo: companies.logoUrl,
          companySector: companies.sector,
          companyLocation: companies.locationName,
        })
        .from(jobs)
        .innerJoin(companies, eq(jobs.companyId, companies.id))
        .where(eq(jobs.slug, slug))
        .limit(1);

      if (job) return job;
    } catch {
      // Fall through to fallback
    }
  }

  const found = JOBS_DATA.find((j) => j.slug === slug);
  if (!found) return null;
  const comp = COMPANIES_DATA.find((c) => c.slug === found.companySlug);

  return {
    ...found,
    sourceUrl: found.applicationUrl,
    postedAt: new Date(found.postedAt),
    expiresAt: found.expiresAt ? new Date(found.expiresAt) : null,
    status: "ACTIVE" as const,
    companyId: comp?.id ?? 0,
    companySector: comp?.sector ?? "Technology",
    companyLocation: comp?.locationName ?? "Nagpur",
  };
}

/**
 * Get related jobs (same company or similar title/skills)
 */
export async function getRelatedJobs(
  jobId: number,
  companyId: number,
  limit = 5,
  cityId?: number
) {
  if (process.env.DATABASE_URL) {
    try {
      const conditions = [
        getActiveJobCondition(),
        sql`${jobs.id} != ${jobId}`
      ];
      if (cityId) {
        conditions.push(eq(jobs.cityId, cityId));
      }

      const related = await db
        .select({
          id: jobs.id,
          cityId: jobs.cityId,
          title: jobs.title,
          slug: jobs.slug,
          location: jobs.location,
          employmentType: jobs.employmentType,
          postedAt: jobs.postedAt,
          companyName: companies.name,
          companySlug: companies.slug,
          companyLogo: companies.logoUrl,
        })
        .from(jobs)
        .innerJoin(companies, eq(jobs.companyId, companies.id))
        .where(and(...conditions))
        .orderBy(
          sql`CASE WHEN ${jobs.companyId} = ${companyId} THEN 0 ELSE 1 END`,
          desc(jobs.postedAt)
        )
        .limit(limit);

      return related;
    } catch {
      // Fall through to fallback
    }
  }

  const fallback = cityId ? getJobsForCity(resolveCitySlug({ cityId })) : JOBS_DATA;
  return fallback
    .filter((j: any) => j.id !== jobId && !isJobEffectivelyExpired(j))
    .slice(0, limit)
    .map((j: any) => ({
      id: j.id,
      cityId: j.cityId ?? cityId ?? 1,
      title: j.title,
      slug: j.slug,
      location: j.location,
      employmentType: j.employmentType,
      postedAt: new Date(j.postedAt),
      companyName: j.companyName,
      companySlug: j.companySlug,
      companyLogo: j.companyLogo ?? null,
    }));
}

/**
 * Get latest jobs for homepage / city page
 */
export async function getLatestJobs(limit = 6, cityId?: number) {
  if (process.env.DATABASE_URL) {
    try {
      const conditions = [getActiveJobCondition()];
      if (cityId) {
        conditions.push(eq(jobs.cityId, cityId));
      }

      return await db
        .select({
          id: jobs.id,
          cityId: jobs.cityId,
          title: jobs.title,
          slug: jobs.slug,
          location: jobs.location,
          remoteType: jobs.remoteType,
          employmentType: jobs.employmentType,
          experienceMin: jobs.experienceMin,
          experienceMax: jobs.experienceMax,
          salaryMin: jobs.salaryMin,
          salaryMax: jobs.salaryMax,
          currency: jobs.currency,
          skills: jobs.skills,
          postedAt: jobs.postedAt,
          featured: jobs.featured,
          companyName: companies.name,
          companySlug: companies.slug,
          companyLogo: companies.logoUrl,
        })
        .from(jobs)
        .innerJoin(companies, eq(jobs.companyId, companies.id))
        .where(and(...conditions))
        .orderBy(desc(jobs.featured), desc(jobs.postedAt))
        .limit(limit);
    } catch {
      // Fall through to fallback
    }
  }

  return [];
}

/**
 * Get jobs by company
 */
export async function getJobsByCompany(companyId: number) {
  if (process.env.DATABASE_URL) {
    try {
      return await db
        .select()
        .from(jobs)
        .where(and(eq(jobs.companyId, companyId), getActiveJobCondition()))
        .orderBy(desc(jobs.postedAt));
    } catch {
      // Fall through to fallback
    }
  }

  return [];
}

/**
 * Count active jobs
 */
export async function countActiveJobs(cityId?: number): Promise<number> {
  if (process.env.DATABASE_URL) {
    try {
      const conditions = [getActiveJobCondition()];
      if (cityId) {
        conditions.push(eq(jobs.cityId, cityId));
      }

      const [result] = await db
        .select({ count: count() })
        .from(jobs)
        .where(and(...conditions));
      return result?.count ?? 0;
    } catch {
      // Fall through to fallback
    }
  }

  return 0;
}

/**
 * Get all active job slugs (for sitemap)
 */
export async function getActiveJobSlugs(cityId?: number) {
  if (process.env.DATABASE_URL) {
    try {
      const conditions = [getActiveJobCondition()];
      if (cityId) {
        conditions.push(eq(jobs.cityId, cityId));
      }

      return await db
        .select({
          slug: jobs.slug,
          cityId: jobs.cityId,
          postedAt: jobs.postedAt,
          updatedAt: jobs.updatedAt,
        })
        .from(jobs)
        .where(and(...conditions));
    } catch {
      // Fall through to fallback
    }
  }

  return [];
}

/**
 * Get a job by slug regardless of status (for expired job pages).
 * Returns the job even if expired, so we can show "no longer active" message.
 */
export async function getJobBySlugWithStatus(slug: string) {
  if (process.env.DATABASE_URL) {
    try {
      const [job] = await db
        .select({
          id: jobs.id,
          cityId: jobs.cityId,
          title: jobs.title,
          slug: jobs.slug,
          description: jobs.description,
          location: jobs.location,
          remoteType: jobs.remoteType,
          employmentType: jobs.employmentType,
          experienceMin: jobs.experienceMin,
          experienceMax: jobs.experienceMax,
          salaryMin: jobs.salaryMin,
          salaryMax: jobs.salaryMax,
          currency: jobs.currency,
          skills: jobs.skills,
          applicationUrl: jobs.applicationUrl,
          sourceUrl: jobs.sourceUrl,
          sourceType: jobs.sourceType,
          department: jobs.department,
          postedAt: jobs.postedAt,
          expiresAt: jobs.expiresAt,
          status: jobs.status,
          featured: jobs.featured,
          lastSeenAt: jobs.lastSeenAt,
          updatedAt: jobs.updatedAt,
          isWalkin: jobs.isWalkin,
          walkinDate: jobs.walkinDate,
          walkinVenue: jobs.walkinVenue,
          companyId: companies.id,
          companyCityId: companies.cityId,
          companyName: companies.name,
          companySlug: companies.slug,
          companyLogo: companies.logoUrl,
          companyWebsite: companies.websiteUrl,
          companySector: companies.sector,
          companyLocation: companies.locationName,
        })
        .from(jobs)
        .innerJoin(companies, eq(jobs.companyId, companies.id))
        .where(eq(jobs.slug, slug))
        .limit(1);

      if (job) return job;
    } catch {
      // Fall through to fallback
    }
  }

  const allFallbackJobs = getAllJobs();
  const found = allFallbackJobs.find((j: any) => j.slug === slug);
  if (!found) return null;
  const comp = COMPANIES_DATA.find((c) => c.slug === found.companySlug);

  return {
    ...found,
    cityId: (found as any).cityId || (found.location?.toLowerCase().includes("indore") ? 3 : 1),
    sourceUrl: found.applicationUrl,
    sourceType: "CAREERS_PAGE" as const,
    status: "ACTIVE" as const,
    lastSeenAt: new Date(found.postedAt),
    postedAt: new Date(found.postedAt),
    expiresAt: found.expiresAt ? new Date(found.expiresAt) : null,
    companyId: comp?.id ?? 0,
    companySector: comp?.sector ?? "Technology",
    companyLocation: comp?.locationName ?? "Nagpur",
  };
}

/**
 * Get active jobs by company (for expired job page sidebar)
 */
export async function getActiveJobsByCompany(companyId: number) {
  if (process.env.DATABASE_URL) {
    try {
      return await db
        .select({
          id: jobs.id,
          cityId: jobs.cityId,
          title: jobs.title,
          slug: jobs.slug,
          location: jobs.location,
          remoteType: jobs.remoteType,
          employmentType: jobs.employmentType,
          postedAt: jobs.postedAt,
          companyName: companies.name,
          companySlug: companies.slug,
          companyLogo: companies.logoUrl,
        })
        .from(jobs)
        .innerJoin(companies, eq(jobs.companyId, companies.id))
        .where(and(eq(jobs.companyId, companyId), getActiveJobCondition()))
        .orderBy(desc(jobs.postedAt))
        .limit(5);
    } catch {
      // Fall through to fallback
    }
  }

  return [];
}
