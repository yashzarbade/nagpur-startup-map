import React from "react";
import Link from "next/link";
import Image from "next/image";
import type { MDXComponents } from "mdx/types";
import { slugifyHeading } from "@/lib/blog-toc";

function extractText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join("");
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return "";
}

export const mdxArticleComponents: MDXComponents = {
  h2: ({ children, id, ...props }) => {
    const computedId = id || slugifyHeading(extractText(children));
    return (
      <h2
        id={computedId}
        className="scroll-mt-24 text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-10 mb-4 pb-2 border-b border-border/60"
        {...props}
      >
        <a
          href={`#${computedId}`}
          className="no-underline hover:text-primary transition-colors"
        >
          {children}
        </a>
      </h2>
    );
  },
  h3: ({ children, id, ...props }) => {
    const computedId = id || slugifyHeading(extractText(children));
    return (
      <h3
        id={computedId}
        className="scroll-mt-24 text-xl sm:text-2xl font-semibold tracking-tight text-foreground mt-8 mb-3"
        {...props}
      >
        <a
          href={`#${computedId}`}
          className="no-underline hover:text-primary transition-colors"
        >
          {children}
        </a>
      </h3>
    );
  },
  p: ({ children, ...props }) => (
    <p
      className="text-base sm:text-[1.0625rem] leading-7 sm:leading-8 text-muted-foreground mb-5"
      {...props}
    >
      {children}
    </p>
  ),
  ul: ({ children, ...props }) => (
    <ul
      className="my-5 ml-6 list-disc space-y-2 text-base leading-7 text-muted-foreground marker:text-primary"
      {...props}
    >
      {children}
    </ul>
  ),
  ol: ({ children, ...props }) => (
    <ol
      className="my-5 ml-6 list-decimal space-y-2 text-base leading-7 text-muted-foreground marker:font-semibold marker:text-primary"
      {...props}
    >
      {children}
    </ol>
  ),
  li: ({ children, ...props }) => (
    <li className="pl-1" {...props}>
      {children}
    </li>
  ),
  blockquote: ({ children, ...props }) => (
    <blockquote
      className="my-6 rounded-r-xl border-l-4 border-primary bg-primary/5 px-5 py-4 text-sm sm:text-base italic text-foreground [&>p]:mb-0 [&>p]:text-foreground/90"
      {...props}
    >
      {children}
    </blockquote>
  ),
  a: ({ href = "", children, ...props }) => {
    const isInternal = href.startsWith("/") || href.startsWith("#");
    if (isInternal) {
      return (
        <Link
          href={href}
          className="font-medium text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary transition-colors"
        >
          {children}
        </Link>
      );
    }
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary transition-colors"
        {...props}
      >
        {children}
      </a>
    );
  },
  strong: ({ children, ...props }) => (
    <strong className="font-semibold text-foreground" {...props}>
      {children}
    </strong>
  ),
  table: ({ children, ...props }) => (
    <div className="my-6 w-full overflow-x-auto rounded-xl border bg-card shadow-2xs">
      <table className="w-full border-collapse text-left text-sm" {...props}>
        {children}
      </table>
    </div>
  ),
  thead: ({ children, ...props }) => (
    <thead className="bg-muted/60 border-b text-foreground" {...props}>
      {children}
    </thead>
  ),
  tbody: ({ children, ...props }) => (
    <tbody className="divide-y divide-border/60" {...props}>
      {children}
    </tbody>
  ),
  tr: ({ children, ...props }) => (
    <tr className="transition-colors hover:bg-muted/30" {...props}>
      {children}
    </tr>
  ),
  th: ({ children, ...props }) => (
    <th
      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-foreground whitespace-nowrap"
      {...props}
    >
      {children}
    </th>
  ),
  td: ({ children, ...props }) => (
    <td className="px-4 py-3 text-sm text-muted-foreground align-top" {...props}>
      {children}
    </td>
  ),
  code: ({ children, ...props }) => (
    <code
      className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.875em] text-foreground"
      {...props}
    >
      {children}
    </code>
  ),
  pre: ({ children, ...props }) => (
    <pre
      className="my-6 overflow-x-auto rounded-xl border bg-muted/60 p-4 font-mono text-sm leading-6 text-foreground"
      {...props}
    >
      {children}
    </pre>
  ),
  hr: (props) => <hr className="my-8 border-border/70" {...props} />,
  img: ({ src, alt, width, height }) => {
    if (!src) return null;
    const parsedWidth = Number(width) || 1200;
    const parsedHeight = Number(height) || 675;
    return (
      <span className="my-6 block overflow-hidden rounded-2xl border bg-muted/30">
        <Image
          src={src}
          alt={alt || "Article illustration"}
          width={parsedWidth}
          height={parsedHeight}
          sizes="(max-width: 768px) 100vw, 800px"
          className="h-auto w-full object-cover"
        />
      </span>
    );
  },
};

