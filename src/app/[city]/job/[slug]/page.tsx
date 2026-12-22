import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import {
  MapPin,
  Building2,
  Clock,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Flag,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JobApplyBox } from "@/components/jobs/job-apply-box";
import { SITE } from "@/lib/constants";
import { formatDate, formatSalary, isValidHttpUrl } from "@/lib/utils";
import { getCityBySlug, getAllCities, getCitySlugMap, resolveCitySlug } from "@/lib/cities";
import {
  getJobBySlugWithStatus,
  getRelatedJobs,
} from "@/lib/queries/jobs";
import { getJobLifecycleReason, isJobEffectivelyExpired } from "@/lib/jobs-policy";
import { generateJobPostingSchema } from "@/lib/seo/job-posting";
import { getJobsForCity } from "@/lib/data";

type Props = {
  params: Promise<{ city: string; slug: string }>;
};

export async function generateStaticParams() {
  const allPublished = await getAllCities();
  const paramsList: Array<{ city: string; slug: string }> = [];

  for (const city of allPublished) {
    const jobs = getJobsForCity(city.slug);
    for (const j of jobs) {
      paramsList.push({
        city: city.slug,
        slug: j.slug,
      });
    }
  }

  return paramsList;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: citySlug, slug } = await params;
  const city = await getCityBySlug(citySlug);
  if (!city) return { title: "City Not Found" };

  const job = await getJobBySlugWithStatus(slug);
  if (!job) return { title: "Job Not Found" };

  const citySlugMap = await getCitySlugMap();
  const actualCitySlug = resolveCitySlug({
    cityId: (job as any).cityId,
    cityIdMap: citySlugMap,
    locationHint: job.location,
  });
  const actualCity = actualCitySlug === city.slug ? city : (await getCityBySlug(actualCitySlug)) || city;
  const cityName = actualCity.name;
  const canonicalUrl = `${SITE.url}/${actualCitySlug}/job/${slug}`;
  const isExpired = isJobEffectivelyExpired({
    status: job.status,
    expiresAt: job.expiresAt,
    postedAt: job.postedAt,
    lastSeenAt: (job as any).lastSeenAt,
    isWalkin: (job as any).isWalkin,
    walkinDate: (job as any).walkinDate,
  });

  return {
    title: `${job.title} at ${job.companyName} — ${cityName} Jobs | ${SITE.name}`,
    description: isExpired
      ? `This ${job.title} listing at ${job.companyName} in ${cityName} is no longer active. Browse current openings on ${SITE.name}.`
      : `Apply for ${job.title} at ${job.companyName} in ${job.location || cityName}. Explore requirements, compensation, and tech careers in ${cityName}.`,
    alternates: { canonical: canonicalUrl },
    ...(isExpired ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: `${job.title} at ${job.companyName} — ${cityName}`,
      description: `Job opening at ${job.companyName} in ${job.location || cityName}.`,
      url: canonicalUrl,
    },
  };
}

