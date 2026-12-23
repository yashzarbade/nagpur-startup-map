export const BLOG_CATEGORIES = [
  "Ecosystem Guide",
  "Careers",
  "Founders",
  "Industry Insights",
] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export interface BlogAuthor {
  name: string;
  role: string;
}

export interface BlogCityLink {
  label: string;
  href: string;
  description: string;
}

export interface BlogPost {
  /** URL slug matching the MDX filename in content/blog/<slug>.mdx */
  slug: string;
  /** Visible H1 title of the article */
  title: string;
  /** Optional SEO <title> override (defaults to title) */
  seoTitle?: string;
  /** Short excerpt shown on cards and article intro */
  excerpt: string;
  /** Meta description for search engines and social sharing */
  seoDescription: string;
  /** Category badge for filtering and organization */
  category: BlogCategory;
  /** Topic tags for related article matching */
  tags: string[];
  /** Author information */
  author: BlogAuthor;
  /** ISO date string (YYYY-MM-DD) */
  publishedAt: string;
  /** ISO date string (YYYY-MM-DD) when meaningfully updated */
  updatedAt?: string;
  /** Path inside public/, e.g. /images/blog/example.png */
  featuredImage: string;
  /** Descriptive alt text for featured image */
  featuredImageAlt: string;
  /** Image dimensions for Next.js Image optimization & zero CLS */
  featuredImageWidth: number;
  featuredImageHeight: number;
  /** Pin to featured spot on /blog */
  featured?: boolean;
  /** Optional canonical URL override */
  canonicalUrl?: string;
  /** Optional Schema.org Place metadata for BlogPosting.about */
  aboutPlace?: {
    name: string;
    addressLocality: string;
    addressRegion: string;
    addressCountry: string;
  };
  /** Only published posts appear on /blog, /blog/[slug], and sitemap.xml */
  published: boolean;
  /** Contextual internal links to Central India Tech city hubs & job boards */
  relatedCityLinks?: BlogCityLink[];
}

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

