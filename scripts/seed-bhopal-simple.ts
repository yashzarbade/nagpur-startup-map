/**
 * scripts/seed-bhopal-simple.ts
 *
 * Idempotent import of Bhopal companies from bhopal_startups_companies.csv
 * Uses raw postgres client (no drizzle ORM imports) to avoid module resolution issues.
 *
 * Usage:
 *   npx ts-node --require dotenv/config scripts/seed-bhopal-simple.ts
 */

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import postgres from "postgres";
import * as fs from "fs";
import * as path from "path";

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
  if (lower.includes("healthtech") || lower.includes("health") || lower.includes("nutraceutical")) return "Healthtech";
  if (lower.includes("edtech") || lower.includes("education")) return "Edtech";
  if (lower.includes("ai") && !lower.includes("trail")) return "AI";
  if (lower.includes("autonomous") || lower.includes("self-driving") || lower.includes("deeptech")) return "Deeptech";
  if (lower.includes("cleantech") || lower.includes("waste") || lower.includes("scrap")) return "Agritech";
  if (lower.includes("blockchain") || lower.includes("web3")) return "Software";
  if (lower.includes("cybersecurity") || lower.includes("security")) return "Cybersecurity";
  if (lower.includes("semiconductor") || lower.includes("edge ai") || lower.includes("iot")) return "Deeptech";
  if (lower.includes("bpo") || lower.includes("telemarketing")) return "IT Services";
  if (lower.includes("software") || lower.includes("it service") || lower.includes("it solution")) return "IT Services";
  if (lower.includes("digital marketing") || lower.includes("marketing")) return "Media & Marketing";
  if (lower.includes("media") || lower.includes("content") || lower.includes("podcast")) return "Media & Marketing";
  if (lower.includes("fashion") || lower.includes("ecommerce") || lower.includes("d2c")) return "Ecommerce";
  if (lower.includes("mobility") || lower.includes("e-vehicle") || lower.includes("clean mobility")) return "Mobility";
  if (lower.includes("agri") || lower.includes("food")) return "Agritech";
  if (lower.includes("biotech") || lower.includes("bio") || lower.includes("stem cell")) return "Healthtech";
  if (lower.includes("renewable") || lower.includes("energy") || lower.includes("power")) return "Manufacturing Tech";
  if (lower.includes("robotics") || lower.includes("robot")) return "Deeptech";
  if (lower.includes("esport") || lower.includes("gaming") || lower.includes("fantasy")) return "Software";
  if (lower.includes("engineering") || lower.includes("industrial") || lower.includes("automotive")) return "Manufacturing Tech";
  if (lower.includes("accounting")) return "Software";
  if (lower.includes("incubator") || lower.includes("startup support")) return "IT Services";
  if (lower.includes("government") || lower.includes("it park") || lower.includes("policy")) return "IT Services";
  if (lower.includes("web") || lower.includes("design")) return "IT Services";
  if (lower.includes("hr") || lower.includes("talent")) return "IT Services";
  if (lower.includes("legal")) return "IT Services";
  return "Software";
}

function deriveCompanyType(sector: string, description: string, employees: string): string {
  const lower = (sector + " " + description).toLowerCase();
  if (lower.includes("incubator") || lower.includes("startup support") || lower.includes("atal incubation")) return "Incubator";
  if (lower.includes("it park") || lower.includes("stpi") || lower.includes("madhya pradesh agency")) return "Government";
  if (lower.includes("bpo") || lower.includes("telemarketing")) return "IT Services";
  if (lower.includes("saas") || lower.includes("subscription management") || lower.includes("platform")) return "Product Company";
  if (employees) {
    const min = parseInt(employees.split("-")[0] || "0");
    if (min >= 200) return "Enterprise";
  }
  return "Startup";
}

