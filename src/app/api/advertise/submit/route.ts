import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { adRequests } from "@/db/schema";
import { eq } from "drizzle-orm";
import * as fs from "fs/promises";
import * as path from "path";
import { sendOwnerAdNotification, sendAdvertiserConfirmation } from "@/lib/email";

// Server-side authoritative plan definitions — NEVER trust client-submitted prices
const AUTHORITATIVE_PLANS: Record<
  string,
  { label: string; price: number; days: number; dbPlan: "STARTER_1DAY" | "GROWTH_7DAY" | "PRO_30DAY" }
> = {
  STARTER_1DAY: {
    label: "1-Day Promotion",
    price: 149,
    days: 1,
    dbPlan: "STARTER_1DAY",
  },
  GROWTH_7DAY: {
    label: "7-Day Promotion",
    price: 399,
    days: 7,
    dbPlan: "GROWTH_7DAY",
  },
  PRO_30DAY: {
    label: "30-Day Promotion",
    price: 1499,
    days: 30,
    dbPlan: "PRO_30DAY",
  },
};

const ALLOWED_BANNER_TYPES = ["image/png", "image/jpeg", "image/webp"];
const ALLOWED_PAYMENT_TYPES = ["image/png", "image/jpeg", "image/webp", "application/pdf"];
const MAX_BANNER_SIZE = 2 * 1024 * 1024; // 2MB
const MAX_PAYMENT_SIZE = 5 * 1024 * 1024; // 5MB

