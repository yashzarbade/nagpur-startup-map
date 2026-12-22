/**
 * scripts/seed-bhopal.ts
 *
 * Idempotent import of Bhopal companies from bhopal_startups_companies.csv
 * into the PostgreSQL database.
 *
 * Usage:
 *   npx ts-node -P tsconfig.json --require dotenv/config scripts/seed-bhopal.ts
 *
 * Safety guarantees:
 *  - Never resets the DB; uses INSERT … ON CONFLICT DO NOTHING
 *  - Deduplicates by slug (derived from company name)
 *  - Skips duplicated rows within the CSV itself (e.g. "(expanded)" variants)
 *  - Records with missing optional fields are imported as-is and flagged PENDING
 *  - No fabricated data: coordinates / descriptions come from the CSV only
 */

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import { companies, cities } from "../src/db/schema";
import * as fs from "fs";
import * as path from "path";

// ─── Utilities ────────────────────────────────────────────────────────────────

function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseCSVLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function normalizeSector(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes("saas")) return "SaaS";
  if (lower.includes("fintech") || lower.includes("financial")) return "Fintech";
  if (lower.includes("healthtech") || lower.includes("health")) return "Healthtech";
  if (lower.includes("edtech") || lower.includes("education")) return "Edtech";
  if (lower.includes("ai") && !lower.includes("trail")) return "AI";
  if (lower.includes("autonomous") || lower.includes("self-driving")) return "Deeptech";
  if (lower.includes("cleantech") || lower.includes("waste") || lower.includes("scrap")) return "Agritech";
  if (lower.includes("blockchain") || lower.includes("web3")) return "Software";
  if (lower.includes("cybersecurity") || lower.includes("security")) return "Cybersecurity";
  if (lower.includes("semiconductor") || lower.includes("edge ai")) return "Deeptech";
  if (lower.includes("bpo") || lower.includes("telemarketing")) return "IT Services";
  if (lower.includes("software") || lower.includes("it service")) return "IT Services";
  if (lower.includes("digital marketing") || lower.includes("marketing")) return "Media & Marketing";
  if (lower.includes("media") || lower.includes("content") || lower.includes("podcast")) return "Media & Marketing";
  if (lower.includes("fashion") || lower.includes("ecommerce") || lower.includes("d2c")) return "Ecommerce";
  if (lower.includes("mobility") || lower.includes("e-vehicle")) return "Mobility";
  if (lower.includes("agri") || lower.includes("food")) return "Agritech";
  if (lower.includes("biotech") || lower.includes("bio")) return "Healthtech";
  if (lower.includes("renewable") || lower.includes("energy")) return "Manufacturing Tech";
  if (lower.includes("robotics") || lower.includes("robot")) return "Deeptech";
  if (lower.includes("esport") || lower.includes("gaming")) return "Software";
  if (lower.includes("engineering") || lower.includes("industrial")) return "Manufacturing Tech";
  if (lower.includes("accounting")) return "Software";
  if (lower.includes("incubator") || lower.includes("startup support")) return "IT Services";
  if (lower.includes("government") || lower.includes("it park")) return "IT Services";
  if (lower.includes("web") || lower.includes("design")) return "IT Services";
  return "Software";
}

function deriveCompanyType(sector: string, description: string, employees: string): string {
  const lower = (sector + " " + description).toLowerCase();
  if (lower.includes("incubator") || lower.includes("startup support") || lower.includes("atal")) return "Incubator";
  if (lower.includes("it park") || lower.includes("stpi") || lower.includes("government")) return "Government";
  if (lower.includes("bpo") || lower.includes("telemarketing") || lower.includes("it service")) return "IT Services";
  if (lower.includes("enterprise") || lower.includes("b2b enterprise")) return "Enterprise";
  if (lower.includes("saas") || lower.includes("product") || lower.includes("platform")) return "Product Company";
  if (employees) {
    const min = parseInt(employees.split("-")[0] || "0");
    if (min >= 100) return "Enterprise";
  }
  return "Startup";
}

