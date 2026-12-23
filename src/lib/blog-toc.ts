import fs from "node:fs";
import path from "node:path";
import type { TocItem } from "@/types/blog";

/**
 * Deterministic heading slugifier shared between TOC extraction and
 * custom MDX heading components so anchor links always match exactly.
 */
export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[`*_~]/g, "")
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Strip MDX/Markdown syntax to estimate plain-text reading time accurately.
 */
function stripMarkdown(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^import\s.+$/gm, " ")
    .replace(/^export\s.+$/gm, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function calculateReadingTimeMinutes(rawMdx: string): number {
  const words = stripMarkdown(rawMdx).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 210));
}

export function extractTocFromMdx(rawMdx: string): TocItem[] {
  const items: TocItem[] = [];
  const seenIds = new Map<string, number>();
  const withoutCodeBlocks = rawMdx.replace(/```[\s\S]*?```/g, "");
  const lines = withoutCodeBlocks.split(/\r?\n/);

  for (const line of lines) {
    const match = line.match(/^(#{2,3})\s+(.+?)\s*$/);
    if (!match) continue;
    const level = match[1].length as 2 | 3;
    const cleanText = match[2]
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[`*_~]/g, "")
      .trim();

    if (!cleanText) continue;

    const baseId = slugifyHeading(cleanText);
    const count = seenIds.get(baseId) ?? 0;
    seenIds.set(baseId, count + 1);
    const id = count === 0 ? baseId : `${baseId}-${count}`;

    items.push({ id, text: cleanText, level });
  }

  return items;
}

/**
 * Server-only helper that reads a trusted, registered article's MDX source
 * to compute table of contents and reading time at build time.
 * Only call with slugs validated against the explicit blog registry.
 */
export function getArticleReadingMeta(slug: string): {
  readingTimeMinutes: number;
  toc: TocItem[];
} {
  // Defense-in-depth: disallow path separators
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return { readingTimeMinutes: 1, toc: [] };
  }

  const filePath = path.join(process.cwd(), "content", "blog", `${slug}.mdx`);
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    return {
      readingTimeMinutes: calculateReadingTimeMinutes(raw),
      toc: extractTocFromMdx(raw),
    };
  } catch {
    return { readingTimeMinutes: 1, toc: [] };
  }
}

