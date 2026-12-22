import type { Metadata } from "next";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: `Contact Us | ${SITE.name}`,
  description:
    "Contact Central India Tech for ecosystem partnerships, sponsorships, feedback, or directory corrections across Nagpur, Indore, and Bhopal.",
  alternates: { canonical: `${SITE.url}/contact` },
  openGraph: {
    title: `Contact ${SITE.name}`,
    description:
      "Get in touch with the Central India Tech team covering Nagpur, Indore, and Bhopal.",
    url: `${SITE.url}/contact`,
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}

