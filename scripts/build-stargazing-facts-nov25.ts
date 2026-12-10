// 25 Nov 2026: builds the facts block for the full Stargazing batch (all 200 places): computed darkness hours and lowest sun height, measured night cloud
// (Open-Meteo archive, 2021 to 2023, 10 pm to 4 am) at one point per place, our recorded sky ratings, and the smoke, haze or dust months with their stated cuts.
// The point is the place's own coordinates, except where scripts/data/stargazing-points-nov25.json moves it to the best viewing area (owner approved 25 Nov 2026).
// Night cloud is cached in scripts/data/stargazing-night-cloud-nov25.json so a rebuild after a ratings change needs no weather calls.
// Usage: PLACE_ROWS_SNAPSHOT=1 npx tsx scripts/build-stargazing-facts-nov25.ts [--cloud-only]  -> writes scripts/data/stargazing-all-facts-nov25.json ({"stargazing|<id>": text})
import { readFileSync, writeFileSync, existsSync } from 'fs'; import { join } from 'path';
for (const line of readFileSync(join(__dirname, '..', '.env.local'), 'utf8').split('\n')) { const t = line.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i === -1) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
const D = join(__dirname, 'data'); const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function getJson(url: string): Promise<any> { for (let a = 0; a < 6; a++) { try { const r = await fetch(url); if (r.ok) return await r.json(); if (r.status === 429) { await sleep(20000 * (a + 1)); continue; } await sleep(5000); } catch { await sleep(5000 * (a + 1)); } } throw new Error('Open-Meteo kept failing'); }
const fmt = (a: number[], d = 0) => MONTHS.map((m, i) => `${m} ${a[i].toFixed(d)}`).join(', ');
async function nightCloud(lat: number, lng: number): Promise<number[]> {
  const j = await getJson(`https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lng}&start_date=2021-01-01&end_date=2023-12-31&hourly=cloud_cover&timezone=auto`);
  const sum = new Array(12).fill(0), n = new Array(12).fill(0);
  j.hourly.time.forEach((t: string, i: number) => { const h = +t.slice(11, 13); if (h >= 22 || h < 4) { const m = +t.slice(5, 7) - 1; const v = j.hourly.cloud_cover[i]; if (v != null) { sum[m] += v; n[m]++; } } });
  return sum.map((s, m) => (n[m] ? s / n[m] : NaN));
}
const rt = (o: any, keys: Array<[string, string]>) => keys.filter(([k]) => typeof o?.[k] === 'number').map(([k, l]) => `${l} ${o[k]}`).join('; ');
(async () => {
  const { installLabelFilter } = await import('../src/lib/places/console-labels'); await installLabelFilter(); // standard D03: a report never prints a place key
  const { getPrimaryPlaceRows } = await import('../src/lib/db/queries/primary-place-rows'); const { db } = await import('../src/lib/db/client'); const { placeInterestFacts } = await import('../src/lib/db/schema'); const { eq } = await import('drizzle-orm');
  const { darkHoursByMonth, lowestSunAltitudeByMonth } = await import('../src/lib/astro/darkness');
  const rows = ((await getPrimaryPlaceRows()) as any[]).filter((r) => !(r.naSliders ?? []).includes('stargazing'));
  const facts = new Map((await db.select().from(placeInterestFacts).where(eq(placeInterestFacts.interestKey, 'stargazing'))).map((f) => [f.placeId, f.facts as any]));
  const moves = JSON.parse(readFileSync(join(D, 'stargazing-points-nov25.json'), 'utf8')) as Record<string, { lat: number; lng: number; site: string }>;
  const haze = JSON.parse(readFileSync(join(D, 'stargazing-haze-nov25.json'), 'utf8')) as Record<string, { cuts: Record<string, number>; why: string; kind: string }>;
  const CACHE = join(D, 'stargazing-night-cloud-nov25.json'); const cache: Record<string, { lat: number; lng: number; cloud: number[] }> = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
  const cloudOnly = process.argv.includes('--cloud-only'); const OUT = join(D, 'stargazing-all-facts-nov25.json'); const out: Record<string, string> = {};
  let fetched = 0;
  for (const r of rows) {
    const mv = moves[r.id]; const lat = mv?.lat ?? Number(r.latitude); const lng = mv?.lng ?? Number(r.longitude);
    if (!cache[r.id] || cache[r.id].lat !== lat || cache[r.id].lng !== lng) { cache[r.id] = { lat, lng, cloud: await nightCloud(lat, lng) }; writeFileSync(CACHE, JSON.stringify(cache)); fetched++; process.stdout.write('.'); await sleep(1500); }
    if (cloudOnly) continue;
    const f = facts.get(r.id) ?? {}; const lines: string[] = [];
    lines.push(`Hours of astronomical darkness (the sun more than 18 degrees below the horizon) on the middle day of each month, computed from latitude: ${fmt(darkHoursByMonth(lat), 1)}. 0 means the sky never gets fully dark.`);
    lines.push(`The sun's lowest height at night on the middle day of each month, in degrees from the horizon (computed from latitude; negative means below the horizon, positive means the sun stays above it all night): ${fmt(lowestSunAltitudeByMonth(lat), 0)}. Below -18 the sky is fully dark; -18 to -12 most stars still show; -12 to -9 only the brightest stars and planets; -9 to -6 a few of the very brightest; above -6 (twilight all night, or the sun above the horizon) no star shows at all.`);
    lines.push(`Average cloud cover between 10 pm and 4 am local time, 2021 to 2023 (percent): ${fmt(cache[r.id].cloud)}.`);
    lines.push(`Our recorded ratings (sky darkness and the dark-sky tick were reviewed against the DarkSky list and published site values on 25 Nov 2026; the other ratings are drafts, not source-checked): sky darkness Bortle class ${f.bortle ?? 'unknown'} for the best sky within about two hours' drive (this describes how the rating was made; never write "within two hours" in the text: name the actual spot and its real driving time from the nearest named city); ${rt(f, [['clearHighSkies', 'clear high skies (0-10)'], ['skyPhotography', 'night sky photography (0-10)']])}; certified dark-sky place ${f.darkSkyCertified ? 'yes' : 'no'}; nights at the best sites usually ${f.nightConditions ?? 'unknown'}.`);
    const hz = haze[r.id];
    if (hz) { const parts = Object.entries(hz.cuts).sort((a, b) => ((+a[0] + 11) % 12) - ((+b[0] + 11) % 12)).map(([m, c]) => `${MONTHS[+m - 1]} (cut about ${c} percent)`); lines.push(`Recorded ${hz.kind === 'dust' ? 'dust or haze' : 'smoke or haze'} months: ${parts.join(', ')}. ${hz.why} Do not call these months clear or peak; lower each by the stated cut on top of the cloud figures.`); }
    lines.push(mv ? `Figures below are for one representative point (latitude ${lat.toFixed(1)}, longitude ${lng.toFixed(1)}), chosen as the best viewing area of this place: ${mv.site}.` : `Figures below are for one representative point (latitude ${lat.toFixed(1)}, longitude ${lng.toFixed(1)}); for a large place the best sites may differ.`);
    out[`stargazing|${r.id}`] = lines.join('\n');
  }
  if (!cloudOnly) { writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log(`\n${Object.keys(out).length} cells have facts -> ${OUT}`); } else console.log(`\ncloud cache: ${Object.keys(cache).length} places (${fetched} fetched)`);
  process.exit(0);
})().catch((e) => { console.log('ERR', e.cause?.message ?? e.stack); process.exit(1); });
