import Link from "next/link";
import { Building2, MapPin, Plus, Search, X } from "lucide-react";
import { CompanyCard } from "@/components/company-card";
import { EmptyState } from "@/components/empty-state";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Pagination } from "@/components/pagination";
import { SECTORS, ITEMS_PER_PAGE } from "@/lib/constants";
import { CANONICAL_COMPANY_CATEGORIES } from "@/lib/company-taxonomy";
import { StartupMap } from "@/components/startup-map";
import { getCompanies, getCompaniesBySector, getCompaniesByArea, getCityMapCompanies } from "@/lib/queries/companies";
import { getCityAreas } from "@/lib/cities";
import { sanitizeSearchQuery } from "@/lib/utils";
import type { City } from "@/types";

interface CityStartupsViewProps {
  city: City;
  sectorSlug?: string;
  areaSlug?: string;
  page?: number;
  search?: string;
  sort?: string;
  companyType?: string;
  hiring?: boolean;
}

export async function CityStartupsView({
  city,
  sectorSlug,
  areaSlug,
  page = 1,
  search: rawSearch,
  sort,
  companyType,
  hiring,
}: CityStartupsViewProps) {
  const cityId = city.id;
  const cityName = city.name;
  const citySlug = city.slug;
  const cityAreas = getCityAreas(citySlug);
  const search = sanitizeSearchQuery(rawSearch);

  const currentPage = Math.max(1, page);
  const hasActiveFilters = Boolean(search || companyType || hiring || (sort && sort !== "newest"));

  const [result, mapCompanies] = await Promise.all([
    sectorSlug && !hasActiveFilters
      ? getCompaniesBySector(sectorSlug, currentPage, cityId)
      : areaSlug && !hasActiveFilters
      ? getCompaniesByArea(areaSlug, currentPage, cityId)
      : getCompanies({
          cityId,
          page: currentPage,
          search,
          sort: sort as any,
          companyType,
          hiring,
          sector: sectorSlug ? SECTORS.find((s) => s.slug === sectorSlug)?.label : undefined,
          area: areaSlug ? areaSlug.replace(/-/g, " ") : undefined,
        }),
    currentPage === 1 && !search ? getCityMapCompanies(cityId, citySlug) : Promise.resolve([]),
  ]);

  const { companies: companyList, total, totalPages } = result;

  const lat = city.latitude ? parseFloat(city.latitude) : 21.1458;
  const lng = city.longitude ? parseFloat(city.longitude) : 79.0882;

  const currentSector = sectorSlug
    ? SECTORS.find((s) => s.slug === sectorSlug)
    : null;

  const breadcrumbs = [
    { label: cityName, href: `/${citySlug}` },
    { label: "Companies & Startups", href: `/${citySlug}/startups` },
  ];
  if (currentSector) {
    breadcrumbs.push({
      label: currentSector.label,
      href: `/${citySlug}/startups/${sectorSlug}`,
    });
  } else if (areaSlug) {
    breadcrumbs.push({
      label: areaSlug.replace(/-/g, " "),
      href: `/${citySlug}/areas/${areaSlug}`,
    });
  }

  const startItem = total > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, total);

  const paginationBaseUrl = sectorSlug
    ? `/${citySlug}/startups/${sectorSlug}`
    : areaSlug
    ? `/${citySlug}/areas/${areaSlug}`
    : `/${citySlug}/startups`;

  const paginationSearchParams: Record<string, string | undefined> = {};
  if (search) paginationSearchParams.search = search;
  if (sort && sort !== "newest") paginationSearchParams.sort = sort;
  if (companyType) paginationSearchParams.type = companyType;
  if (hiring) paginationSearchParams.hiring = "true";

  return (
    <div className="container-page py-8">
      <Breadcrumbs items={breadcrumbs} />

      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">
          {currentSector
            ? `${currentSector.label} Companies & Startups in ${cityName}`
            : areaSlug
            ? `Companies & Startups in ${areaSlug.replace(/-/g, " ")}, ${cityName}`
            : `Companies & Startups in ${cityName}`}
        </h1>
        <p className="text-muted-foreground mt-2 max-w-3xl">
          {search
            ? `${total} ${total === 1 ? "result" : "results"} matching "${search}" in ${cityName}.`
            : total > 0
            ? `Browse ${total} listed startups, IT companies, enterprises, and ecosystem organisations across ${cityName}, ${city.state}.`
            : `Exploring startups and technology companies across ${cityName}, ${city.state}.`}
        </p>
      </div>

      {/* Server-side GET Search & Filter Form */}
      <form
        method="get"
        action={paginationBaseUrl}
        className="mb-6 rounded-2xl border bg-card p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_190px_150px_auto_auto] gap-3 items-center"
      >
        <div className="relative">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            name="search"
            defaultValue={search || ""}
            placeholder={`Search ${cityName} company, sector, tech, or area...`}
            aria-label={`Search companies in ${cityName}`}
            className="w-full rounded-xl border bg-background pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        <select
          name="type"
          defaultValue={companyType || ""}
          aria-label="Filter by category"
          className="w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="">All Categories</option>
          {CANONICAL_COMPANY_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          name="sort"
          defaultValue={sort || "newest"}
          aria-label="Sort companies"
          className="w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="newest">Newest First</option>
          <option value="az">Name A–Z</option>
          <option value="za">Name Z–A</option>
          <option value="oldest">Oldest First</option>
        </select>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground px-2 cursor-pointer select-none whitespace-nowrap">
          <input
            type="checkbox"
            name="hiring"
            value="true"
            defaultChecked={Boolean(hiring)}
            className="h-4 w-4 rounded border accent-primary"
          />
          Hiring only
        </label>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Apply
          </button>
          {hasActiveFilters && (
            <Link
              href={paginationBaseUrl}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              title="Clear all filters"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </Link>
          )}
        </div>
      </form>

      {/* Sector filter bar */}
      <div className="flex flex-wrap gap-2 mb-6 pb-6 border-b">
        <span className="text-sm font-medium text-muted-foreground mr-2 self-center">
          Browse by sector:
        </span>
        <Link
          href={`/${citySlug}/startups`}
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            !sectorSlug
              ? "bg-primary text-primary-foreground font-semibold"
              : "border bg-card hover:bg-accent text-foreground"
          }`}
        >
          All
        </Link>
        {SECTORS.filter((s) => s.slug !== "other")
          .slice(0, 10)
          .map((sector) => (
            <Link
              key={sector.slug}
              href={`/${citySlug}/startups/${sector.slug}`}
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                sectorSlug === sector.slug
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "border bg-card hover:bg-accent text-muted-foreground hover:text-foreground"
              }`}
            >
              {sector.label}
            </Link>
          ))}
      </div>

      {/* Area quick links */}
      {cityAreas.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-8">
          <span className="text-sm font-medium text-muted-foreground mr-2 self-center">
            {cityName} Areas:
          </span>
          {cityAreas.slice(0, 8).map((area) => (
            <Link
              key={area.slug}
              href={`/${citySlug}/areas/${area.slug}`}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                areaSlug === area.slug
                  ? "bg-accent text-foreground font-semibold border-primary/50"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              <MapPin className="h-3 w-3" />
              {area.label}
            </Link>
          ))}
        </div>
      )}

      {/* Interactive Map — only on unfiltered first page */}
      {currentPage === 1 && !search && mapCompanies.length > 0 && (
        <div className="mb-10">
          <StartupMap
            cityName={cityName}
            citySlug={citySlug}
            center={[lng, lat]}
            zoom={11}
            companiesList={mapCompanies}
          />
        </div>
      )}

      {/* Company grid header with showing range */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            {currentSector
              ? `${currentSector.label} Companies (${total})`
              : search
              ? `Search Results (${total})`
              : `${companyType || "All Companies"} in ${cityName} (${total})`}
          </h2>
          {total > 0 && (
            <p className="text-xs text-muted-foreground mt-1">
              Showing {startItem}–{endItem} of {total} listings
            </p>
          )}
        </div>
        <Link
          href="/submit"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add a Company</span>
        </Link>
      </div>

      {/* Company grid */}
      {companyList.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {companyList.map((company: any) => (
              <CompanyCard key={company.slug} {...company} citySlug={citySlug} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex justify-center">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                baseUrl={paginationBaseUrl}
                searchParams={paginationSearchParams}
              />
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title={
            search
              ? `No companies matching "${search}" in ${cityName}`
              : `No companies found in ${cityName}${currentSector ? ` in ${currentSector.label}` : ""}`
          }
          description={
            search || hasActiveFilters
              ? `Try broadening your search keyword or clearing active filters to explore all listings in ${cityName}.`
              : `We don't have companies listed for this filter in ${cityName} yet. Help us grow the directory!`
          }
          actionLabel={`View all ${cityName} companies`}
          actionHref={`/${citySlug}/startups`}
          secondaryLabel={`Add a company in ${cityName}`}
          secondaryHref="/submit"
        />
      )}
    </div>
  );
}
