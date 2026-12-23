import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  Calendar,
  Clock,
  ArrowLeft,
  ArrowRight,
  List,
  MapPin,
  User,
  RefreshCw,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { BlogCard } from "@/components/blog/blog-card";
import { mdxArticleComponents } from "@/components/blog/mdx-article-components";
import {
  getAllPublishedPosts,
  getPublishedPostBySlug,
  getRelatedPosts,
} from "@/lib/blog";
import { loadBlogMdxComponent } from "@/lib/blog-content";
import { getArticleReadingMeta } from "@/lib/blog-toc";
import { SITE } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

type Props = {
  params: Promise<{ slug: string }>;
};

// Strictly static: unknown slugs return a proper 404
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPublishedPosts().map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPublishedPostBySlug(slug);
  if (!post) {
    return {
      title: "Article Not Found",
      robots: { index: false, follow: false },
    };
  }

  const canonicalUrl = post.canonicalUrl || `${SITE.url}/blog/${post.slug}`;
  const ogImageUrl = `${SITE.url}${post.featuredImage}`;
  const metaTitle = post.seoTitle || post.title;

  return {
    title: metaTitle,
    description: post.seoDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    authors: [{ name: post.author.name }],
    keywords: post.tags,
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      type: "article",
      url: canonicalUrl,
      siteName: SITE.name,
      title: metaTitle,
      description: post.seoDescription,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt || post.publishedAt,
      authors: [post.author.name],
      tags: post.tags,
      images: [
        {
          url: ogImageUrl,
          width: post.featuredImageWidth,
          height: post.featuredImageHeight,
          alt: post.featuredImageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: SITE.twitter,
      creator: SITE.twitter,
      title: metaTitle,
      description: post.seoDescription,
      images: [ogImageUrl],
    },
  };
}