export default async function CityJobPage({ params }: Props) {
  const { city: citySlug, slug } = await params;
  const city = await getCityBySlug(citySlug);
  if (!city) notFound();

  const [job, citySlugMap] = await Promise.all([
    getJobBySlugWithStatus(slug),
    getCitySlugMap(),
  ]);
  if (!job) notFound();

  // Enforce canonical city URL: derive job city strictly from the job record (not company HQ)
  const actualJobCitySlug = resolveCitySlug({
    cityId: (job as any).cityId,
    cityIdMap: citySlugMap,
    locationHint: job.location,
  });
  if (actualJobCitySlug && actualJobCitySlug !== city.slug) {
    permanentRedirect(`/${actualJobCitySlug}/job/${slug}`);
  }

  // Company profile link derives from the company's own city record
  const companyCitySlug = resolveCitySlug({
    cityId: (job as any).companyCityId ?? (job as any).cityId,
    cityIdMap: citySlugMap,
    locationHint: job.companyLocation || job.location,
  });

  const cityName = city.name;
  const lifecycleReason = getJobLifecycleReason({
    status: job.status,
    expiresAt: job.expiresAt,
    postedAt: job.postedAt,
    lastSeenAt: (job as any).lastSeenAt,
    isWalkin: (job as any).isWalkin,
    walkinDate: (job as any).walkinDate,
  });
  const isExpired = lifecycleReason !== "active";

  const hasValidApplicationUrl = isValidHttpUrl(job.applicationUrl);
  const salaryLabel = formatSalary(job.salaryMin, job.salaryMax, job.currency || "INR", {
    employmentType: job.employmentType,
  });

  const relatedJobs = await getRelatedJobs(job.id, job.companyId, 4, city.id);

  const skillsList = job.skills
    ? job.skills.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  // Canonical Schema.org JobPosting JSON-LD (returns null when expired or stale)
  const jobPostingSchema = generateJobPostingSchema({
    title: job.title,
    description: job.description,
    postedAt: job.postedAt,
    expiresAt: job.expiresAt,
    lastSeenAt: (job as any).lastSeenAt,
    employmentType: job.employmentType,
    remoteType: job.remoteType,
    companyName: job.companyName,
    companyWebsite: (job as any).companyWebsite,
    companyLogo: job.companyLogo,
    location: job.location,
    cityName,
    stateName: city.state,
    salaryMin: job.salaryMin,
    salaryMax: job.salaryMax,
    currency: job.currency,
    status: job.status,
    isWalkin: (job as any).isWalkin,
    walkinDate: (job as any).walkinDate,
    walkinVenue: (job as any).walkinVenue,
  });

  const canonicalUrl = `${SITE.url}/${city.slug}/job/${slug}`;
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
      { "@type": "ListItem", position: 2, name: cityName, item: `${SITE.url}/${city.slug}` },
      { "@type": "ListItem", position: 3, name: "Jobs", item: `${SITE.url}/${city.slug}/jobs` },
      { "@type": "ListItem", position: 4, name: job.title, item: canonicalUrl },
    ],
  };

  const jsonLdPayload = jobPostingSchema ? [jobPostingSchema, breadcrumbSchema] : [breadcrumbSchema];

  const expiryMessage = (() => {
    switch (lifecycleReason) {
      case "deadline_passed":
        return "The application deadline for this role has passed. It is kept here for historical reference.";
      case "walkin_passed":
        return "This walk-in interview date has already passed. Explore upcoming openings below.";
      case "stale_unconfirmed":
        return "This listing has not been recently reconfirmed by the employer and has been removed from active job listings.";
      default:
        return "This position is no longer active. Explore alternative openings below.";
    }
  })();

  const lastVerifiedDate = (job as any).lastSeenAt || (job as any).updatedAt || null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdPayload).replace(/</g, "\\u003c") }}
      />

      <div className="container-page py-8">
        <Breadcrumbs
          items={[
            { label: `${cityName} Hub`, href: `/${city.slug}` },
            { label: "Jobs", href: `/${city.slug}/jobs` },
            { label: job.title },
          ]}
        />

        {/* Expired / Unconfirmed Job Notice Banner */}
        {isExpired && (
          <div className="my-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-amber-900 dark:text-amber-200 shadow-xs flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-base">This job is no longer active.</h3>
              <p className="text-sm mt-1 text-amber-800/90 dark:text-amber-300/90">
                {expiryMessage}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 my-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Job Header */}
            <div className="rounded-2xl border bg-card p-6 shadow-2xs">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border bg-muted/40 overflow-hidden p-2">
                  {job.companyLogo ? (
                    <img
                      src={job.companyLogo}
                      alt={`${job.companyName} logo`}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Building2 className="h-7 w-7 text-muted-foreground" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl font-bold sm:text-3xl text-foreground">
                    {job.title}
                  </h1>
                  <div className="mt-1">
                    <Link
                      href={`/${companyCitySlug}/company/${job.companySlug}`}
                      className="text-base font-semibold text-primary hover:underline"
                    >
                      {job.companyName}
                    </Link>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 font-medium text-foreground">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      {job.location || cityName}
                    </span>
                    <span>•</span>
                    <span className="font-semibold text-foreground">
                      {job.remoteType?.replace("_", " ")}
                    </span>
                    <span>•</span>
                    <span>{job.employmentType?.replace("_", " ")}</span>
                    {job.postedAt && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Posted {formatDate(job.postedAt)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons & Application Tracking */}
              <div className="mt-6 pt-6 border-t space-y-3">
                <JobApplyBox
                  jobId={job.id}
                  jobTitle={job.title}
                  companyName={job.companyName}
                  applicationUrl={hasValidApplicationUrl ? job.applicationUrl : null}
                  isExpired={isExpired}
                />

                {!isExpired && job.applicationUrl && !hasValidApplicationUrl && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    The external application link for this listing has been flagged for admin review.
                  </p>
                )}

                <div>
                  <Link
                    href={`/${companyCitySlug}/company/${job.companySlug}`}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    <span>View company profile for {job.companyName} →</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="rounded-2xl border bg-card p-6 shadow-2xs space-y-4">
              <h2 className="text-lg font-bold">Role Description</h2>
              <div className="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-line">
                {job.description || "Refer to the official application destination for comprehensive job details and technical qualifications."}
              </div>

              {/* Skills */}
              {skillsList.length > 0 && (
                <div className="mt-6 pt-6 border-t">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                    Desired Skills &amp; Technologies
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {skillsList.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg bg-primary/10 text-primary font-medium text-xs px-3 py-1 border border-primary/20"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Related Jobs */}
            {relatedJobs.length > 0 && (
              <div className="rounded-2xl border bg-card p-6 shadow-2xs">
                <h2 className="text-lg font-bold mb-4">
                  More Open Roles in {cityName}
                </h2>
                <div className="space-y-3">
                  {relatedJobs.map((rj: any) => {
                    const rjCitySlug = resolveCitySlug({
                      cityId: rj.cityId ?? city.id,
                      cityIdMap: citySlugMap,
                      locationHint: rj.location,
                    });
                    return (
                      <Link
                        key={rj.id}
                        href={`/${rjCitySlug}/job/${rj.slug}`}
                        className="block p-4 rounded-xl border bg-muted/20 hover:bg-muted/40 transition-colors"
                      >
                        <div className="font-bold text-sm sm:text-base text-foreground">
                          {rj.title}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                          <span className="font-medium text-primary">
                            {rj.companyName}
                          </span>
                          <span>•</span>
                          <span>{rj.location || cityName}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <div className="rounded-2xl border bg-card p-6 shadow-2xs space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Job Overview
              </h3>

              <div className="space-y-3 divide-y divide-border/60 text-sm">
                <div className="flex justify-between items-center pt-2">
                  <span className="text-muted-foreground">Status</span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      isExpired
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {isExpired ? (
                      <>
                        <AlertCircle className="h-3.5 w-3.5" /> Closed / Stale
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Active
                      </>
                    )}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-3">
                  <span className="text-muted-foreground">Work Location</span>
                  <span className="font-semibold text-foreground text-right">
                    {job.location || cityName}
                  </span>
                </div>

                {job.companyLocation && job.companyLocation !== job.location && (
                  <div className="flex justify-between items-center pt-3">
                    <span className="text-muted-foreground">Company Office</span>
                    <span className="font-medium text-foreground text-right text-xs">
                      {job.companyLocation}
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-center pt-3">
                  <span className="text-muted-foreground">Department</span>
                  <span className="font-semibold text-foreground">
                    {job.department || "Engineering"}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-3">
                  <span className="text-muted-foreground">Experience</span>
                  <span className="font-semibold text-foreground">
                    {job.experienceMin !== null && job.experienceMin !== undefined
                      ? `${job.experienceMin}${job.experienceMax ? `–${job.experienceMax}` : "+"} years`
                      : "Not specified"}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-3">
                  <span className="text-muted-foreground">Workplace</span>
                  <span className="font-semibold text-foreground">
                    {job.remoteType?.replace("_", " ")}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-3">
                  <span className="text-muted-foreground">Job Type</span>
                  <span className="font-semibold text-foreground">
                    {job.employmentType?.replace("_", " ")}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-3">
                  <span className="text-muted-foreground">Compensation</span>
                  <span
                    className={`font-semibold text-right ${
                      salaryLabel === "Not Disclosed"
                        ? "text-muted-foreground"
                        : "text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {salaryLabel}
                  </span>
                </div>

                {job.postedAt && (
                  <div className="flex justify-between items-center pt-3">
                    <span className="text-muted-foreground">Posted On</span>
                    <span className="font-medium text-foreground text-right text-xs">
                      {formatDate(job.postedAt)}
                    </span>
                  </div>
                )}

                {lastVerifiedDate && (
                  <div className="flex justify-between items-center pt-3">
                    <span className="text-muted-foreground">Last Verified</span>
                    <span className="font-medium text-foreground text-right text-xs">
                      {formatDate(lastVerifiedDate)}
                    </span>
                  </div>
                )}

                {job.expiresAt && (
                  <div className="flex justify-between items-center pt-3">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> Deadline
                    </span>
                    <span className="font-medium text-foreground text-right text-xs">
                      {formatDate(job.expiresAt)}
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t">
                <Link
                  href={`/contact?subject=data&listing=${encodeURIComponent(`Job: ${job.title} (${job.companyName})`)}`}
                  className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
                >
                  <Flag className="h-3.5 w-3.5" /> Report expired or inaccurate listing
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
