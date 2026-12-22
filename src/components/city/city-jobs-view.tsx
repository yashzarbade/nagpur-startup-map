import Link from "next/link";
import { Plus, Search, X } from "lucide-react";
import { JobCard } from "@/components/job-card";
import { EmptyState } from "@/components/empty-state";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Pagination } from "@/components/pagination";
import { EMPLOYMENT_TYPES, REMOTE_TYPES, JOB_CATEGORIES, JOBS_PER_PAGE } from "@/lib/constants";
import { getJobs } from "@/lib/queries/jobs";
import { sanitizeSearchQuery } from "@/lib/utils";
import type { City } from "@/types";

interface CityJobsViewProps {
  city: City;
  page?: number;
  search?: string;
  employmentType?: string;
  remoteType?: string;
  department?: string;
  freshness?: "today" | "week" | "month";
  sort?: "newest" | "salary-high" | "salary-low";
}

export async function CityJobsView({
  city,
  page = 1,
  search: rawSearch,
  employmentType,
  remoteType,
  department,
  freshness,
  sort = "newest",
}: CityJobsViewProps) {
  const cityId = city.id;
  const cityName = city.name;
  const citySlug = city.slug;
  const search = sanitizeSearchQuery(rawSearch);
  const currentPage = Math.max(1, page);
  const hasActiveFilters = Boolean(
    search || employmentType || remoteType || department || freshness || sort !== "newest"
  );

  const { jobs: jobsList, total, totalPages } = await getJobs({
    cityId,
    page: currentPage,
    search,
    employmentType,
    remoteType,
    department,
    freshness,
    sort,
  });

  const startItem = total > 0 ? (currentPage - 1) * JOBS_PER_PAGE + 1 : 0;
  const endItem = Math.min(currentPage * JOBS_PER_PAGE, total);

  const paginationSearchParams: Record<string, string | undefined> = {};
  if (search) paginationSearchParams.search = search;
  if (employmentType) paginationSearchParams.employmentType = employmentType;
  if (remoteType) paginationSearchParams.remoteType = remoteType;
  if (department) paginationSearchParams.department = department;
  if (freshness) paginationSearchParams.freshness = freshness;
  if (sort !== "newest") paginationSearchParams.sort = sort;

  return (
    <div className="container-page py-8">
      <Breadcrumbs
        items={[
          { label: cityName, href: `/${citySlug}` },
          { label: "Jobs", href: `/${citySlug}/jobs` },
        ]}
      />

      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Tech &amp; Startup Jobs in {cityName}
          </h1>
          <p className="text-muted-foreground mt-2">
            {search
              ? `${total} active ${total === 1 ? "job" : "jobs"} matching "${search}" in ${cityName}`
              : total > 0
              ? `Showing ${startItem}–${endItem} of ${total} active positions in ${cityName}`
              : `No active, recently verified openings in ${cityName} right now — expired listings are automatically hidden.`}
          </p>
        </div>
        <Link
          href="/submit/job"
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Post a Job</span>
        </Link>
      </div>

      {/* Server-side GET Search & Filter Form */}
      <form
        method="get"
        action={`/${citySlug}/jobs`}
        className="mb-6 rounded-2xl border bg-card p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_150px_140px_140px_auto] gap-3 items-center"
      >
        <div className="relative">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            name="search"
            defaultValue={search || ""}
            placeholder={`Search role, skill, company in ${cityName}...`}
            aria-label={`Search jobs in ${cityName}`}
            className="w-full rounded-xl border bg-background pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        <select
          name="employmentType"
          defaultValue={employmentType || ""}
          aria-label="Filter by employment type"
          className="w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="">All Job Types</option>
          {EMPLOYMENT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>

        <select
          name="remoteType"
          defaultValue={remoteType || ""}
          aria-label="Filter by workplace type"
          className="w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="">All Workplaces</option>
          {REMOTE_TYPES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>

        <select
          name="sort"
          defaultValue={sort}
          aria-label="Sort jobs"
          className="w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="newest">Newest First</option>
          <option value="salary-high">Salary High–Low</option>
          <option value="salary-low">Salary Low–High</option>
        </select>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Search
          </button>
          {hasActiveFilters && (
            <Link
              href={`/${citySlug}/jobs`}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              title="Clear filters"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </Link>
          )}
        </div>
      </form>

      {/* Quick category links */}
      <div className="flex flex-wrap gap-2 mb-6 pb-6 border-b">
        <span className="text-sm font-medium text-muted-foreground mr-2 self-center">
          Popular roles:
        </span>
        {JOB_CATEGORIES.slice(0, 6).map((cat) => (
          <Link
            key={cat.slug}
            href={`/${citySlug}/jobs?search=${encodeURIComponent(cat.label)}`}
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              search?.toLowerCase() === cat.label.toLowerCase()
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            {cat.label}
          </Link>
        ))}
      </div>

      {/* Jobs grid or empty state */}
      {jobsList.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {jobsList.map((job: any) => (
              <JobCard key={job.id} {...job} citySlug={citySlug} />
            ))}
          </div>
          {totalPages > 1 && (
            <div className="mt-8 flex justify-center">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                baseUrl={`/${citySlug}/jobs`}
                searchParams={paginationSearchParams}
              />
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title={
            hasActiveFilters
              ? `No active jobs matching your filters in ${cityName}`
              : `No active jobs in ${cityName} right now`
          }
          description={
            hasActiveFilters
              ? `Try removing some filters or searching a broader keyword. Expired and unconfirmed listings are automatically excluded.`
              : `We automatically hide expired or unconfirmed roles older than our freshness window. Hiring teams in ${cityName} can post current openings directly.`
          }
          actionLabel={hasActiveFilters ? "Clear Filters" : `Explore ${cityName} Startups`}
          actionHref={hasActiveFilters ? `/${citySlug}/jobs` : `/${citySlug}/startups`}
          secondaryLabel="Post a Job"
          secondaryHref="/submit/job"
        />
      )}
    </div>
  );
}