function deriveStage(funding: string): string {
  const lower = (funding || "").toLowerCase().trim();
  if (!lower) return "UNKNOWN";
  if (lower === "bootstrapped") return "BOOTSTRAPPED";
  if (lower.includes("pre-seed") || lower.includes("pre seed")) return "PRE_SEED";
  if (lower === "pe") return "GROWTH";
  if (lower.includes("$")) {
    const dollarMatch = lower.match(/\$(\d+(?:\.\d+)?)\s*([mk]?)/i);
    if (dollarMatch) {
      const num = parseFloat(dollarMatch[1]);
      const suffix = dollarMatch[2].toLowerCase();
      const usdAmount = suffix === "m" ? num * 1_000_000 : suffix === "k" ? num * 1_000 : num;
      if (usdAmount < 500_000) return "PRE_SEED";
      if (usdAmount < 3_000_000) return "SEED";
      if (usdAmount < 15_000_000) return "SERIES_A";
      return "SERIES_B";
    }
    return "SEED";
  }
  if (lower.includes("funded") || lower.includes("raised")) return "SEED";
  if (lower.includes("series a")) return "SERIES_A";
  if (lower.includes("series b")) return "SERIES_B";
  if (lower.includes("series c")) return "SERIES_C";
  return "UNKNOWN";
}

interface CSVRow {
  name: string;
  website: string;
  founders: string;
  linkedin: string;
  location: string;
  employees: string;
  sector: string;
  description: string;
  founded: string;
  funding: string;
  address: string;
}

