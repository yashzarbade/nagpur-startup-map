import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import postgres from "postgres";

async function main() {
  const client = postgres(process.env.DATABASE_URL!, { max: 1 });
  const now = new Date();

  // 1. Mark jobs whose expires_at is in the past as EXPIRED
  const expiredJobs = await client`
    UPDATE jobs
    SET status = 'EXPIRED', last_checked_at = NOW()
    WHERE status = 'ACTIVE' AND expires_at IS NOT NULL AND expires_at < ${now}
    RETURNING id, title, expires_at
  `;
  console.log(`Marked ${expiredJobs.length} past-expiry jobs as EXPIRED:`, expiredJobs.map(j => `Job ${j.id}: ${j.title} (expired ${j.expires_at})`));

  // 2. Mark stale generic career page placeholders from 2022/2023 as ARCHIVED
  const staleJobs = await client`
    UPDATE jobs
    SET status = 'ARCHIVED', last_checked_at = NOW()
    WHERE status = 'ACTIVE' AND id IN (1, 2)
    RETURNING id, title
  `;
  console.log(`Archived ${staleJobs.length} stale 2022/2023 generic listings:`, staleJobs.map(j => `Job ${j.id}: ${j.title}`));

  const remainingActive = await client`
    SELECT city_id, count(*) as count
    FROM jobs
    WHERE status = 'ACTIVE'
    GROUP BY city_id
  `;
  console.log("Remaining ACTIVE jobs by city:", remainingActive);

  await client.end();
  process.exit(0);
}
main();
