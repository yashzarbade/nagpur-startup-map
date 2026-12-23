import type { MetadataRoute } from "next";
import { SITE, SECTORS } from "@/lib/constants";
import { getAllPublishedCities, getCityAreas, getCitySlugMap, resolveCitySlug } from "@/lib/cities";
import { getAllEvents, getAllFounders, getAllTalent } from "@/lib/data";
import { getAllCompanySlugs } from "@/lib/queries/companies";
import { getActiveJobSlugs } from "@/lib/queries/jobs";
import { getAllEventSlugs } from "@/lib/queries/events";
import { getWalkins } from "@/lib/queries/walkins";
import { getAllPublishedPosts } from "@/lib/blog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE.url;
  const citySlugMap = await getCitySlugMap();
  const publishedBlogPosts = getAllPublishedPosts();
  const latestBlogMod =
    publishedBlogPosts.length > 0
      ? new Date(
          Math.max(
            ...publishedBlogPosts.map((p) =>
              new Date(p.updatedAt || p.publishedAt).getTime()
            )
          )
        )
      : undefined;

  // Root platform pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/about`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/blog`,
      ...(latestBlogMod ? { lastModified: latestBlogMod } : {}),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/advertise`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/submit`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/privacy`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
    {
      url: `${baseUrl}/terms`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
    {
      url: `${baseUrl}/walkins`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/walkins/nagpur`,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/walkins/indore`,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/walkins/bhopal`,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/submit/walkin`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  // Dynamic pages for published cities only
  const publishedCities = await getAllPublishedCities();
  const cityPages: MetadataRoute.Sitemap = [];

  for (const city of publishedCities) {
    const lastMod = city.updatedAt ? new Date(city.updatedAt) : undefined;

    cityPages.push(
      {
        url: `${baseUrl}/${city.slug}`,
        ...(lastMod ? { lastModified: lastMod } : {}),
        changeFrequency: "daily",
        priority: 0.95,
      },
      {
        url: `${baseUrl}/${city.slug}/startups`,
        changeFrequency: "daily",
        priority: 0.9,
      },
      {
        url: `${baseUrl}/${city.slug}/jobs`,
        changeFrequency: "daily",
        priority: 0.9,
      },
      {
        url: `${baseUrl}/${city.slug}/events`,
        changeFrequency: "weekly",
        priority: 0.8,
      },
      {
        url: `${baseUrl}/${city.slug}/founders`,
        changeFrequency: "weekly",
        priority: 0.7,
      },
      {
        url: `${baseUrl}/${city.slug}/hiring`,
        changeFrequency: "daily",
        priority: 0.8,
      }
    );

    // City Sector Pages
    SECTORS.filter((s) => s.slug !== "other").forEach((sector) => {
      cityPages.push({
        url: `${baseUrl}/${city.slug}/startups/${sector.slug}`,
        changeFrequency: "weekly",
        priority: 0.75,
      });
    });

    // City Area Pages
    const areas = getCityAreas(city.slug);
    areas.forEach((area) => {
      cityPages.push({
        url: `${baseUrl}/${city.slug}/areas/${area.slug}`,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    });

    // City Role Pages (matching actual POPULAR_ROLES slugs)
    const commonRoles = [
      "software-engineer",
      "full-stack-developer",
      "ai-engineer",
      "backend-developer",
      "frontend-developer",
      "devops-engineer",
      "customer-support",
      "product-manager",
    ];
    commonRoles.forEach((role) => {
      cityPages.push({
        url: `${baseUrl}/${city.slug}/jobs/${role}`,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    });
  }

  // Company pages — derive city strictly from live DB cities map
  const allCompanySlugs = await getAllCompanySlugs();
  const seenCompanyUrls = new Set<string>();
  const companyPages: MetadataRoute.Sitemap = [];
  for (const c of allCompanySlugs) {
    const citySlug = resolveCitySlug({
      cityId: c.cityId,
      cityIdMap: citySlugMap,
    });
    const url = `${baseUrl}/${citySlug}/company/${c.slug}`;
    if (seenCompanyUrls.has(url)) continue;
    seenCompanyUrls.add(url);
    companyPages.push({
      url,
      ...(c.updatedAt ? { lastModified: new Date(c.updatedAt) } : {}),
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  // Active, non-expired, freshly verified jobs ONLY
  const activeJobs = await getActiveJobSlugs();
  const seenJobUrls = new Set<string>();
  const jobPages: MetadataRoute.Sitemap = [];
  for (const j of activeJobs) {
    const citySlug = resolveCitySlug({
      cityId: (j as any).cityId,
      cityIdMap: citySlugMap,
    });
    const url = `${baseUrl}/${citySlug}/job/${j.slug}`;
    if (seenJobUrls.has(url)) continue;
    seenJobUrls.add(url);
    jobPages.push({
      url,
      lastModified: new Date((j as any).updatedAt || j.postedAt),
      changeFrequency: "daily",
      priority: 0.7,
    });
  }

  // Upcoming events ONLY
  let upcomingEventsList: Array<{ slug: string; cityId: number | null; updatedAt?: Date | null }> = [];
  try {
    upcomingEventsList = await getAllEventSlugs();
  } catch {
    upcomingEventsList = getAllEvents()
      .filter((e) => e.status === "UPCOMING" && new Date(e.date) >= new Date())
      .map((e) => ({
        slug: e.slug,
        cityId: (e as any).cityId ?? null,
        updatedAt: new Date(e.date),
      }));
  }

  const eventPages: MetadataRoute.Sitemap = upcomingEventsList.map((e) => {
    const citySlug = resolveCitySlug({
      cityId: e.cityId,
      cityIdMap: citySlugMap,
    });
    return {
      url: `${baseUrl}/${citySlug}/event/${e.slug}`,
      ...(e.updatedAt ? { lastModified: new Date(e.updatedAt) } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    };
  });

  const { walkins: activeWalkins } = await getWalkins({ freshness: "upcoming" });
  const walkinPages: MetadataRoute.Sitemap = activeWalkins.map((w) => ({
    url: `${baseUrl}/walkins/${w.slug}`,
    lastModified: new Date(w.walkinDate),
    changeFrequency: "daily" as const,
    priority: 0.8,
  }));

  const founderPages: MetadataRoute.Sitemap = getAllFounders().map((f) => ({
    url: `${baseUrl}/founder/${f.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  const talentPages: MetadataRoute.Sitemap = getAllTalent().map((t) => ({
    url: `${baseUrl}/talent/${t.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.5,
  }));

  const blogPages: MetadataRoute.Sitemap = publishedBlogPosts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt || post.publishedAt),
    changeFrequency: "monthly" as const,
    priority: 0.75,
  }));

  return [
    ...staticPages,
    ...cityPages,
    ...companyPages,
    ...jobPages,
    ...walkinPages,
    ...eventPages,
    ...founderPages,
    ...talentPages,
    ...blogPages,
  ];
}
