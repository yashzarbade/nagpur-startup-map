import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCityBySlug, getAllCities, getCityMetadata } from "@/lib/cities";
import { sanitizeSearchQuery } from "@/lib/utils";
import { CityJobsView } from "@/components/city/city-jobs-view";
import { CityComingSoon } from "@/components/city/city-coming-soon";

type Props = {
  params: Promise<{ city: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateStaticParams() {
  const cities = await getAllCities();
  return cities.map((c) => ({
    city: c.slug,
  }));
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { city: citySlug } = await params;
  const resolvedSearchParams = await searchParams;
  const city = await getCityBySlug(citySlug);
  if (!city) return { title: "City Not Found" };

  const baseMeta = getCityMetadata(city, "jobs");
  const hasFilterParams = Boolean(
    sanitizeSearchQuery(typeof resolvedSearchParams.search === "string" ? resolvedSearchParams.search : undefined) ||
      resolvedSearchParams.employmentType ||
      resolvedSearchParams.remoteType ||
      resolvedSearchParams.department ||
      resolvedSearchParams.freshness ||
      resolvedSearchParams.sort
  );

  // Prevent crawlable duplicate pages for arbitrary job search combinations
  if (hasFilterParams) {
    return {
      ...baseMeta,
      robots: { index: false, follow: true },
    };
  }

  return baseMeta;
}

export default async function CityJobsPage({ params, searchParams }: Props) {
  const { city: citySlug } = await params;
  const resolvedSearchParams = await searchParams;
  const city = await getCityBySlug(citySlug);

  if (!city) {
    notFound();
  }

  if (!city.isPublished) {
    return <CityComingSoon city={city} />;
  }

  const page = Math.max(1, Number(resolvedSearchParams.page) || 1);
  const search = sanitizeSearchQuery(
    typeof resolvedSearchParams.search === "string" ? resolvedSearchParams.search : undefined
  );
  const employmentType =
    typeof resolvedSearchParams.employmentType === "string" && resolvedSearchParams.employmentType.trim()
      ? resolvedSearchParams.employmentType.trim()
      : undefined;
  const remoteType =
    typeof resolvedSearchParams.remoteType === "string" && resolvedSearchParams.remoteType.trim()
      ? resolvedSearchParams.remoteType.trim()
      : undefined;
  const department =
    typeof resolvedSearchParams.department === "string" && resolvedSearchParams.department.trim()
      ? resolvedSearchParams.department.trim()
      : undefined;
  const freshness =
    typeof resolvedSearchParams.freshness === "string" &&
    ["today", "week", "month"].includes(resolvedSearchParams.freshness)
      ? (resolvedSearchParams.freshness as "today" | "week" | "month")
      : undefined;
  const sort =
    typeof resolvedSearchParams.sort === "string" &&
    ["newest", "salary-high", "salary-low"].includes(resolvedSearchParams.sort)
      ? (resolvedSearchParams.sort as "newest" | "salary-high" | "salary-low")
      : "newest";

  return (
    <CityJobsView
      city={city}
      page={page}
      search={search}
      employmentType={employmentType}
      remoteType={remoteType}
      department={department}
      freshness={freshness}
      sort={sort}
    />
  );
}
