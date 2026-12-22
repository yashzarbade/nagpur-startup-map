import test from "node:test";
import assert from "node:assert/strict";
import { resolveCitySlug } from "../src/lib/cities";
import { formatSalary, sanitizeSearchQuery, isValidHttpUrl, jobUrl, companyUrl } from "../src/lib/utils";
import { isJobEffectivelyExpired, getJobLifecycleReason } from "../src/lib/jobs-policy";
import { generateJobPostingSchema } from "../src/lib/seo/job-posting";
import {
  normalizeCompanyCategory,
  getDisplayVerificationState,
  findPotentialDuplicateCompanies,
  hasVerificationEvidence,
} from "../src/lib/company-taxonomy";
import { getCompaniesForCity, getJobsForCity, getEventsForCity, getFoundersForCity } from "../src/lib/data";

test("resolveCitySlug maps Nagpur, Indore, Bhopal and respects custom DB maps", () => {
  assert.equal(resolveCitySlug({ cityId: 1 }), "nagpur");
  assert.equal(resolveCitySlug({ cityId: 3 }), "indore");
  assert.equal(resolveCitySlug({ cityId: 6 }), "bhopal");
  assert.equal(resolveCitySlug({ cityId: 99, cityIdMap: { 99: "jabalpur" } }), "jabalpur");
  // Explicit citySlug wins
  assert.equal(resolveCitySlug({ citySlug: "bhopal", cityId: 1 }), "bhopal");
  // Location hint fallback when cityId absent
  assert.equal(resolveCitySlug({ locationHint: "MP Nagar, Bhopal" }), "bhopal");
  assert.equal(resolveCitySlug({ locationHint: "Super Corridor, Indore" }), "indore");
});

test("companyUrl and jobUrl build correct city-scoped paths", () => {
  assert.equal(companyUrl("cordlife-sciences", "bhopal"), "/bhopal/company/cordlife-sciences");
  assert.equal(companyUrl("stpi-bhopal", "bhopal"), "/bhopal/company/stpi-bhopal");
  assert.equal(jobUrl("full-stack-dev", "bhopal"), "/bhopal/job/full-stack-dev");
  assert.equal(jobUrl("ai-engineer", "indore"), "/indore/job/ai-engineer");
});

test("sanitizeSearchQuery ignores boolean/empty search flags like ?search=true", () => {
  assert.equal(sanitizeSearchQuery("true"), undefined);
  assert.equal(sanitizeSearchQuery("TRUE"), undefined);
  assert.equal(sanitizeSearchQuery("false"), undefined);
  assert.equal(sanitizeSearchQuery("   "), undefined);
  assert.equal(sanitizeSearchQuery(undefined), undefined);
  assert.equal(sanitizeSearchQuery("AI Engineer"), "AI Engineer");
  assert.equal(sanitizeSearchQuery("  React  "), "React");
});

test("formatSalary returns consistent canonical text without ₹0 or bogus LPA", () => {
  assert.equal(formatSalary(null, null), "Not Disclosed");
  assert.equal(formatSalary(0, 0), "Not Disclosed");
  assert.equal(formatSalary(1200000, 2200000, "INR"), "₹12L – ₹22L / yr");
  assert.equal(formatSalary(1200000, 1200000, "INR"), "₹12L / yr");
  // Internship stipend must NOT be mislabeled as LPA
  assert.equal(
    formatSalary(15000, 25000, "INR", { employmentType: "INTERNSHIP" }),
    "₹15,000 – ₹25,000"
  );
  // Foreign currency never converted silently
  assert.equal(formatSalary(80000, 100000, "USD"), "USD 80,000 – USD 100,000");
  // Reversed bounds handled cleanly
  assert.equal(formatSalary(2000000, 1000000, "INR"), "₹10L – ₹20L / yr");
});

test("job expiry policy excludes expired deadlines and stale September 2026 jobs", () => {
  const now = new Date("2026-12-21T12:00:00Z");

  // Past explicit expiresAt
  assert.equal(
    isJobEffectivelyExpired(
      { status: "ACTIVE", postedAt: "2026-09-15", expiresAt: "2026-10-30" },
      now
    ),
    true
  );
  assert.equal(
    getJobLifecycleReason(
      { status: "ACTIVE", postedAt: "2026-09-15", expiresAt: "2026-10-30" },
      now
    ),
    "deadline_passed"
  );

  // No expiresAt, posted in Sept 2026 (stale > 30 days)
  assert.equal(
    isJobEffectivelyExpired(
      { status: "ACTIVE", postedAt: "2026-09-25", expiresAt: null, lastSeenAt: "2026-09-28" },
      now
    ),
    true
  );
  assert.equal(
    getJobLifecycleReason(
      { status: "ACTIVE", postedAt: "2026-09-25", expiresAt: null, lastSeenAt: "2026-09-28" },
      now
    ),
    "stale_unconfirmed"
  );

  // Fresh job posted 5 days ago
  assert.equal(
    isJobEffectivelyExpired(
      { status: "ACTIVE", postedAt: "2026-12-16", expiresAt: null, lastSeenAt: "2026-12-19" },
      now
    ),
    false
  );
});