function deriveStage(funding: string): string {
  const lower = (funding || "").toLowerCase().trim();
  if (!lower) return "UNKNOWN";
  if (lower === "bootstrapped") return "BOOTSTRAPPED";
  if (lower.includes("pe") && lower.length <= 3) return "GROWTH";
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
  if (lower.includes("funded") || lower.includes("raised")) return "SEED";
  if (lower.includes("series a")) return "SERIES_A";
  if (lower.includes("series b")) return "SERIES_B";
  if (lower.includes("series c")) return "SERIES_C";
  return "UNKNOWN";
}

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("ERROR: DATABASE_URL not set in .env.local");
    process.exit(1);
  }

  const client = postgres(dbUrl, { max: 1 });

  // 1. Ensure Bhopal city record
  console.log("\n── Step 1: Ensure Bhopal city record ──");
  const cityResult = await client`
    INSERT INTO cities (name, slug, state, country, description, latitude, longitude, active, is_published)
    VALUES ('Bhopal', 'bhopal', 'Madhya Pradesh', 'India',
      'Explore startups, technology companies, founders, jobs, events and emerging businesses across Bhopal.',
      '23.2599000', '77.4126000', true, true)
    ON CONFLICT (slug) DO UPDATE
      SET is_published = true, active = true
    RETURNING id, name
  `;
  const bhopalCityId: number = cityResult[0].id;
  console.log(`Bhopal city id = ${bhopalCityId}`);

  // 2. Parse CSV
  console.log("\n── Step 2: Parse CSV ──");
  const csvPath = path.join(process.cwd(), "bhopal_startups_companies.csv");
  const raw = fs.readFileSync(csvPath, "utf-8");
  const lines = raw.split("\n").filter((l) => l.trim());
  const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"));

  const rows = lines.slice(1).map((line) => {
    const fields = parseCSVLine(line);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = fields[i] || ""; });
    return row;
  });
  console.log(`Total CSV rows: ${rows.length}`);

  // 3. Deduplicate
  console.log("\n── Step 3: Deduplicate CSV rows ──");
  const seenSlugs = new Set<string>();
  type ImportRow = {
    cleanName: string;
    slug: string;
    row: Record<string, string>;
  };
  const toImport: ImportRow[] = [];

  for (const row of rows) {
    const rawName = (row["name"] || "").trim();
    if (!rawName) continue;
    const cleanName = rawName
      .replace(/\s*\(expanded\)\s*/i, "")
      .replace(/\s*\(additional\)\s*/i, "")
      .replace(/\s*\(IT arm\)\s*/i, "")
      .trim();
    const slug = slugify(cleanName);
    if (!slug || seenSlugs.has(slug)) {
      if (slug) console.log(`  [SKIP-DUP] "${cleanName}"`);
      continue;
    }
    seenSlugs.add(slug);
    toImport.push({ cleanName, slug, row });
  }
  console.log(`Unique companies to import: ${toImport.length}`);

  // 4. Insert
  console.log("\n── Step 4: Importing ──");
  let inserted = 0;
  let skipped = 0;
  let failed = 0;

  for (const { cleanName, slug, row } of toImport) {
    try {
      const sector = normalizeSector(row["sector"] || "");
      const companyType = deriveCompanyType(row["sector"] || "", row["short_description"] || "", row["employees"] || "");
      const stage = deriveStage(row["funding"] || "");
      const desc = (row["short_description"] || "").trim().slice(0, 290) || null;
      const founded = (row["founded"] || "").trim();
      const foundedYear = founded && /^\d{4}$/.test(founded) ? parseInt(founded) : null;
      const websiteUrl = (row["website"] || "").trim() || null;
      const linkedinUrl = (row["linkedin"] || "").trim() || null;
      const teamSize = (row["employees"] || "").trim() || null;
      const address = (row["address"] || "").trim() || null;
      const funding = (row["funding"] || "").trim() || null;

      const result = await client`
        INSERT INTO companies (
          name, slug, website_url, linkedin_url, description_short,
          sector, company_type, stage, founded_year, team_size,
          location_name, address, funding_amount,
          verification_status, city_id, hiring
        ) VALUES (
          ${cleanName},
          ${slug},
          ${websiteUrl},
          ${linkedinUrl},
          ${desc},
          ${sector},
          ${companyType},
          ${stage},
          ${foundedYear},
          ${teamSize},
          ${"Bhopal, Madhya Pradesh"},
          ${address},
          ${funding},
          ${"PENDING"},
          ${bhopalCityId},
          ${false}
        )
        ON CONFLICT (slug) DO NOTHING
        RETURNING id
      `;

      if (result.length > 0) {
        const companyId = result[0].id;
        console.log(`  [INSERT] "${cleanName}" (id=${companyId}, type=${companyType})`);
        inserted++;

        // Insert named founders
        const founderStr = (row["founders"] || "").trim();
        if (founderStr) {
          const names = founderStr.split(",").map((f: string) => f.trim()).filter((f: string) => f.length > 0);
          for (const founderName of names) {
            const founderSlug = slugify(founderName) + "-" + slug;
            await client`
              INSERT INTO founders (name, slug, company_id, city_id)
              VALUES (${founderName}, ${founderSlug}, ${companyId}, ${bhopalCityId})
              ON CONFLICT (slug) DO NOTHING
            `.catch(() => {/* non-critical */});
          }
        }
      } else {
        console.log(`  [EXIST] "${cleanName}"`);
        skipped++;
      }
    } catch (err: any) {
      console.error(`  [ERROR] "${cleanName}": ${err.message}`);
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
