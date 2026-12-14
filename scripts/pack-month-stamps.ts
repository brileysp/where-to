/**
 * Repack places.slider_monthly_weather_meta so each repeated "who wrote this" stamp is stored once (13 Dec 2026, Data Transfer Deep Check, owner's yes).
 * New writes are packed automatically by the column (schema.ts, month-stamps.ts); this rewrites what is already stored.
 *
 * Run ONLY after the code that reads the packed form is merged and live: older code reads a packed value as nonsense.
 *   npx tsx --env-file=.env.local scripts/pack-month-stamps.ts            dry run from the saved copy (.cache/place-rows.json), no database reads
 *   npx tsx --env-file=.env.local scripts/pack-month-stamps.ts --apply    backs up the column to .cache/backups/, rewrites each row, checks it reads back the same
 * Leaves updated_at alone on purpose: the meaning is unchanged, so no cache needs to download the rows again.
 */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { eq, sql } from 'drizzle-orm';
import { isDeepStrictEqual } from 'node:util';
import { packMonthStamps, unpackMonthStamps } from '@/lib/db/month-stamps';

const apply = process.argv.includes('--apply');
const mb = (n: number) => (n / 1e6).toFixed(2) + ' MB';

(async () => {
  if (!apply) {
    const rows = JSON.parse(readFileSync('.cache/place-rows.json', 'utf8')) as Array<{ id: string; sliderMonthlyWeatherMeta: unknown }>;
    let before = 0, after = 0;
    for (const r of rows) { before += JSON.stringify(r.sliderMonthlyWeatherMeta ?? {}).length; after += JSON.stringify(packMonthStamps(unpackMonthStamps(r.sliderMonthlyWeatherMeta))).length; }
    console.log(`dry run, ${rows.length} places: ${mb(before)} now, ${mb(after)} packed (${Math.round((1 - after / before) * 100)}% smaller). Nothing written.`);
    process.exit(0);
  }
  const { db } = await import('@/lib/db/client');
  const { places } = await import('@/lib/db/schema');
  const raw = ((await db.execute(sql`select id, slider_monthly_weather_meta as m from places order by id`)) as unknown as { rows?: Array<{ id: string; m: unknown }> });
  const rows = raw.rows ?? (raw as unknown as Array<{ id: string; m: unknown }>);
  mkdirSync('.cache/backups', { recursive: true });
  const file = `.cache/backups/slider-monthly-weather-meta-${new Date().toISOString().slice(0, 19).replace(/:/g, '')}.json`;
  writeFileSync(file, JSON.stringify(rows));
  console.log(`backed up ${rows.length} rows to ${file}`);
  let changed = 0;
  for (const r of rows) {
    const lists = unpackMonthStamps(r.m);
    if (isDeepStrictEqual(packMonthStamps(lists), r.m)) continue;
    await db.update(places).set({ sliderMonthlyWeatherMeta: lists }).where(eq(places.id, r.id));
    changed++;
  }
  const back = ((await db.execute(sql`select id, slider_monthly_weather_meta as m from places order by id`)) as unknown as { rows?: Array<{ id: string; m: unknown }> });
  const after = back.rows ?? (back as unknown as Array<{ id: string; m: unknown }>);
  const bad = after.filter((a, i) => !isDeepStrictEqual(unpackMonthStamps(a.m), unpackMonthStamps(rows[i].m)));
  const size = (xs: Array<{ m: unknown }>) => xs.reduce((n, x) => n + JSON.stringify(x.m).length, 0);
  console.log(`rewrote ${changed} rows; ${mb(size(rows))} -> ${mb(size(after))}; ${bad.length ? 'MISMATCH in ' + bad.map((b) => b.id).join(', ') : 'every row reads back the same'}`);
  process.exit(bad.length ? 1 : 0);
})();
