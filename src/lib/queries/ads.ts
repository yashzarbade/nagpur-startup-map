import { db } from "@/db";
import { adRequests } from "@/db/schema";
import { eq, and, sql, or, isNull } from "drizzle-orm";

export interface ActiveAd {
  id: number;
  requestId: string;
  companyName: string;
  websiteUrl: string;
  cityTarget: string;
  tagline: string | null;
  planLabel: string;
  bannerImagePath: string | null;
  activatedAt: Date | null;
  expiresAt: Date | null;
}

/**
 * Fetch currently active, verified ads.
 * Automatically marks ads that have passed their expiration timestamp as EXPIRED.
 */
export async function getActiveAds(cityId?: number): Promise<ActiveAd[]> {
  if (!process.env.DATABASE_URL) {
    return [];
  }

  try {
    // 1. Lazy auto-expiry of ads that passed expiresAt
    await db
      .update(adRequests)
      .set({ status: "EXPIRED", updatedAt: sql`NOW()` })
      .where(
        and(
          eq(adRequests.status, "ACTIVE"),
          sql`${adRequests.expiresAt} < NOW()`
        )
      );

    // 2. Fetch live active ads
    const conditions = [
      eq(adRequests.status, "ACTIVE"),
      sql`${adRequests.expiresAt} >= NOW()`,
    ];

    if (cityId) {
      conditions.push(
        or(
          eq(adRequests.cityId, cityId),
          isNull(adRequests.cityId),
          sql`LOWER(${adRequests.cityTarget}) LIKE '%all%'`
        )!
      );
    }

    const ads = await db
      .select({
        id: adRequests.id,
        requestId: adRequests.requestId,
        companyName: adRequests.companyName,
        websiteUrl: adRequests.websiteUrl,
        cityTarget: adRequests.cityTarget,
        tagline: adRequests.tagline,
        planLabel: adRequests.planLabel,
        bannerImagePath: adRequests.bannerImagePath,
        activatedAt: adRequests.activatedAt,
        expiresAt: adRequests.expiresAt,
      })
      .from(adRequests)
      .where(and(...conditions))
      .limit(5);

    return ads;
  } catch (err) {
    console.error("[ads] Error querying active ads:", err);
    return [];
  }
}
