import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { getAllPublishedPosts, getPublishedPostBySlug, getRelatedPosts } from "../src/lib/blog";
import { BLOG_CONTENT_MAP } from "../src/lib/blog-content";
import {
  slugifyHeading,
  extractTocFromMdx,
  calculateReadingTimeMinutes,
  getArticleReadingMeta,
} from "../src/lib/blog-toc";

test("every published blog post has matching MDX content map entry, file, and featured image", () => {
  const posts = getAllPublishedPosts();
  assert.ok(posts.length >= 3, "Expected at least 3 published posts");

  const slugs = new Set<string>();
  for (const post of posts) {
    assert.ok(!slugs.has(post.slug), `Duplicate slug: ${post.slug}`);
    slugs.add(post.slug);

    assert.ok(
      typeof BLOG_CONTENT_MAP[post.slug] === "function",
      `Missing BLOG_CONTENT_MAP entry for ${post.slug}`
    );

    const mdxPath = path.join(process.cwd(), "content", "blog", `${post.slug}.mdx`);
    assert.ok(fs.existsSync(mdxPath), `Missing MDX file: ${mdxPath}`);

    const imagePath = path.join(process.cwd(), "public", post.featuredImage.replace(/^\//, ""));
    assert.ok(fs.existsSync(imagePath), `Missing featured image: ${imagePath}`);

    assert.ok(post.seoDescription.length >= 50, `SEO description too short for ${post.slug}`);
    assert.ok(post.featuredImageAlt.length >= 15, `Alt text too short for ${post.slug}`);

    const meta = getArticleReadingMeta(post.slug);
    assert.ok(meta.readingTimeMinutes >= 1);
    assert.ok(meta.toc.length >= 3, `Expected TOC headings for ${post.slug}`);
  }
});

test("unknown blog slugs return undefined and are absent from content map", () => {
  assert.equal(getPublishedPostBySlug("non-existent-article-xyz"), undefined);
  assert.equal(BLOG_CONTENT_MAP["non-existent-article-xyz"], undefined);
});

test("slugifyHeading, extractTocFromMdx, and calculateReadingTimeMinutes work accurately", () => {
  assert.equal(slugifyHeading("Nagpur: MIHAN SEZ & IT Park"), "nagpur-mihan-sez-it-park");
  const sample = `
## Regional Snapshot

Some text explaining Nagpur, Indore, and Bhopal.

### Key Clusters

More details here.

\`\`\`md
## Ignored Inside Code Block
\`\`\`
`;
  const toc = extractTocFromMdx(sample);
  assert.equal(toc.length, 2);
  assert.equal(toc[0].id, "regional-snapshot");
  assert.equal(toc[0].level, 2);
  assert.equal(toc[1].id, "key-clusters");
  assert.equal(toc[1].level, 3);
  assert.ok(calculateReadingTimeMinutes(sample) >= 1);
});

test("getRelatedPosts excludes current post and returns matching published posts", () => {
  const related = getRelatedPosts("central-india-tech-ecosystem-guide-2026", 3);
  assert.ok(related.length >= 1);
  assert.ok(related.every((p) => p.slug !== "central-india-tech-ecosystem-guide-2026"));
});

