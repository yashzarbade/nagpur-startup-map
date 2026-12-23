import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, ArrowRight, Plus } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { BlogListingClient } from "@/components/blog/blog-listing-client";
import { getAllPublishedPosts } from "@/lib/blog";
import { getArticleReadingMeta } from "@/lib/blog-toc";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: `Blog — Insights on Nagpur, Indore & Bhopal Tech Ecosystems`,
  description:
    "In-depth guides on startups, IT corridors, software jobs, walk-in drives, and ecosystem verification across Nagpur, Indore, and Bhopal.",
  alternates: {
    canonical: `${SITE.url}/blog`,
  },
  openGraph: {
    type: "website",
    title: `Central India Tech Blog — Startups, Jobs & Ecosystem Guides`,
    description:
      "Read practical guides on Central India's growing technology ecosystems across Nagpur, Indore, and Bhopal.",
    url: `${SITE.url}/blog`,
    siteName: SITE.name,
  },
  twitter: {
    card: "summary_large_image",
    title: `Central India Tech Blog`,
    description:
      "Guides and insights covering Nagpur, Indore, and Bhopal startups, IT companies, and tech careers.",
  },
};

export default function BlogPage() {
  const posts = getAllPublishedPosts().map((post) => ({
    ...post,
    readingTimeMinutes: getArticleReadingMeta(post.slug).readingTimeMinutes,
  }));

  const categories = Array.from(new Set(posts.map((p) => p.category)));

  return (
    <div className="container-page py-8 sm:py-12">
      <Breadcrumbs items={[{ label: "Blog" }]} />

      {/* Header */}
      <header className="mt-4 mb-10 max-w-3xl space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full border bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
          <BookOpen className="h-3.5 w-3.5" />
          <span>Central India Tech Editorial</span>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl text-foreground">
          Tech &amp; Startup Insights Across{" "}
          <span className="text-gradient">Central India</span>
        </h1>

        <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
          Guides, career playbooks, and ecosystem reports covering startups, IT hubs, and technology hiring across Nagpur, Indore, and Bhopal.
        </p>
      </header>

      {/* Listing with client-side search/category filter + static initial HTML */}
      <BlogListingClient posts={posts} categories={categories} />

      {/* Bottom CTA */}
      <section className="mt-16 rounded-3xl border bg-gradient-to-r from-primary/10 via-primary/5 to-background p-8 sm:p-12 text-center max-w-4xl mx-auto">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Explore the Live Directories
        </h2>
        <p className="mt-2 text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
          Browse startups, IT companies, active job openings, and tech hubs across Central India.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/nagpur/startups"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <span>Nagpur Hub</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/indore/startups"
            className="inline-flex items-center gap-1.5 rounded-xl border bg-card px-5 py-2.5 text-sm font-semibold hover:bg-accent transition-colors"
          >
            Indore Hub
          </Link>
          <Link
            href="/bhopal/startups"
            className="inline-flex items-center gap-1.5 rounded-xl border bg-card px-5 py-2.5 text-sm font-semibold hover:bg-accent transition-colors"
          >
            Bhopal Hub
          </Link>
          <Link
            href="/submit/startup"
            className="inline-flex items-center gap-1.5 rounded-xl border border-dashed px-5 py-2.5 text-sm font-semibold text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Startup
          </Link>
        </div>
      </section>
    </div>
  );
}

