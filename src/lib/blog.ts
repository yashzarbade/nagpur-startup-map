import type { BlogPost } from "@/types/blog";

/**
 * Central Blog Registry — single source of truth for all blog metadata.
 *
 * To publish a new article:
 * 1. Create `content/blog/<slug>.mdx`
 * 2. Add its metadata object to `BLOG_POSTS` below
 * 3. Add its dynamic import entry in `src/lib/blog-content.ts`
 * 4. Add its featured image inside `public/images/blog/`
 * 5. Commit and push to GitHub — Vercel builds it statically via SSG.
 */
export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "top-it-companies-in-nagpur-freshers-experienced-2027",
    title: "Top IT Companies in Nagpur for Freshers and Experienced Professionals (2027)",
    seoTitle: "Top IT Companies in Nagpur for Freshers & Pros (2027)",
    excerpt:
      "A researched, verified guide to 25+ established IT service providers, product-based software firms, and emerging tech companies in Nagpur—covering MIHAN SEZ, MIDC IT Park (Parsodi), fresher hiring tracks, and actionable job-hunting strategies for 2027.",
    seoDescription:
      "Explore 25+ verified IT companies in Nagpur across MIHAN SEZ and IT Park. Discover tech startups, fresher hiring routes, salaries, and career links for 2027.",
    category: "Careers",
    tags: [
      "Nagpur IT Companies",
      "MIHAN SEZ",
      "Nagpur IT Park",
      "Fresher IT Jobs",
      "Central India Tech",
      "Nagpur Startups",
      "Software Engineering Careers",
    ],
    author: {
      name: "Central India Tech Editorial Team",
      role: "Ecosystem Research Team",
    },
    publishedAt: "2026-12-23",
    updatedAt: "2026-12-23",
    canonicalUrl:
      "https://centralindiatech.com/blog/top-it-companies-in-nagpur-freshers-experienced-2027",
    aboutPlace: {
      name: "Nagpur",
      addressLocality: "Nagpur",
      addressRegion: "Maharashtra",
      addressCountry: "IN",
    },
    featuredImage: "/images/blog/top-it-companies-in-nagpur-mihan-it-park-2027.webp",
    featuredImageAlt:
      "Modern glass office buildings surrounded by greenery at an IT park hub in Nagpur, representing MIHAN SEZ and Parsodi IT Park technology companies.",
    featuredImageWidth: 1344,
    featuredImageHeight: 756,
    featured: true,
    published: true,
    relatedCityLinks: [
      {
        label: "Nagpur Companies",
        href: "/nagpur/startups",
        description: "Browse IT firms & startups in MIHAN & IT Park",
      },
      {
        label: "Nagpur Tech Jobs",
        href: "/nagpur/jobs",
        description: "Check active software & fresher roles in Nagpur",
      },
      {
        label: "Nagpur Walk-Ins",
        href: "/walkins/nagpur",
        description: "Upcoming direct interview drives in Nagpur",
      },
    ],
  },
  {
    slug: "central-india-tech-ecosystem-guide-2026",
    title: "Central India Tech Ecosystem Guide: Nagpur, Indore & Bhopal",
    seoTitle: "Central India Tech Ecosystem Guide: Nagpur, Indore & Bhopal",
    excerpt:
      "A practical overview of IT corridors, startup hubs, incubators, and engineering talent across Nagpur, Indore, and Bhopal — built from Central India Tech directory data.",
    seoDescription:
      "Explore the growing technology and startup ecosystems of Nagpur, Indore, and Bhopal — covering MIHAN SEZ, Super Corridor, Crystal IT Park, MP Nagar, STPI Bhopal, and active tech directories.",
    category: "Ecosystem Guide",
    tags: ["Nagpur", "Indore", "Bhopal", "IT Hubs", "Startups"],
    author: {
      name: "Central India Tech Editorial",
      role: "Ecosystem Research Team",
    },
    publishedAt: "2026-12-23",
    updatedAt: "2026-12-23",
    featuredImage: "/images/blog/central-india-tech-ecosystem.jpg",
    featuredImageAlt:
      "Minimalist isometric illustration connecting Nagpur, Indore, and Bhopal technology hubs across Central India",
    featuredImageWidth: 1344,
    featuredImageHeight: 756,
    featured: false,
    published: true,
    relatedCityLinks: [
      {
        label: "Explore Nagpur Hub",
        href: "/nagpur",
        description: "MIHAN SEZ, IT Park & Nagpur companies",
      },
      {
        label: "Explore Indore Hub",
        href: "/indore",
        description: "Super Corridor, Crystal IT Park & startups",
      },
      {
        label: "Explore Bhopal Hub",
        href: "/bhopal",
        description: "MP Nagar, STPI Bhopal & ecosystem orgs",
      },
    ],
  },
  {
    slug: "finding-software-jobs-in-nagpur-indore-bhopal",
    title: "How to Find Active Software & Tech Jobs in Nagpur, Indore and Bhopal",
    seoTitle: "How to Find Active Software & Tech Jobs in Nagpur, Indore & Bhopal",
    excerpt:
      "Practical strategies for engineers and freshers searching regional job boards, filtering active roles, avoiding expired postings, and tracking walk-in drives.",
    seoDescription:
      "Learn how to find genuine, recently verified software developer, AI/ML, and fresher tech jobs across Nagpur, Indore, and Bhopal — plus walk-in interview drives.",
    category: "Careers",
    tags: ["Jobs", "Careers", "Freshers", "Nagpur", "Indore", "Bhopal"],
    author: {
      name: "Central India Tech Editorial",
      role: "Careers & Talent Team",
    },
    publishedAt: "2026-12-22",
    updatedAt: "2026-12-22",
    featuredImage: "/images/blog/software-jobs-central-india.jpg",
    featuredImageAlt:
      "Editorial illustration representing software engineering careers and active tech job opportunities in Central India",
    featuredImageWidth: 1344,
    featuredImageHeight: 756,
    featured: false,
    published: true,
    relatedCityLinks: [
      {
        label: "Nagpur Tech Jobs",
        href: "/nagpur/jobs",
        description: "Active software & startup roles in Nagpur",
      },
      {
        label: "Indore Tech Jobs",
        href: "/indore/jobs",
        description: "Open engineering positions in Indore",
      },
      {
        label: "Bhopal Tech Jobs",
        href: "/bhopal/jobs",
        description: "Current IT & product roles in Bhopal",
      },
    ],
  },
  {
    slug: "how-startups-get-listed-and-verified",
    title: "How Startups & IT Companies Get Listed and Verified on Central India Tech",
    seoTitle: "How to List & Verify Your Startup on Central India Tech",
    excerpt:
      "A transparent walkthrough of company categories, verification states, claiming an existing profile, submitting corrections, and how sponsored slots stay strictly separate.",
    seoDescription:
      "Understand how Central India Tech classifies startups, IT companies, enterprises, and incubators, how verification works, and how founders can submit or claim listings.",
    category: "Founders",
    tags: ["Founders", "Verification", "Directory", "Startups"],
    author: {
      name: "Central India Tech Editorial",
      role: "Operations & Trust Team",
    },
    publishedAt: "2026-12-21",
    updatedAt: "2026-12-21",
    featuredImage: "/images/blog/startup-verification-guide.jpg",
    featuredImageAlt:
      "Minimalist geometric illustration showing startup directory verification shield and structured profile cards",
    featuredImageWidth: 1344,
    featuredImageHeight: 756,
    featured: false,
    published: true,
    relatedCityLinks: [
      {
        label: "Submit a Startup",
        href: "/submit/startup",
        description: "Add your company to Nagpur, Indore, or Bhopal",
      },
      {
        label: "Nagpur Directory",
        href: "/nagpur/startups",
        description: "Browse Nagpur startups & IT companies",
      },
      {
        label: "Editorial Policy",
        href: "/about#editorial-policy",
        description: "Read our verification & expiry standards",
      },
    ],
  },
];

export const BLOG_POSTS_PER_PAGE = 9;

/**
 * Return all published posts sorted newest-first by publishedAt.
 */
export function getAllPublishedPosts(): BlogPost[] {
  return BLOG_POSTS.filter((post) => post.published).sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

/**
 * Look up a single published post by slug.
 */
export function getPublishedPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.published && post.slug === slug);
}

/**
 * Find related published posts ranked by matching category and overlapping tags.
 */
export function getRelatedPosts(currentSlug: string, limit = 3): BlogPost[] {
  const current = getPublishedPostBySlug(currentSlug);
  if (!current) return [];

  const currentTags = new Set(current.tags.map((t) => t.toLowerCase()));

  return getAllPublishedPosts()
    .filter((post) => post.slug !== currentSlug)
    .map((post) => {
      let score = 0;
      if (post.category === current.category) score += 3;
      for (const tag of post.tags) {
        if (currentTags.has(tag.toLowerCase())) score += 1;
      }
      return { post, score };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return new Date(b.post.publishedAt).getTime() - new Date(a.post.publishedAt).getTime();
    })
    .slice(0, limit)
    .map((entry) => entry.post);
}
