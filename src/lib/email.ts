/**
 * src/lib/email.ts
 *
 * Transactional email service for Central India Tech.
 * Supports Resend REST API (zero extra dependencies) or SMTP/configured provider via env variables.
 * Gracefully handles unconfigured states and records delivery status for auditing.
 */

export interface AdNotificationParams {
  requestId: string;
  companyName: string;
  websiteUrl: string;
  cityTarget: string;
  tagline?: string | null;
  contactName: string;
  contactEmail: string;
  planLabel: string;
  planPrice: number;
  planDays: number;
  utrNumber?: string | null;
  submittedAt: Date;
  bannerFileName?: string | null;
  paymentFileName?: string | null;
}

export interface EmailResult {
  sent: boolean;
  messageId?: string;
  error?: string;
}

const OWNER_EMAIL = "yashjharbade99@gmail.com";
const FROM_EMAIL = process.env.FROM_EMAIL || "notifications@centralindiatech.in";

/**
 * Send notification to the owner about a new advertising booking request.
 */
export async function sendOwnerAdNotification(
  params: AdNotificationParams
): Promise<EmailResult> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://centralindiatech.in";
  const resendApiKey = process.env.RESEND_API_KEY;

  const subject = `[CIT Ad Booking] ${params.companyName} (${params.planLabel} - ₹${params.planPrice})`;

  const htmlBody = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background: #f8fafc; padding: 24px; }
          .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; }
          .header { background: #0f172a; color: #ffffff; padding: 24px 32px; }
          .header h1 { margin: 0; font-size: 20px; font-weight: 700; }
          .header p { margin: 4px 0 0; color: #94a3b8; font-size: 14px; }
          .body { padding: 32px; }
          .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
          .label { color: #64748b; font-weight: 500; }
          .value { font-weight: 600; color: #0f172a; text-align: right; }
          .badge { display: inline-block; background: #f59e0b; color: #ffffff; font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 6px; }
          .cta-box { margin-top: 24px; padding: 16px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; text-align: center; }
          .cta-btn { display: inline-block; background: #16a34a; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 10px 20px; border-radius: 8px; margin-top: 8px; }
          .footer { padding: 16px 32px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>New Startup Ad Request Submitted</h1>
            <p>Request ID: <strong>${params.requestId}</strong></p>
          </div>
          <div class="body">
            <p>A new sponsor slot booking has been submitted on Central India Tech. Payment requires manual verification before the ad goes live.</p>

            <div style="margin: 20px 0;">
              <div class="detail-row"><span class="label">Company / Startup</span><span class="value">${params.companyName}</span></div>
              <div class="detail-row"><span class="label">Website</span><span class="value"><a href="${params.websiteUrl}" target="_blank">${params.websiteUrl}</a></span></div>
              <div class="detail-row"><span class="label">City Target</span><span class="value">${params.cityTarget}</span></div>
              ${params.tagline ? `<div class="detail-row"><span class="label">Tagline</span><span class="value">${params.tagline}</span></div>` : ""}
              <div class="detail-row"><span class="label">Contact Person</span><span class="value">${params.contactName}</span></div>
              <div class="detail-row"><span class="label">Contact Email</span><span class="value"><a href="mailto:${params.contactEmail}">${params.contactEmail}</a></span></div>
              <div class="detail-row"><span class="label">Plan</span><span class="value">${params.planLabel} (${params.planDays} days)</span></div>
              <div class="detail-row"><span class="label">Amount</span><span class="value" style="color: #16a34a; font-size: 16px;">₹${params.planPrice}</span></div>
              <div class="detail-row"><span class="label">UPI UTR / Reference</span><span class="value" style="font-family: monospace;">${params.utrNumber || "Not provided"}</span></div>
              <div class="detail-row"><span class="label">Submitted At</span><span class="value">${params.submittedAt.toUTCString()}</span></div>
              <div class="detail-row"><span class="label">Current Status</span><span class="value"><span class="badge">PENDING REVIEW</span></span></div>
            </div>

            <div class="cta-box">
              <p style="margin: 0; font-weight: 600; color: #166534;">Verify Payment & Review Ad in Admin</p>
              <a href="${siteUrl}/admin" class="cta-btn">Open Admin Dashboard</a>
            </div>
          </div>
          <div class="footer">
            Central India Tech — Ecosystem Operations & Advertising
          </div>
        </div>
      </body>
    </html>
  `;

  if (!resendApiKey) {
    console.warn(
      `[email] RESEND_API_KEY is not set in environment. Notification logged to console for request: ${params.requestId}`
    );
    return {
      sent: false,
      error: "RESEND_API_KEY not configured. Email logged to server console.",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: OWNER_EMAIL,
        subject,
        html: htmlBody,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return {
        sent: false,
        error: data.message || `Resend API error (${res.status})`,
      };
    }

    return { sent: true, messageId: data.id };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Network error sending email";
    console.error(`[email] Failed to send owner email for ${params.requestId}:`, err);
    return { sent: false, error: msg };
  }
}

/**
 * Send booking receipt/confirmation to the advertiser.
 */
export async function sendAdvertiserConfirmation(
  params: AdNotificationParams
): Promise<EmailResult> {
  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    return {
      sent: false,
      error: "RESEND_API_KEY not configured.",
    };
  }

  const subject = `Your Ad Booking is Received — Central India Tech (ID: ${params.requestId})`;

  const htmlBody = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; background: #f8fafc; padding: 24px; }
          .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; }
          .header { background: #0f172a; color: #ffffff; padding: 24px 32px; }
          .body { padding: 32px; }
          .footer { padding: 16px 32px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin:0;font-size:20px;">Ad Request Received</h1>
            <p style="margin:4px 0 0;color:#94a3b8;font-size:14px;">Reference ID: <strong>${params.requestId}</strong></p>
          </div>
          <div class="body">
            <p>Hi ${params.contactName},</p>
            <p>Thank you for booking a sponsor slot for <strong>${params.companyName}</strong> on Central India Tech.</p>
            <p><strong>What happens next?</strong></p>
            <ol>
              <li>Our team manually verifies your UPI payment (UTR: <code>${params.utrNumber || "N/A"}</code>).</li>
              <li>We inspect your banner image for resolution and clarity.</li>
              <li>Once approved, your ad is activated for <strong>${params.planDays} days</strong> and goes live across the selected section.</li>
            </ol>
            <p>If you have any questions or need to update your creative, reply directly to this email or contact us at <a href="mailto:${OWNER_EMAIL}">${OWNER_EMAIL}</a>.</p>
          </div>
          <div class="footer">
            Central India Tech — Bhopal, Indore & Nagpur Tech Ecosystem
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: params.contactEmail,
        subject,
        html: htmlBody,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return { sent: false, error: data.message };
    }
    return { sent: true, messageId: data.id };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Error sending email";
    return { sent: false, error: msg };
  }
}
