/**
 * scripts/migrate-ad-requests.ts
 *
 * Creates the ad_requests table, ad_plan enum, and ad_request_status enum
 * in the existing PostgreSQL database.
 *
 * Usage:
 *   npx ts-node --require dotenv/config --project tsconfig.json scripts/migrate-ad-requests.ts
 *
 * Safe to re-run: uses IF NOT EXISTS / DO NOTHING patterns.
 */

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import postgres from "postgres";

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("ERROR: DATABASE_URL not set in .env.local");
    process.exit(1);
  }

  const client = postgres(dbUrl, { max: 1 });

  console.log("── Creating ad_request_status enum ──");
  await client`
    DO $$ BEGIN
      CREATE TYPE ad_request_status AS ENUM (
        'PENDING_PAYMENT', 'PENDING_APPROVAL', 'APPROVED', 'ACTIVE', 'REJECTED', 'EXPIRED'
      );
    EXCEPTION WHEN duplicate_object THEN null;
    END $$;
  `;

  console.log("── Creating ad_plan enum ──");
  await client`
    DO $$ BEGIN
      CREATE TYPE ad_plan AS ENUM (
        'STARTER_1DAY', 'GROWTH_7DAY', 'PRO_30DAY'
      );
    EXCEPTION WHEN duplicate_object THEN null;
    END $$;
  `;

  console.log("── Creating ad_requests table ──");
  await client`
    CREATE TABLE IF NOT EXISTS ad_requests (
      id                       SERIAL PRIMARY KEY,
      request_id               VARCHAR(50) NOT NULL,
      company_name             VARCHAR(255) NOT NULL,
      website_url              TEXT NOT NULL,
      city_target              VARCHAR(100) NOT NULL,
      tagline                  VARCHAR(300),
      contact_name             VARCHAR(255) NOT NULL,
      contact_email            VARCHAR(255) NOT NULL,
      plan                     ad_plan NOT NULL,
      plan_label               VARCHAR(100) NOT NULL,
      plan_price               INTEGER NOT NULL,
      plan_days                INTEGER NOT NULL,
      utr_number               VARCHAR(100),
      payment_screenshot_path  TEXT,
      banner_image_path        TEXT,
      status                   ad_request_status NOT NULL DEFAULT 'PENDING_PAYMENT',
      admin_notes              TEXT,
      rejection_reason         TEXT,
      activated_at             TIMESTAMP,
      expires_at               TIMESTAMP,
      city_id                  INTEGER REFERENCES cities(id) ON DELETE SET NULL,
      submitted_at             TIMESTAMP NOT NULL DEFAULT NOW(),
      reviewed_at              TIMESTAMP,
      reviewed_by              TEXT,
      owner_email_sent         BOOLEAN NOT NULL DEFAULT FALSE,
      owner_email_error        TEXT,
      advertiser_email_sent    BOOLEAN NOT NULL DEFAULT FALSE,
      submitter_ip             VARCHAR(45),
      created_at               TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at               TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `;

  console.log("── Creating indexes ──");
  await client`CREATE UNIQUE INDEX IF NOT EXISTS ad_requests_request_id_idx ON ad_requests (request_id)`;
  await client`CREATE INDEX IF NOT EXISTS ad_requests_status_idx ON ad_requests (status)`;
  await client`CREATE INDEX IF NOT EXISTS ad_requests_email_idx ON ad_requests (contact_email)`;
  await client`CREATE INDEX IF NOT EXISTS ad_requests_expires_idx ON ad_requests (expires_at)`;
  await client`CREATE INDEX IF NOT EXISTS ad_requests_city_idx ON ad_requests (city_id)`;
  await client`CREATE INDEX IF NOT EXISTS ad_requests_created_idx ON ad_requests (created_at)`;

  console.log("── Migration complete! ──\n");
  await client.end();
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
