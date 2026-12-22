import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/db";
import { adRequests } from "@/db/schema";
import { eq } from "drizzle-orm";
import * as fs from "fs/promises";
import * as path from "path";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    // 1. Strictly verify admin authentication
    await requireAdmin();

    const { searchParams } = new URL(req.url);
    const requestId = searchParams.get("requestId");
    const type = searchParams.get("type"); // "payment" | "banner"

    if (!requestId || !type) {
      return new NextResponse("Missing requestId or type parameter", { status: 400 });
    }

    // 2. Fetch ad request from DB
    const [ad] = await db
      .select()
      .from(adRequests)
      .where(eq(adRequests.requestId, requestId))
      .limit(1);

    if (!ad) {
      return new NextResponse("Ad request not found", { status: 404 });
    }

    const relPath = type === "payment" ? ad.paymentScreenshotPath : ad.bannerImagePath;
    if (!relPath) {
      return new NextResponse("File path not recorded", { status: 404 });
    }

    const filename = path.basename(relPath);
    const subfolder = type === "payment" ? "payments" : "banners";
    const fullPath = path.join(process.cwd(), "private_uploads", subfolder, filename);

    try {
      const fileBuffer = await fs.readFile(fullPath);
      const ext = path.extname(fullPath).toLowerCase();

      let contentType = "application/octet-stream";
      if (ext === ".png") contentType = "image/png";
      else if (ext === ".jpg" || ext === ".jpeg") contentType = "image/jpeg";
      else if (ext === ".webp") contentType = "image/webp";
      else if (ext === ".pdf") contentType = "application/pdf";

      return new NextResponse(fileBuffer, {
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "private, no-cache, no-store, must-revalidate",
          "Content-Disposition": `inline; filename="${path.basename(fullPath)}"`,
        },
      });
    } catch {
      return new NextResponse("File not found on server storage", { status: 404 });
    }
  } catch {
    return new NextResponse("Unauthorized", { status: 401 });
  }
}
