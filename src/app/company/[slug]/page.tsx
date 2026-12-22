import type { Metadata } from "next";
import { permanentRedirect, notFound } from "next/navigation";
import { getCompaniesForCity } from "@/lib/data";
import { getCompanyBySlug } from "@/lib/queries/companies";
import { getCitySlugMap, resolveCitySlug } from "@/lib/cities";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

async function resolveCompanyCity(slug: string) {
  const citySlugMap = await getCitySlugMap();

  // 1. Always check PostgreSQL first so city association comes from the real record
  const dbCompany = await getCompanyBySlug(slug);
  if (dbCompany) {
    const citySlug = resolveCitySlug({
      cityId: (dbCompany as any).cityId,
      cityIdMap: citySlugMap,
      locationHint: dbCompany.locationName,
    });
    return { name: dbCompany.name, citySlug };
  }

  // 2. Fallback to static datasets across all three cities
  for (const cityKey of ["bhopal", "indore", "nagpur"] as const) {
    const found = getCompaniesForCity(cityKey).find((c) => c.slug === slug);
    if (found) {
      return { name: found.name, citySlug: cityKey };
    }
  }

  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolveCompanyCity(slug);
  if (!resolved) {
    return { title: "Company Not Found", robots: { index: false, follow: true } };
  }
  return {
    title: resolved.name,
    alternates: { canonical: `/${resolved.citySlug}/company/${slug}` },
    robots: { index: false, follow: true },
  };
}

export default async function LegacyCompanyRedirectPage({ params }: Props) {
  const { slug } = await params;
  const resolved = await resolveCompanyCity(slug);
  if (!resolved) {
    notFound();
  }
  permanentRedirect(`/${resolved.citySlug}/company/${slug}`);
}
