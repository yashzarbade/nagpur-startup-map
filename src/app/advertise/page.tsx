import type { Metadata } from "next";
import { AdvertisePage } from "./advertise-client";

export const metadata: Metadata = {
  title: "Advertise & Feature Your Startup | Central India Tech",
  description:
    "Promote your startup or IT company across Nagpur, Indore, and Bhopal. Choose an affordable sponsored slot, pay via UPI, and reach thousands of verified tech founders, engineers, and entrepreneurs.",
  alternates: { canonical: "/advertise" },
  openGraph: {
    title: "Feature Your Startup on Central India Tech",
    description:
      "Affordable advertising plans for startups and IT companies across Nagpur, Indore, and Bhopal. Starting at ₹149.",
    url: "/advertise",
  },
};

export default function AdvertisePageWrapper() {
  return <AdvertisePage />;
}
