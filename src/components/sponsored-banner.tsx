import Image from "next/image";
import Link from "next/link";
import { Sparkles, ExternalLink, ArrowRight } from "lucide-react";
import { getActiveAds } from "@/lib/queries/ads";

interface SponsoredBannerProps {
  cityId?: number;
  className?: string;
}

export async function SponsoredBanner({ cityId, className = "" }: SponsoredBannerProps) {
  const activeAds = await getActiveAds(cityId);

  // If there are approved, active ads, show the first one
  if (activeAds.length > 0) {
    const ad = activeAds[0];
    return (
      <div
        className={`rounded-2xl border border-amber-500/20 bg-linear-to-r from-amber-500/5 via-primary/5 to-transparent p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 ${className}`}
      >
        <div className="flex items-center gap-4 w-full sm:w-auto">
          {ad.bannerImagePath && (
            <div className="relative w-14 h-14 shrink-0 rounded-xl overflow-hidden border bg-background shadow-xs">
              <Image
                src={`/api/ads/creative/${ad.requestId}`}
                alt={`${ad.companyName} sponsorship`}
                fill
                className="object-cover"
              />
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-bold px-1.5 py-0.5 border border-amber-500/20">
                ✦ Sponsored
              </span>
              <h4 className="font-bold text-sm text-foreground">{ad.companyName}</h4>
            </div>
            {ad.tagline && (
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1 max-w-md">
                {ad.tagline}
              </p>
            )}
          </div>
        </div>

        <a
          href={ad.websiteUrl}
          target="_blank"
          rel="sponsored noopener noreferrer"
          className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs"
        >
          <span>Visit Website</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    );
  }

  // Fallback: subtle sponsor CTA slot
  return (
    <div
      className={`rounded-2xl border border-border/60 bg-muted/20 hover:bg-muted/40 transition-colors p-3.5 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <div className="rounded-lg bg-primary/10 p-1.5 text-primary">
          <Sparkles className="h-4 w-4" />
        </div>
        <div>
          <span className="font-semibold text-foreground">Feature Your Startup</span>
          <span className="text-muted-foreground ml-1.5">
            Target tech leaders and founders across Central India from ₹149/day.
          </span>
        </div>
      </div>
      <Link
        href="/advertise"
        className="shrink-0 inline-flex items-center gap-1 font-semibold text-primary hover:underline text-xs"
      >
        <span>View Plans</span>
        <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}