test("generateJobPostingSchema omits expired/stale jobs and ambiguous internship salaries", () => {
  const now = new Date("2026-12-21T12:00:00Z");

  // Stale Sept 2026 job -> null
  assert.equal(
    generateJobPostingSchema(
      {
        title: "Senior Engineer",
        postedAt: "2026-09-20",
        companyName: "Example",
        status: "ACTIVE",
      },
      now
    ),
    null
  );

  // Fresh active job with annual salary -> valid JobPosting
  const schema = generateJobPostingSchema(
    {
      title: "AI Engineer",
      description: "Build ML systems.",
      postedAt: "2026-12-15",
      expiresAt: "2027-01-15",
      employmentType: "FULL_TIME",
      companyName: "Acme AI",
      companyWebsite: "https://acme.example",
      cityName: "Bhopal",
      stateName: "Madhya Pradesh",
      salaryMin: 1000000,
      salaryMax: 1800000,
      currency: "INR",
      status: "ACTIVE",
    },
    now
  );
  assert.ok(schema);
  assert.equal(schema["@type"], "JobPosting");
  assert.equal(schema.jobLocation.address.addressLocality, "Bhopal");
  assert.equal(schema.baseSalary.value.minValue, 1000000);
  assert.equal(schema.baseSalary.value.unitText, "YEAR");

  // Fresh internship with small stipend -> valid schema, NO fabricated baseSalary
  const internSchema = generateJobPostingSchema(
    {
      title: "Frontend Intern",
      postedAt: "2026-12-18",
      employmentType: "INTERNSHIP",
      companyName: "Acme AI",
      cityName: "Nagpur",
      stateName: "Maharashtra",
      salaryMin: 15000,
      salaryMax: 25000,
      currency: "INR",
      status: "ACTIVE",
    },
    now
  );
  assert.ok(internSchema);
  assert.equal(internSchema.baseSalary, undefined);
});

test("company taxonomy classifies ecosystem orgs and checks verification evidence", () => {
  assert.equal(
    normalizeCompanyCategory("Startup", "STPI Bhopal"),
    "Government/Ecosystem Organisation"
  );
  assert.equal(
    normalizeCompanyCategory("Startup", "MP Startup Centre"),
    "Government/Ecosystem Organisation"
  );
  assert.equal(
    normalizeCompanyCategory("Government", "MAP_IT"),
    "Government/Ecosystem Organisation"
  );
  assert.equal(
    normalizeCompanyCategory("Incubator", "B-Nest Foundation"),
    "Incubator/Accelerator"
  );
  assert.equal(normalizeCompanyCategory("IT Services", "InfoCepts"), "IT Company");
  assert.equal(normalizeCompanyCategory("Enterprise Tech", "Infosys"), "Enterprise");

  // CSV Import is NOT independent verification evidence
  assert.equal(hasVerificationEvidence("CSV Import"), false);
  assert.equal(hasVerificationEvidence(null), false);
  assert.equal(hasVerificationEvidence("https://www.infocepts.com"), true);

  assert.equal(
    getDisplayVerificationState({ verificationStatus: "VERIFIED", verificationSource: "CSV Import" }),
    "Pending Verification"
  );
  assert.equal(
    getDisplayVerificationState({ verificationStatus: "VERIFIED", verificationSource: "https://www.infocepts.com" }),
    "Verified"
  );
  assert.equal(
    getDisplayVerificationState({ verificationStatus: "CLAIMED", claimed: true }),
    "Claimed"
  );
});

test("duplicate detection flags same-city duplicates and separates cross-city branches", () => {
  const candidates = findPotentialDuplicateCompanies([
    { id: 1, name: "Cordlife Sciences", slug: "cordlife-sciences", cityId: 6, websiteUrl: "https://cordlife.example" },
    { id: 2, name: "Cordlife Sciences India", slug: "cordlife-sciences-india", cityId: 6, websiteUrl: "https://cordlife.example" },
    { id: 3, name: "HM Robots", slug: "hm-robots", cityId: 6, websiteUrl: null },
    { id: 4, name: "HM Robots India", slug: "hm-robots-india", cityId: 6, websiteUrl: null },
    { id: 5, name: "Infosys", slug: "infosys-nagpur", cityId: 1, websiteUrl: "https://www.infosys.com" },
    { id: 6, name: "Infosys (Indore Campus)", slug: "infosys-indore", cityId: 3, websiteUrl: "https://www.infosys.com" },
  ]);

  const sameCity = candidates.filter((c) => c.scope === "same_city");
  const crossCity = candidates.filter((c) => c.scope === "cross_city_branch");
  assert.equal(sameCity.length, 2);
  assert.equal(crossCity.length, 1);
});

test("isValidHttpUrl rejects invalid or unsafe application URLs", () => {
  assert.equal(isValidHttpUrl("https://example.com/careers"), true);
  assert.equal(isValidHttpUrl("http://example.com/apply"), true);
  assert.equal(isValidHttpUrl("javascript:alert(1)"), false);
  assert.equal(isValidHttpUrl("not-a-url"), false);
  assert.equal(isValidHttpUrl(""), false);
});

test("static city fallback helpers never leak Nagpur data into Bhopal", () => {
  assert.ok(getCompaniesForCity("nagpur").length > 0);
  assert.ok(getCompaniesForCity("indore").length > 0);
  assert.equal(getCompaniesForCity("bhopal").length, 0);
  assert.equal(getJobsForCity("bhopal").length, 0);
  assert.equal(getEventsForCity("bhopal").length, 0);
  assert.equal(getFoundersForCity("bhopal").length, 0);
});

