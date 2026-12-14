/**
 * What drives Supabase data transfer: sums place_download_log (14 Dec 2026, owner's yes: "add the measurement") by day, by where the
 * download came from and why. Reads only the small log table.
 *   npx tsx --env-file=.env.local scripts/place-download-report.ts [--days=7]
 */
import { sql } from 'drizzle-orm';
import { db } from '@/lib/db/client';

const days = Number(process.argv.find((a) => a.startsWith('--days='))?.slice(7) ?? 7);
const mb = (b: number) => (b / 1e6).toFixed(1) + ' MB';

(async () => {
  const q = async (s: ReturnType<typeof sql>) => { const r = (await db.execute(s)) as unknown as { rows?: Record<string, unknown>[] }; return (r.rows ?? (r as unknown as Record<string, unknown>[])); };
  const since = sql`at > now() - make_interval(days => ${days})`;
  const total = (await q(sql`select count(*)::int n, coalesce(sum(bytes),0)::bigint b from place_download_log where ${since}`))[0];
  console.log(`Last ${days} days: ${total.n} downloads, about ${mb(Number(total.b))}\n`);
  console.log('By day:');
  for (const r of await q(sql`select to_char(at at time zone 'America/Los_Angeles','Dy DD Mon') d, count(*)::int n, sum(bytes)::bigint b from place_download_log where ${since} group by 1, date_trunc('day', at at time zone 'America/Los_Angeles') order by date_trunc('day', at at time zone 'America/Los_Angeles')`)) console.log(`  ${r.d}: ${r.n} downloads, ${mb(Number(r.b))}`);
  console.log('\nBy where it came from and why (biggest first):');
  for (const r of await q(sql`select case when source like 'script %' then 'scripts' else source end s, reason, copy, count(*)::int n, sum(bytes)::bigint b from place_download_log where ${since} group by 1,2,3 order by 5 desc`)) console.log(`  ${mb(Number(r.b)).padStart(9)}  ${String(r.n).padStart(4)}x  ${r.s} | ${r.copy} | ${r.reason}`);
  console.log('\nScripts that downloaded the most:');
  for (const r of await q(sql`select source, count(*)::int n, sum(bytes)::bigint b from place_download_log where ${since} and source like 'script %' group by 1 order by 3 desc limit 10`)) console.log(`  ${mb(Number(r.b)).padStart(9)}  ${String(r.n).padStart(4)}x  ${String(r.source).slice(7)}`);
  process.exit(0);
})();