export default async function BlogArticlePage({ params }: Props) {
  const { slug } = await params;
  const post = getPublishedPostBySlug(slug);
  if (!post) {
    notFound();
  }

  const MdxContent = await loadBlogMdxComponent(slug);
  if (!MdxContent) {
    notFound();
  }

  const { readingTimeMinutes, toc } = getArticleReadingMeta(slug);
  const relatedPosts = getRelatedPosts(slug, 3).map((rp) => ({
    ...rp,
    readingTimeMinutes: getArticleReadingMeta(rp.slug).readingTimeMinutes,
  }));

  const canonicalUrl = post.canonicalUrl || `${SITE.url}/blog/${post.slug}`;
  const ogImageUrl = `${SITE.url}${post.featuredImage}`;

  // BlogPosting JSON-LD only — BreadcrumbList JSON-LD is already emitted once by <Breadcrumbs />
  const blogPostingSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seoDescription,
    url: canonicalUrl,
    image: [ogImageUrl],
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    author: {
      "@type": "Organization",
      name: post.author.name,
      url: SITE.url,
    },
    publisher: {
      "@type": "Organization",
      name: SITE.name,
      url: SITE.url,
      logo: {
        "@type": "ImageObject",
        url: `${SITE.url}/favicon.svg`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
    ...(post.aboutPlace
      ? {
          about: {
            "@type": "Place",
            name: post.aboutPlace.name,
            address: {
              "@type": "PostalAddress",
              addressLocality: post.aboutPlace.addressLocality,
              addressRegion: post.aboutPlace.addressRegion,
              addressCountry: post.aboutPlace.addressCountry,
            },
          },
        }
      : {}),
    articleSection: post.category,
    keywords: post.tags.join(", "),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(blogPostingSchema).replace(/</g, "\\u003c"),
        }}
      />

      <article className="container-page py-8 sm:py-10">
        <Breadcrumbs
          items={[
            { label: "Blog", href: "/blog" },
            { label: post.title },
          ]}
        />

        {/* Back Link */}
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to all articles
        </Link>

        {/* Article Header */}
        <header className="max-w-4xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              {post.category}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              {readingTimeMinutes} min read
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-foreground">
            {post.title}
          </h1>

          <p className="text-base sm:text-xl text-muted-foreground leading-relaxed">
            {post.excerpt}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs sm:text-sm text-muted-foreground border-t">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <User className="h-4 w-4 text-primary" />
              {post.author.name}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              Published{" "}
              <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            </span>
            {post.updatedAt && post.updatedAt !== post.publishedAt && (
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw className="h-3.5 w-3.5" />
                Updated{" "}
                <time dateTime={post.updatedAt}>{formatDate(post.updatedAt)}</time>
              </span>
            )}
          </div>
        </header>

        {/* Featured Image */}
        <figure className="mt-8 mb-10 max-w-4xl overflow-hidden rounded-3xl border bg-muted shadow-xs">
          <Image
            src={post.featuredImage}
            alt={post.featuredImageAlt}
            width={post.featuredImageWidth}
            height={post.featuredImageHeight}
            priority
            sizes="(max-width: 1024px) 100vw, 896px"
            className="h-auto w-full object-cover"
          />
        </figure>

        {/* Main Content + Sticky Table of Contents */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-10 max-w-6xl items-start">
          {/* Article Body */}
          <div className="min-w-0">
            {/* Mobile collapsible TOC */}
            {toc.length > 0 && (
              <details className="mb-8 rounded-2xl border bg-muted/30 p-4 lg:hidden">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-foreground">
                  <List className="h-4 w-4 text-primary" />
                  Table of Contents
                </summary>
                <nav aria-label="Table of contents" className="mt-3 space-y-1.5">
                  {toc.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      className={`block text-sm text-muted-foreground hover:text-primary transition-colors ${
                        item.level === 3 ? "pl-4 text-xs" : "font-medium"
                      }`}
                    >
                      {item.text}
                    </a>
                  ))}
                </nav>
              </details>
            )}

            <div className="max-w-[72ch]">
              <MdxContent components={mdxArticleComponents} />
            </div>

            {/* Tags */}
            {post.tags.length > 0 && (
              <div className="mt-10 pt-6 border-t flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground mr-1">
                  Topics:
                </span>
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Contextual City Directory & Jobs Links */}
            {post.relatedCityLinks && post.relatedCityLinks.length > 0 && (
              <section
                aria-label="Explore related directories"
                className="mt-10 rounded-2xl border bg-card p-6 space-y-4"
              >
                <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-primary" />
                  Explore on {SITE.name}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {post.relatedCityLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="group rounded-xl border bg-muted/20 p-4 hover:border-primary/50 hover:bg-muted/40 transition-colors"
                    >
                      <div className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors flex items-center justify-between">
                        <span>{link.label}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {link.description}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Natural Platform CTA */}
            <section className="mt-10 rounded-3xl border bg-gradient-to-r from-primary/10 via-primary/5 to-background p-7 sm:p-9">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                Discover Central India&apos;s Tech Ecosystem
              </h2>
              <p className="mt-2 text-sm text-muted-foreground max-w-xl leading-relaxed">
                Explore company directories, active jobs, walk-in drives, and ecosystem organisations across Nagpur, Indore, and Bhopal on {SITE.name}.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/nagpur/startups"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-xs sm:text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Browse Directories
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/submit/startup"
                  className="inline-flex items-center gap-1.5 rounded-xl border bg-card px-5 py-2.5 text-xs sm:text-sm font-semibold hover:bg-accent transition-colors"
                >
                  Add Your Startup
                </Link>
              </div>
            </section>
          </div>

          {/* Desktop Sticky Sidebar TOC */}
          {toc.length > 0 && (
            <aside className="hidden lg:block sticky top-24 space-y-6">
              <div className="rounded-2xl border bg-card p-5 shadow-2xs">
                <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                  <List className="h-3.5 w-3.5 text-primary" />
                  On this page
                </h2>
                <nav aria-label="Table of contents" className="space-y-2">
                  {toc.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      className={`block text-xs leading-snug text-muted-foreground hover:text-primary transition-colors ${
                        item.level === 3 ? "pl-3" : "font-medium"
                      }`}
                    >
                      {item.text}
                    </a>
                  ))}
                </nav>
              </div>
            </aside>
          )}
        </div>

        {/* Related Articles */}
        {relatedPosts.length > 0 && (
          <section className="mt-16 pt-12 border-t">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold tracking-tight">Related Articles</h2>
              <Link
                href="/blog"
                className="text-sm font-semibold text-primary hover:underline flex items-center gap-1"
              >
                All Articles
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedPosts.map((rp) => (
                <BlogCard
                  key={rp.slug}
                  post={rp}
                  readingTimeMinutes={rp.readingTimeMinutes}
                />
              ))}
            </div>
          </section>
        )}
      </article>
    </>
  );
}

