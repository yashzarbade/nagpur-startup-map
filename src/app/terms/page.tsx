import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: `Terms of Service | ${SITE.name}`,
  description: `Terms of service and directory submission guidelines for ${SITE.name}.`,
  alternates: { canonical: `${SITE.url}/terms` },
};

export default function TermsPage() {
  return (
    <div className="container-page py-8 max-w-3xl mx-auto">
      <Breadcrumbs items={[{ label: "Terms of Service" }]} />

      <div className="my-8 space-y-2">
        <h1 className="text-3xl font-bold">Terms of Service</h1>
        <p className="text-xs text-muted-foreground">Last updated: December 2026</p>
      </div>

      <div className="prose prose-sm dark:prose-invert max-w-none space-y-4 text-muted-foreground text-sm leading-relaxed">
        <p>
          By accessing or using {SITE.name}, you agree to comply with and be bound by these terms.
        </p>

        <h2 className="text-lg font-bold text-foreground pt-4">1. Directory Submissions</h2>
        <p>
          Users submitting companies, job openings, events, or founder profiles agree to provide truthful and accurate information. We reserve the right to review, edit, classify, reject, or remove any submission that violates community guidelines, contains misleading claims, or lacks relevance to the Central India (Nagpur, Indore, and Bhopal) tech ecosystem.
        </p>

        <h2 className="text-lg font-bold text-foreground pt-4">2. Intellectual Property</h2>
        <p>
          All company logos, trademarks, and brand assets displayed on the platform belong to their respective owners. {SITE.name} uses these marks solely for identification and directory categorization purposes under nominative fair use.
        </p>

        <h2 className="text-lg font-bold text-foreground pt-4">3. Sponsored Placements</h2>
        <p>
          Paid promotional slots and featured placements are clearly labeled as sponsored and use <code>rel=&quot;sponsored&quot;</code> link attributes. Paid placement does not imply independent verification and does not guarantee search engine rankings.
        </p>

        <h2 className="text-lg font-bold text-foreground pt-4">4. Disclaimer</h2>
        <p>
          While we review and verify listings using documented sources where available, {SITE.name} does not guarantee the financial viability, legal standing, or employment terms of any listed company. Job seekers should perform their own due diligence before accepting employment.
        </p>
      </div>
    </div>
  );
}
