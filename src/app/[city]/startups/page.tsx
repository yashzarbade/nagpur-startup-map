import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCityBySlug, getAllCities, getCityMetadata } from "@/lib/cities";
import { sanitizeSearchQuery } from "@/lib/utils";
import { CityStartupsView } from "@/components/city/city-startups-view";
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

  const baseMeta = getCityMetadata(city, "startups");
  const hasFilterParams = Boolean(
    sanitizeSearchQuery(typeof resolvedSearchParams.search === "string" ? resolvedSearchParams.search : undefined) ||
      resolvedSearchParams.type ||
      resolvedSearchParams.hiring ||
      resolvedSearchParams.sort
  );

  // Prevent crawlable duplicate pages for arbitrary search/filter combinations
  if (hasFilterParams) {
    return {
      ...baseMeta,
      robots: { index: false, follow: true },
    };
  }

  return baseMeta;
}

export default async function CityStartupsPage({ params, searchParams }: Props) {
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
  const sort = typeof resolvedSearchParams.sort === "string" ? resolvedSearchParams.sort : undefined;
  const companyType =
    typeof resolvedSearchParams.type === "string" && resolvedSearchParams.type.trim()
      ? resolvedSearchParams.type.trim()
      : undefined;
  const hiring = resolvedSearchParams.hiring === "true" || resolvedSearchParams.hiring === "1";

  return (
    <CityStartupsView
      city={city}
      page={page}
      search={search}
      sort={sort}
      companyType={companyType}
      hiring={hiring}
    />
  );
}
