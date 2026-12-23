import type { ComponentType } from "react";
import type { MDXComponents } from "mdx/types";

type MdxModule = {
  default: ComponentType<{ components?: MDXComponents }>;
};

/**
 * Safe, explicit slug-to-MDX dynamic import mapping.
 * Avoids arbitrary filesystem path imports so unknown slugs strictly 404
 * and Next.js Turbopack bundles every registered article cleanly at build time.
 *
 * When adding a new article:
 * 1. Create `content/blog/<slug>.mdx`
 * 2. Add metadata to `src/lib/blog.ts`
 * 3. Add one entry below matching the exact slug.
 */
export const BLOG_CONTENT_MAP: Record<string, () => Promise<MdxModule>> = {
  "top-it-companies-in-nagpur-freshers-experienced-2027": () =>
    import("../../content/blog/top-it-companies-in-nagpur-freshers-experienced-2027.mdx"),
  "central-india-tech-ecosystem-guide-2026": () =>
    import("../../content/blog/central-india-tech-ecosystem-guide-2026.mdx"),
  "finding-software-jobs-in-nagpur-indore-bhopal": () =>
    import("../../content/blog/finding-software-jobs-in-nagpur-indore-bhopal.mdx"),
  "how-startups-get-listed-and-verified": () =>
    import("../../content/blog/how-startups-get-listed-and-verified.mdx"),
};

export async function loadBlogMdxComponent(slug: string) {
  const loader = BLOG_CONTENT_MAP[slug];
  if (!loader) return null;
  const mod = await loader();
  return mod.default;
}

