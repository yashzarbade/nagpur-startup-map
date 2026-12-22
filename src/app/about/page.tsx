import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Building2, Users, Rocket, ShieldCheck, GraduationCap, Flag, Clock } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "About Central India Tech — Nagpur, Indore & Bhopal Tech Ecosystem",
  description:
    "Central India Tech maps startups, IT companies, jobs, events, and ecosystem organisations across Nagpur, Indore, and Bhopal — with transparent verification and expiry policies.",
  alternates: { canonical: `${SITE.url}/about` },
  openGraph: {
    title: "About Central India Tech",
    description:
      "The regional technology ecosystem platform covering Nagpur, Indore, and Bhopal.",
    url: `${SITE.url}/about`,
  },
};

export default function AboutPage() {
  return (
    <div className="container-page py-8 max-w-4xl mx-auto">
      <Breadcrumbs items={[{ label: "About" }]} />

      <div className="my-8 text-center space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary">
          <MapPin className="h-3.5 w-3.5" /> Nagpur • Indore • Bhopal
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
          Central India&apos;s Tech Ecosystem, In One Place.
        </h1>
        <p className="text-muted-foreground text-base sm:text-lg max-w-2xl mx-auto">
          {SITE.name} maps, verifies, and connects startups, technology companies, founders, engineers, and innovation hubs across Nagpur, Indore, and Bhopal.
        </p>
      </div>

      <div className="space-y-12 mt-12">
        {/* Mission Card */}
        <div className="p-8 rounded-2xl border bg-card shadow-sm space-y-4">
          <h2 className="text-2xl font-bold">Our Mission</h2>
          <p className="text-muted-foreground leading-relaxed text-sm sm:text-base">
            For years, the story of Indian technology was told mostly through Bengaluru, Mumbai, Pune, and Hyderabad. Yet Central India — spanning Nagpur, Indore, and Bhopal — has deep engineering talent, premier institutions including IIT Indore, IIM Indore, VNIT Nagpur, IIM Nagpur, IIIT Nagpur, and MANIT Bhopal, and thriving IT hubs across MIHAN SEZ, Super Corridor, Crystal IT Park, and MP Nagar.
          </p>
          <p className="text-muted-foreground leading-relaxed text-sm sm:text-base">
            <strong>{SITE.name}</strong> (formerly launched as Nagpur Startup Map) exists to make the entire regional technology ecosystem discoverable, accurate, and trustworthy for founders, job seekers, students, and community leaders.
          </p>
        </div>

        {/* 3 Pillars */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="p-6 rounded-2xl border bg-card space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-600 flex items-center justify-center">
              <Building2 className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-base">Regional Directory &amp; Maps</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Startups, IT companies, enterprises, incubators, and government ecosystem organisations indexed by city, sector, and hub area.
            </p>
          </div>

          <div className="p-6 rounded-2xl border bg-card space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Rocket className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-base">Fresh Local Jobs</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Active roles and walk-in drives across Nagpur, Indore, and Bhopal, with automatic expiry for stale or closed openings.
            </p>
          </div>

          <div className="p-6 rounded-2xl border bg-card space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-base">Community &amp; Events</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Tracking meetups, hackathons, demo days, and founder gatherings across Central India&apos;s emerging tech corridors.
            </p>
          </div>
        </div>

        {/* Trust, Verification & Editorial Policy */}
        <div id="editorial-policy" className="p-8 rounded-2xl border bg-card shadow-sm space-y-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-primary" />
            <h2 className="text-2xl font-bold">Verification &amp; Editorial Transparency</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-6 text-sm">
            <div className="space-y-2">
              <h3 className="font-bold text-base">How Profiles Are Sourced</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Company profiles come from founder submissions, company claims, official public websites, and structured regional research. We clearly distinguish <strong>Verified</strong> (supported by a documented verification source), <strong>Claimed</strong>, <strong>Community Submitted</strong>, and <strong>Pending Verification</strong> records — we never claim every imported record is independently verified.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-base flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-primary" /> How Jobs Are Reviewed &amp; Expired
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Jobs respect explicit application deadlines (<code>validThrough</code>) and a 30-day freshness window for roles without an expiry date. Expired or unconfirmed jobs are automatically removed from active listings, sitemaps, and JobPosting structured data while preserved historically.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-base flex items-center gap-1.5">
                <Flag className="h-4 w-4 text-primary" /> Corrections &amp; Duplicate Reports
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Spot an outdated listing, misclassified organisation, or potential duplicate? Use the report link on any company or job page, or contact us via{" "}
                <Link href="/contact?subject=data" className="text-primary hover:underline">
                  the data correction form
                </Link>.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-base">Sponsored Placements</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Paid promotions and sponsored banners are always clearly labeled as <strong>Sponsored</strong> and use <code>rel=&quot;sponsored&quot;</code> attributes. Sponsorship does not imply verification and never buys search ranking credit.
              </p>
            </div>
          </div>
        </div>

        {/* Regional Pillars */}
        <div className="p-8 rounded-2xl border bg-card shadow-sm space-y-6">
          <h2 className="text-2xl font-bold">Regional Technology Hubs</h2>

          <div className="grid sm:grid-cols-3 gap-6 text-sm">
            <div className="space-y-2">
              <h3 className="font-bold text-base flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-primary" />
                <Link href="/nagpur" className="hover:text-primary transition-colors">Nagpur</Link>
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                MIHAN SEZ, IT Park, VNIT, IIM Nagpur, and IIIT Nagpur powering enterprise IT and AI/SaaS product teams in Maharashtra.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Building2 className="h-4 w-4 text-primary" />
                <Link href="/indore" className="hover:text-primary transition-colors">Indore</Link>
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Super Corridor, Crystal IT Park, IIT Indore, and IIM Indore driving one of Central India&apos;s fastest-growing SaaS and startup ecosystems.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-base flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                <Link href="/bhopal" className="hover:text-primary transition-colors">Bhopal</Link>
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                MP Nagar, Arera Colony, STPI Bhopal, B-Nest Foundation, and MANIT Bhopal building an expanding software and deeptech community.
              </p>
            </div>
          </div>
        </div>

        {/* Call to Action */}
        <div className="p-8 rounded-2xl bg-primary text-primary-foreground text-center space-y-4 shadow-lg">
          <h2 className="text-2xl font-bold">Be Part of Central India&apos;s Tech Story</h2>
          <p className="text-xs sm:text-sm text-primary-foreground/90 max-w-lg mx-auto">
            Whether you&apos;re a founder in Nagpur, Indore, or Bhopal, an engineer seeking your next role, or an event organizer — help keep the ecosystem directory accurate.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/submit"
              className="px-5 py-2.5 rounded-xl bg-background text-foreground font-semibold text-xs hover:bg-background/90 transition-colors shadow-sm"
            >
              Add Your Company
            </Link>
            <Link
              href="/nagpur/startups"
              className="px-5 py-2.5 rounded-xl border border-primary-foreground/30 text-primary-foreground font-semibold text-xs hover:bg-primary-foreground/10 transition-colors"
            >
              Explore Directory
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
