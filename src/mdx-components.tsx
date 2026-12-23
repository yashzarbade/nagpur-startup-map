import type { MDXComponents } from "mdx/types";
import { mdxArticleComponents } from "@/components/blog/mdx-article-components";

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    ...mdxArticleComponents,
    ...components,
  };
}