function parseCSV(filePath: string): CSVRow[] {
  const raw = fs.readFileSync(filePath, "utf-8");
  const lines = raw.split("\n").filter((l) => l.trim());
  const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  return lines.slice(1).map((line) => {
    const fields = parseCSVLine(line);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = fields[i] || ""; });
    return {
      name: row["name"] || "",
      website: row["website"] || "",
      founders: row["founders"] || "",
      linkedin: row["linkedin"] || "",
      location: row["location"] || "",
      employees: row["employees"] || "",
      sector: row["sector"] || "",
      description: row["short_description"] || row["description"] || "",
      founded: row["founded"] || "",
      funding: row["funding"] || "",
      address: row["address"] || "",
    };
  });
}

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("ERROR: DATABASE_URL not set in .env.local");
    process.exit(1);
  }

  const client = postgres(dbUrl, { max: 1 });
  const db = drizzle(client);

  console.log("\n── Step 1: Ensure Bhopal city record ──");
  const cityRows = await db.execute(sql`SELECT id FROM cities WHERE slug = 'bhopal' LIMIT 1`);
  let bhopalCityId: number;

  if ((cityRows as any).length === 0) {
    const inserted = await db.execute(sql`
      INSERT INTO cities (name, slug, state, country, description, latitude, longitude, active, is_published)
      VALUES ('Bhopal', 'bhopal', 'Madhya Pradesh', 'India',
        'Explore startups, technology companies, founders, jobs, events and emerging businesses across Bhopal.',
        '23.2599000', '77.4126000', true, true)
      ON CONFLICT (slug) DO UPDATE SET is_published = true, active = true
      RETURNING id
    `);
    bhopalCityId = (inserted as any)[0].id;
    console.log(`Bhopal city inserted with id=${bhopalCityId}`);
  } else {
    bhopalCityId = (cityRows as any)[0].id;
    await db.execute(sql`UPDATE cities SET is_published = true, active = true WHERE slug = 'bhopal'`);
    console.log(`Bhopal city exists with id=${bhopalCityId} — ensured published.`);
  }

  console.log("\n── Step 2: Parse CSV ──");
  const csvPath = path.join(process.cwd(), "bhopal_startups_companies.csv");
  const rows = parseCSV(csvPath);
  console.log(`Total CSV rows: ${rows.length}`);

  console.log("\n── Step 3: Deduplicate CSV rows ──");
  const seenSlugs = new Set<string>();
  const toImport: Array<{ name: string; slug: string; rec: CSVRow }> = [];

  for (const row of rows) {
    const rawName = row.name.trim();
    if (!rawName) continue;
    const cleanName = rawName
      .replace(/\s*\(expanded\)\s*/i, "")
      .replace(/\s*\(additional\)\s*/i, "")
      .replace(/\s*\(IT arm\)\s*/i, "")
      .trim();
    const slug = slugify(cleanName);
    if (!slug || seenSlugs.has(slug)) {
      if (slug) console.log(`  [SKIP-DUP] "${cleanName}" (slug="${slug}")`);
      continue;
    }
    seenSlugs.add(slug);
    toImport.push({ name: cleanName, slug, rec: row });
  }

  console.log(`Unique canonical companies to import: ${toImport.length}`);
  console.log("\n── Step 4: Importing companies ──");

  let inserted = 0;
  let skipped = 0;
  let failed = 0;

  for (const { name, slug, rec } of toImport) {
    try {
      const existing = await db.execute(sql`SELECT id FROM companies WHERE slug = ${slug} LIMIT 1`);
      if ((existing as any).length > 0) {
        console.log(`  [EXIST] "${name}" (slug="${slug}")`);
        skipped++;
        continue;
      }

      const sector = normalizeSector(rec.sector);
      const companyType = deriveCompanyType(rec.sector, rec.description, rec.employees);
      const stage = deriveStage(rec.funding);
      const desc = rec.description?.trim().slice(0, 290) || null;
      const founded = rec.founded?.trim();
      const foundedYear = founded && /^\d{4}$/.test(founded) ? parseInt(founded) : null;

      const result = await db.execute(sql`
        INSERT INTO companies (
          name, slug, website_url, linkedin_url, description_short,
          sector, company_type, stage, founded_year, team_size,
          location_name, address, funding_amount, funding_stage,
          verification_status, city_id, hiring
        ) VALUES (
          ${name},
          ${slug},
          ${rec.website?.trim() || null},
          ${rec.linkedin?.trim() || null},
          ${desc},
          ${sector},
          ${companyType},
          ${stage},
          ${foundedYear},
          ${rec.employees?.trim() || null},
          ${"Bhopal, Madhya Pradesh"},
          ${rec.address?.trim() || null},
          ${rec.funding?.trim() || null},
          ${stage !== "UNKNOWN" ? stage : null},
          ${"PENDING"},
          ${bhopalCityId},
          ${false}
        )
        ON CONFLICT (slug) DO NOTHING
        RETURNING id
      `);

      if ((result as any).length > 0) {
        const companyId = (result as any)[0].id;
        console.log(`  [INSERT] "${name}" (id=${companyId})`);
        inserted++;

        // Insert named founders
        const founderNames = rec.founders
          ? rec.founders.split(",").map((f: string) => f.trim()).filter((f: string) => f.length > 0)
          : [];

        for (const founderName of founderNames) {
          const founderSlug = slugify(founderName) + "-" + slug;
          await db.execute(sql`
            INSERT INTO founders (name, slug, company_id, city_id)
            VALUES (${founderName}, ${founderSlug}, ${companyId}, ${bhopalCityId})
            ON CONFLICT (slug) DO NOTHING
          `).catch(() => {/* non-critical */});
        }
      } else {
        skipped++;
      }
    } catch (err: any) {
      console.error(`  [ERROR] "${name}": ${err.message}`);
      failed++;
    }
  }

  console.log("\n── Summary ──────────────────────────────");
  console.log(`  Total CSV rows:       ${rows.length}`);
  console.log(`  Unique names parsed:  ${toImport.length}`);
  console.log(`  Inserted:             ${inserted}`);
  console.log(`  Skipped (existing):   ${skipped}`);
  console.log(`  Errors:               ${failed}`);
  console.log("─────────────────────────────────────────\n");

  await client.end();
  console.log("Done.");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
