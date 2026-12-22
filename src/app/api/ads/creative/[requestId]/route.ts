import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { adRequests } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import * as fs from "fs/promises";
import * as path from "path";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ requestId: string }> }
) {
  try {
    const { requestId } = await params;
    if (!requestId) {
      return new NextResponse("Not found", { status: 404 });
    }

    // Only serve creative if ad is currently ACTIVE and not expired
    const [ad] = await db
      .select({ bannerImagePath: adRequests.bannerImagePath })
      .from(adRequests)
      .where(
        and(
          eq(adRequests.requestId, requestId),
          eq(adRequests.status, "ACTIVE"),
          sql`${adRequests.expiresAt} >= NOW()`
        )
      )
      .limit(1);

    if (!ad || !ad.bannerImagePath) {
      return new NextResponse("Creative not found or inactive", { status: 404 });
    }

    const filename = path.basename(ad.bannerImagePath);
    const fullPath = path.join(process.cwd(), "private_uploads", "banners", filename);
    const fileBuffer = await fs.readFile(fullPath);
    const ext = path.extname(fullPath).toLowerCase();

    let contentType = "image/png";
    if (ext === ".jpg" || ext === ".jpeg") contentType = "image/jpeg";
    else if (ext === ".webp") contentType = "image/webp";

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    });
  } catch {
    return new NextResponse("Error reading creative", { status: 500 });
  }
}
