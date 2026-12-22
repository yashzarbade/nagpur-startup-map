import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import postgres from "postgres";

async function main() {
  const client = postgres(process.env.DATABASE_URL!, { max: 1 });
  const now = new Date();

  const completed = await client`
    UPDATE events
    SET status = 'COMPLETED'
    WHERE status = 'UPCOMING' AND date < ${now}
    RETURNING id, title, date
  `;
  console.log(`Marked ${completed.length} past events as COMPLETED:`, completed.map(e => `Event ${e.id}: ${e.title} (${e.date})`));

  const upcoming = await client`
    SELECT id, title, city_id, date, status
    FROM events
    WHERE status = 'UPCOMING'
    ORDER BY date ASC
  `;
  console.log("Remaining UPCOMING events:", upcoming);

  await client.end();
  process.exit(0);
}
main();