function getExtension(filename: string, mime: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext) return ext;
  if (mime === "image/png") return ".png";
  if (mime === "image/jpeg") return ".jpg";
  if (mime === "image/webp") return ".webp";
  if (mime === "application/pdf") return ".pdf";
  return ".bin";
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const companyName = formData.get("companyName")?.toString().trim();
    const websiteUrl = formData.get("websiteUrl")?.toString().trim();
    const cityTarget = formData.get("cityTarget")?.toString().trim() || "All Cities";
    const tagline = formData.get("tagline")?.toString().trim() || null;
    const contactName = formData.get("contactName")?.toString().trim();
    const contactEmail = formData.get("contactEmail")?.toString().trim().toLowerCase();
    const planId = formData.get("planId")?.toString().trim();
    const utrNumber = formData.get("utrNumber")?.toString().trim();

    const bannerFile = formData.get("bannerImage") as File | null;
    const paymentFile = formData.get("paymentScreenshot") as File | null;

    // 1. Validate required text fields
    if (!companyName || companyName.length > 255) {
      return NextResponse.json({ error: "Company name is required (max 255 chars)" }, { status: 400 });
    }
    if (!websiteUrl) {
      return NextResponse.json({ error: "Website URL is required" }, { status: 400 });
    }
    try {
      const u = new URL(websiteUrl.startsWith("http") ? websiteUrl : "https://" + websiteUrl);
      if (u.protocol !== "http:" && u.protocol !== "https:") {
        throw new Error();
      }
    } catch {
      return NextResponse.json({ error: "Invalid website URL format" }, { status: 400 });
    }

    if (!contactName || contactName.length > 255) {
      return NextResponse.json({ error: "Contact name is required" }, { status: 400 });
    }
    if (!contactEmail || !/^\S+@\S+\.\S+$/.test(contactEmail)) {
      return NextResponse.json({ error: "Valid contact email is required" }, { status: 400 });
    }

    // 2. Validate Plan
    if (!planId || !AUTHORITATIVE_PLANS[planId]) {
      return NextResponse.json({ error: "Invalid or unsupported advertising plan selected" }, { status: 400 });
    }
    const authoritativePlan = AUTHORITATIVE_PLANS[planId];

    if (!utrNumber || utrNumber.length < 4 || utrNumber.length > 100) {
      return NextResponse.json({ error: "Valid UPI transaction/reference number (UTR) is required" }, { status: 400 });
    }

    // 3. Rate limiting / Duplicate UTR check (prevent spam submissions)
    if (process.env.DATABASE_URL) {
      const existingUtr = await db
        .select({ id: adRequests.id })
        .from(adRequests)
        .where(eq(adRequests.utrNumber, utrNumber))
        .limit(1);

      if (existingUtr.length > 0) {
        return NextResponse.json(
          { error: "A booking request with this UTR reference has already been submitted." },
          { status: 409 }
        );
      }
    }

    // 4. Validate Files
    if (!bannerFile || !(bannerFile instanceof File)) {
      return NextResponse.json({ error: "Banner image file is required" }, { status: 400 });
    }
    if (bannerFile.size > MAX_BANNER_SIZE) {
      return NextResponse.json({ error: "Banner image exceeds maximum 2MB size limit" }, { status: 400 });
    }
    if (!ALLOWED_BANNER_TYPES.includes(bannerFile.type)) {
      return NextResponse.json({ error: "Banner must be a PNG, JPG, or WebP image" }, { status: 400 });
    }

    if (!paymentFile || !(paymentFile instanceof File)) {
      return NextResponse.json({ error: "Payment screenshot file is required" }, { status: 400 });
    }
    if (paymentFile.size > MAX_PAYMENT_SIZE) {
      return NextResponse.json({ error: "Payment screenshot exceeds maximum 5MB size limit" }, { status: 400 });
    }
    if (!ALLOWED_PAYMENT_TYPES.includes(paymentFile.type)) {
      return NextResponse.json({ error: "Payment screenshot must be a PNG, JPG, WebP, or PDF file" }, { status: 400 });
    }

    // 5. Generate secure Request ID: CIT-AD-YYYYMMDD-XXXX
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
    const requestId = `CIT-AD-${dateStr}-${randomSuffix}`;

    // 6. Save files to private storage (outside public directory for security & privacy)
    const privateDir = path.join(process.cwd(), "private_uploads");
    const bannerDir = path.join(privateDir, "banners");
    const paymentDir = path.join(privateDir, "payments");

    await fs.mkdir(bannerDir, { recursive: true });
    await fs.mkdir(paymentDir, { recursive: true });

    const bannerExt = getExtension(bannerFile.name, bannerFile.type);
    const paymentExt = getExtension(paymentFile.name, paymentFile.type);

    const bannerFilename = `${requestId}-banner${bannerExt}`;
    const paymentFilename = `${requestId}-payment${paymentExt}`;

    const bannerFullPath = path.join(bannerDir, bannerFilename);
    const paymentFullPath = path.join(paymentDir, paymentFilename);

    const bannerBuffer = Buffer.from(await bannerFile.arrayBuffer());
    const paymentBuffer = Buffer.from(await paymentFile.arrayBuffer());

    await fs.writeFile(bannerFullPath, bannerBuffer);
    await fs.writeFile(paymentFullPath, paymentBuffer);

    // 7. Resolve City Target to City ID if applicable
    let resolvedCityId: number | null = null;
    const lowerTarget = cityTarget.toLowerCase();
    if (lowerTarget.includes("bhopal")) resolvedCityId = 6;
    else if (lowerTarget.includes("indore")) resolvedCityId = 3;
    else if (lowerTarget.includes("nagpur")) resolvedCityId = 1;

    // 8. Capture Submitter IP
    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      null;

    // 9. Persist to database
    let createdAdRecord = null;
    if (process.env.DATABASE_URL) {
      const [inserted] = await db
        .insert(adRequests)
        .values({
          requestId,
          companyName,
          websiteUrl,
          cityTarget,
          tagline,
          contactName,
          contactEmail,
          plan: authoritativePlan.dbPlan,
          planLabel: authoritativePlan.label,
          planPrice: authoritativePlan.price,
          planDays: authoritativePlan.days,
          utrNumber,
          paymentScreenshotPath: path.join("private_uploads", "payments", paymentFilename),
          bannerImagePath: path.join("private_uploads", "banners", bannerFilename),
          status: "PENDING_APPROVAL", // Awaits owner payment verification
          cityId: resolvedCityId,
          submitterIp: clientIp,
          submittedAt: new Date(),
        })
        .returning();

      createdAdRecord = inserted;
    }

    // 10. Trigger asynchronous email notification to owner and advertiser
    const notificationParams = {
      requestId,
      companyName,
      websiteUrl,
      cityTarget,
      tagline,
      contactName,
      contactEmail,
      planLabel: authoritativePlan.label,
      planPrice: authoritativePlan.price,
      planDays: authoritativePlan.days,
      utrNumber,
      submittedAt: new Date(),
      bannerFileName: bannerFilename,
      paymentFileName: paymentFilename,
    };

    const ownerEmailRes = await sendOwnerAdNotification(notificationParams);
    const advertiserEmailRes = await sendAdvertiserConfirmation(notificationParams);

    // Update email status on record
    if (process.env.DATABASE_URL && createdAdRecord) {
      await db
        .update(adRequests)
        .set({
          ownerEmailSent: ownerEmailRes.sent,
          ownerEmailError: ownerEmailRes.error || null,
          advertiserEmailSent: advertiserEmailRes.sent,
          updatedAt: new Date(),
        })
        .where(eq(adRequests.requestId, requestId));
    }

    return NextResponse.json({
      success: true,
      requestId,
      message: "Ad request submitted successfully. Payment will be manually verified before activation.",
      emailDelivered: ownerEmailRes.sent,
    });
  } catch (error: unknown) {
    console.error("[api/advertise/submit] Error processing ad submission:", error);
    return NextResponse.json(
      { error: "Server error processing submission. Please try again later." },
      { status: 500 }
    );
  }
}
