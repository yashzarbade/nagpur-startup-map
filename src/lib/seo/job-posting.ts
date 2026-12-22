import { isJobEffectivelyExpired, getJobFreshnessDays } from "@/lib/jobs-policy";
import { isValidHttpUrl } from "@/lib/utils";

export interface JobPostingSchemaInput {
  title: string;
  description?: string | null;
  postedAt: Date | string;
  expiresAt?: Date | string | null;
  lastSeenAt?: Date | string | null;
  employmentType?: string | null;
  remoteType?: string | null;
  companyName: string;
  companyWebsite?: string | null;
  companyLogo?: string | null;
  location?: string | null;
  cityName?: string | null;
  stateName?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryPeriod?: "YEAR" | "MONTH" | "HOUR" | null;
  currency?: string | null;
  status: string;
  isWalkin?: boolean;
  walkinDate?: Date | string | null;
  walkinVenue?: string | null;
}

/**
 * Generate Schema.org JobPosting JSON-LD.
 * Only returns valid JSON-LD for genuine, currently active, non-expired, fresh openings.
 * Returns null if the job is expired, stale, rejected, or non-active.
 */
export function generateJobPostingSchema(
  job: JobPostingSchemaInput,
  now: Date = new Date()
): Record<string, any> | null {
  if (
    isJobEffectivelyExpired(
      {
        status: job.status,
        expiresAt: job.expiresAt,
        postedAt: job.postedAt,
        lastSeenAt: job.lastSeenAt,
        isWalkin: job.isWalkin,
        walkinDate: job.walkinDate,
      },
      now
    )
  ) {
    return null;
  }

  const postedDateObj = new Date(job.postedAt);
  if (Number.isNaN(postedDateObj.getTime())) {
    return null;
  }
  const postedDate = postedDateObj.toISOString();

  // Determine validThrough: walk-in end of day, explicit expiresAt, or policy freshness window
  let validThroughObj: Date;
  if (job.isWalkin && job.walkinDate) {
    validThroughObj = new Date(job.walkinDate);
    validThroughObj.setHours(23, 59, 59, 999);
  } else if (job.expiresAt) {
    validThroughObj = new Date(job.expiresAt);
  } else {
    const base = job.lastSeenAt ? new Date(job.lastSeenAt) : new Date(job.postedAt);
    validThroughObj = new Date(base);
    validThroughObj.setDate(validThroughObj.getDate() + getJobFreshnessDays());
  }

  if (Number.isNaN(validThroughObj.getTime()) || validThroughObj.getTime() < now.getTime()) {
    return null;
  }

  const mapEmploymentType: Record<string, string> = {
    FULL_TIME: "FULL_TIME",
    PART_TIME: "PART_TIME",
    CONTRACT: "CONTRACTOR",
    INTERNSHIP: "INTERN",
    FREELANCE: "OTHER",
  };

  const schemaEmploymentType = job.employmentType
    ? mapEmploymentType[job.employmentType] || "FULL_TIME"
    : "FULL_TIME";

  const cleanDescription = job.description
    ? job.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
    : `${job.title} role at ${job.companyName} in ${job.location || job.cityName || "Central India"}.`;

  const hiringOrganization: Record<string, any> = {
    "@type": "Organization",
    name: job.companyName,
  };
  if (isValidHttpUrl(job.companyWebsite)) {
    hiringOrganization.sameAs = job.companyWebsite!.trim();
  }
  if (isValidHttpUrl(job.companyLogo)) {
    hiringOrganization.logo = job.companyLogo!.trim();
  }

  const postalAddress: Record<string, any> = {
    "@type": "PostalAddress",
    addressLocality: job.cityName || job.location || "Nagpur",
    addressRegion: job.stateName || "Maharashtra",
    addressCountry: "IN",
  };
  if (job.walkinVenue) {
    postalAddress.streetAddress = job.walkinVenue;
  }

  const schema: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: cleanDescription,
    datePosted: postedDate,
    validThrough: validThroughObj.toISOString(),
    employmentType: schemaEmploymentType,
    hiringOrganization,
    jobLocation: {
      "@type": "Place",
      address: postalAddress,
    },
  };

  if (job.remoteType === "REMOTE") {
    schema.jobLocationType = "TELECOMMUTE";
    schema.applicantLocationRequirements = {
      "@type": "Country",
      name: "India",
    };
  }

  // Only emit baseSalary when positive and unit period is genuinely unambiguous
  const minVal = typeof job.salaryMin === "number" && job.salaryMin > 0 ? job.salaryMin : null;
  const maxVal = typeof job.salaryMax === "number" && job.salaryMax > 0 ? job.salaryMax : null;
  const lo = minVal !== null && maxVal !== null ? Math.min(minVal, maxVal) : minVal;
  const hi = minVal !== null && maxVal !== null ? Math.max(minVal, maxVal) : maxVal;

  const inferredUnitText: "YEAR" | "MONTH" | "HOUR" | null =
    job.salaryPeriod ||
    (job.employmentType !== "INTERNSHIP" &&
    ((job.currency || "INR").toUpperCase() === "INR" ? (lo ?? hi ?? 0) >= 100000 : true)
      ? "YEAR"
      : null);

  if ((lo !== null || hi !== null) && inferredUnitText) {
    schema.baseSalary = {
      "@type": "MonetaryAmount",
      currency: (job.currency || "INR").toUpperCase(),
      value: {
        "@type": "QuantitativeValue",
        ...(lo !== null ? { minValue: lo } : {}),
        ...(hi !== null ? { maxValue: hi } : {}),
        unitText: inferredUnitText,
      },
    };
  }

  return schema;
}
