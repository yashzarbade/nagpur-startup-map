import type { Metadata } from "next";
import { permanentRedirect, notFound } from "next/navigation";
import { getJobBySlugWithStatus } from "@/lib/queries/jobs";
import { getAllJobs } from "@/lib/data";
import { getCitySlugMap, resolveCitySlug } from "@/lib/cities";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

async function resolveJobCity(slug: string) {
  const citySlugMap = await getCitySlugMap();

  const job = await getJobBySlugWithStatus(slug);
  if (job) {
    const citySlug = resolveCitySlug({
      cityId: (job as any).cityId,
      cityIdMap: citySlugMap,
      locationHint: job.location,
    });
    return { title: job.title, companyName: job.companyName, citySlug };
  }

  const found = getAllJobs().find((j: any) => j.slug === slug);
  if (found) {
    const citySlug = resolveCitySlug({
      cityId: (found as any).cityId,
      cityIdMap: citySlugMap,
      locationHint: found.location,
    });
    return { title: found.title, companyName: found.companyName, citySlug };
  }

  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolveJobCity(slug);
  if (!resolved) return { title: "Job Not Found", robots: { index: false, follow: true } };

  return {
    title: `${resolved.title} at ${resolved.companyName}`,
    alternates: { canonical: `/${resolved.citySlug}/job/${slug}` },
    robots: { index: false, follow: true },
  };
}

export default async function LegacyJobRedirectPage({ params }: Props) {
  const { slug } = await params;
  const resolved = await resolveJobCity(slug);
  if (!resolved) notFound();
  permanentRedirect(`/${resolved.citySlug}/job/${slug}`);
}
