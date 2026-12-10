// 30 Nov 2026: builds the place facts for the full Spa & Wellness Gemini batch (owner approved the six seasonal reasons on the Spa & Wellness page,
// https://claude.ai/artifact/L473k4spwX4wGezKich5Sf). One text block per "spaWellness|<place key>", from data we already hold; no weather calls:
//   - our four spa ratings (place_interest_facts, spaWellness);
//   - the place's seasons on record (dry, wet, hot, cold and low-season months) and whether seasonal businesses close in the low season;
//   - measured afternoon highs and rain days, reused from the Sunbathing facts (scripts/data/sunbathing-all-facts-nov16.json);
//   - stored storm and air-quality months (places.seasonal_hazards) and the evidenced haze months (scripts/data/sunbathing-haze-nov24.json).
// Writes scripts/data/spa-all-facts-nov30.json.
// Usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/build-spa-facts-nov30.ts
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const names = (ms: number[] | null | undefined) => (ms ?? []).slice().sort((a, b) => a - b).map((m) => MONTHS[m - 1]).join(', ');
const OUT = join(__dirname, 'data', 'spa-all-facts-nov30.json');

(async () => {
  const { installLabelFilter } = await import('../src/lib/places/console-labels'); await installLabelFilter(); // standard D03: never print a place key
  const { getPrimaryPlaceRows } = await import('../src/lib/db/queries/primary-place-rows');
  const { db } = await import('../src/lib/db/client');
  const { placeInterestFacts } = await import('../src/lib/db/schema');
  const { eq } = await import('drizzle-orm');
  const rows = (await getPrimaryPlaceRows()) as any[];
  if (rows.length < 150) throw new Error(`only ${rows.length} places read`);
  const facts = await db.select().from(placeInterestFacts).where(eq(placeInterestFacts.interestKey, 'spaWellness'));
  const sun = JSON.parse(readFileSync(join(__dirname, 'data', 'sunbathing-all-facts-nov16.json'), 'utf8')) as Record<string, string>;
  const haze = JSON.parse(readFileSync(join(__dirname, 'data', 'sunbathing-haze-nov24.json'), 'utf8')) as { places: Array<{ id: string; status: string; hazyMonths: number[]; evidence: string }> };
  const out: Record<string, string> = {};
  let n = 0, noRatings = 0;
  for (const r of rows) {
    if ((r.naSliders ?? []).includes('spaWellness')) continue;
    const f = (facts.find((x) => x.placeId === r.id)?.facts ?? {}) as Record<string, unknown>;
    const lines: string[] = [];
    const rate = ([['daySpas', 'day spas and massage'], ['thermalBaths', 'thermal baths and hammams'], ['wellnessResorts', 'wellness resort stays'], ['clinicalWellness', 'clinical and medical wellness']] as const)
      .filter(([k]) => typeof f[k] === 'number').map(([k, l]) => `${l} ${f[k]}`).join('; ');
    if (rate) lines.push(`Our recorded ratings (drafts, not source-checked, 0-10): ${rate}.`); else noRatings++;
    const seasons = [['dry', r.dryMonths], ['wet', r.wetMonths], ['hot', r.hotMonths], ['cold', r.coldMonths]].filter(([, m]) => (m as number[])?.length).map(([l, m]) => `${l} months ${names(m as number[])}`);
    if (seasons.length) lines.push(`The place's seasons on record (use the same ones in every text about this place): ${seasons.join('; ')}.`);
    if (r.lowMonths?.length) lines.push(`Low tourist season: ${names(r.lowMonths)}${r.shopClosures ? '; many seasonal businesses, including resort hotels, close then' : ''}.`);
    const s = sun[`sunbathing|${r.id}`];
    if (s) for (const l of s.split('\n')) if (/^Typical afternoon highs|^Days per month with at least/.test(l)) lines.push(l.replace(/ \(Coastal reanalysis[^)]*\)/, ''));
    const hz = (r.seasonalHazards ?? []).filter((h: any) => h.category === 'storm' || h.category === 'airQuality');
    for (const h of hz) lines.push(`On record: ${h.label.toLowerCase()} in ${names(h.months)} (${h.severity}).`);
    const hp = haze.places.find((p) => p.id === r.id && !hz.some((h: any) => h.category === 'airQuality'));
    if (hp) lines.push(`On record: smoke or haze in ${names(hp.hazyMonths)} (${hp.evidence})`);
    out[`spaWellness|${r.id}`] = lines.join('\n');
    n++;
  }
  writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(`${n} places have Spa & Wellness facts -> ${OUT} (${noRatings} without our ratings)`);
  process.exit(0);
})();
