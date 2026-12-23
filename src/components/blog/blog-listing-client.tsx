"use client";

import * as React from "react";
import { Search, X, ChevronLeft, ChevronRight } from "lucide-react";
import type { BlogPost } from "@/types/blog";
import { BLOG_POSTS_PER_PAGE } from "@/lib/blog";
import { BlogCard } from "./blog-card";

interface BlogPostWithMeta extends BlogPost {
  readingTimeMinutes: number;
}

interface BlogListingClientProps {
  posts: BlogPostWithMeta[];
  categories: string[];
}

export function BlogListingClient({ posts, categories }: BlogListingClientProps) {
  const [query, setQuery] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<string>("All");
  const [currentPage, setCurrentPage] = React.useState(1);

  const filteredPosts = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesCategory =
        selectedCategory === "All" || post.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [posts, query, selectedCategory]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / BLOG_POSTS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const showFeaturedBanner =
    selectedCategory === "All" && !query.trim() && safePage === 1 && filteredPosts.length > 0;

  const featuredPost = showFeaturedBanner
    ? filteredPosts.find((p) => p.featured) || filteredPosts[0]
    : null;

  const gridSource = featuredPost
    ? filteredPosts.filter((p) => p.slug !== featuredPost.slug)
    : filteredPosts;

  const startIndex = (safePage - 1) * BLOG_POSTS_PER_PAGE;
  const paginatedGrid = gridSource.slice(startIndex, startIndex + BLOG_POSTS_PER_PAGE);

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    setCurrentPage(1);
  };

  const handleQueryChange = (val: string) => {
    setQuery(val);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setQuery("");
    setSelectedCategory("All");
    setCurrentPage(1);
  };

  return (
    <div className="space-y-10">
      {/* Search + Category Filter Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {["All", ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === cat
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Search articles, cities, topics..."
            aria-label="Search blog articles"
            className="w-full rounded-xl border bg-background pl-9 pr-8 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => handleQueryChange("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Featured Article */}
      {featuredPost && (
        <section aria-label="Featured article">
          <BlogCard
            post={featuredPost}
            readingTimeMinutes={featuredPost.readingTimeMinutes}
            featured
          />
        </section>
      )}

      {/* Article Grid */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-12 text-center space-y-3">
          <h2 className="text-lg font-bold text-foreground">No matching articles found</h2>
          <p className="text-sm text-muted-foreground">
            Try another keyword or reset your category filter.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-2 inline-flex items-center rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Show All Articles
          </button>
        </div>
      ) : paginatedGrid.length > 0 ? (
        <section aria-label="Latest articles" className="space-y-6">
          {featuredPost && (
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold tracking-tight">Latest Articles</h2>
              <span className="text-xs text-muted-foreground">
                {filteredPosts.length} published {filteredPosts.length === 1 ? "article" : "articles"}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {paginatedGrid.map((post) => (
              <BlogCard
                key={post.slug}
                post={post}
                readingTimeMinutes={post.readingTimeMinutes}
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* Pagination (shown automatically as article count grows) */}
      {totalPages > 1 && (
        <nav
          aria-label="Blog pagination"
          className="flex items-center justify-center gap-2 pt-4"
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-xl border bg-card px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-accent disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </button>
          <span className="px-3 text-xs text-muted-foreground">
            Page <strong className="text-foreground">{safePage}</strong> of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 rounded-xl border bg-card px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-accent disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </nav>
      )}
    </div>
  );
}

