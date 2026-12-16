// 16 Dec 2026: facts for the Skiing pilot (owner: "Yes, pilot"; rules approved on the pilot rulesets page). One text block per "skiingSnowboarding|<place key>":
//   - our Skiing ratings (place_interest_facts), drafts;
//   - the ski season: open and best months, from data/rescore-4dec/ski-months.tsv (owner-approved 4 Dec 2026, S12) or scripts/data/ski-season-months-dec16.json,
//     with the resorts that count and those too far away (S21);
//   - afternoon highs, latitude (polar night), the place's seasons on record and stored storm months.
// Usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/build-ski-facts-dec16.ts --only=zermatt-and-the-swiss-alps,... --out=scripts/data/ski-pilot-facts-dec16.json
import { readFileSync, writeFileSync } from 'fs';
const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const M = 'January February March April May June July August September October November December'.split(' ');
const list = (ms: number[]) => ms.length ? ms.map((m) => M[m - 1]).join(', ') : 'none';
(async () => {
  const { db } = await import('../src/lib/db/client'); const { places, placeInterestFacts } = await import('../src/lib/db/schema'); const { and, eq } = await import('drizzle-orm');
  const { resolvePlaceEntries } = await import('../src/lib/places/script-args');
  const ids = (await resolvePlaceEntries((arg('only') ?? '').split(',').filter(Boolean))).map((x: string) => x.split('|').pop()!);
  const tsv = new Map(readFileSync('data/rescore-4dec/ski-months.tsv', 'utf8').split('\n').filter(Boolean).map((l) => { const c = l.split('\t'); return [c[0], { v: c.slice(1, 13).map(Number), note: c[13] ?? '' }]; }));
  const extra = JSON.parse(readFileSync('scripts/data/ski-season-months-dec16.json', 'utf8'));
  const out: Record<string, string> = {};
  for (const id of ids) {
    const [p] = await db.select().from(places).where(eq(places.id, id));
    const [f] = await db.select().from(placeInterestFacts).where(and(eq(placeInterestFacts.placeId, id), eq(placeInterestFacts.interestKey, 'skiingSnowboarding')));
    const c = (f?.facts ?? {}) as Record<string, unknown>;
    const lines: string[] = [];
    lines.push(`Our recorded ratings (drafts, not source-checked, 0-10): downhill resort skiing ${c.downhillResort}; off-piste and backcountry ${c.offPiste}; cross-country skiing ${c.crossCountry}; beginner terrain ${c.beginnerFriendly}; advanced terrain ${c.advancedTerrain}; apres-ski and village ${c.apres}; snowboard parks and freeride ${c.snowboardParks}. Heli- or cat-skiing: ${c.heliCat ? 'yes' : 'no'}.`);
    const t = tsv.get(id); const e = extra[p.name];
    if (t) { const max = Math.max(...t.v); const open = t.v.map((v, i) => (v > 0 ? i + 1 : 0)).filter(Boolean); const best = t.v.map((v, i) => (v >= max * 0.85 && v > 0 ? i + 1 : 0)).filter(Boolean);
      lines.push(`Ski season on record: skiing of some kind in ${list(open)}; best months ${list(best)}. ${t.note}`); }
    else if (e) lines.push(`Ski season on record: best months ${list(e.core)}; open but thinner in ${list(e.edge)}. Kinds of skiing: ${e.kinds}. ${e.note}${e.excluded?.length ? ` Too far to count (more than about two hours each way): ${e.excluded.map((x: [string, number]) => `${x[0]} (about ${x[1]} hours)`).join(', ')}.` : ''}`);
    else lines.push('Ski season on record: none stored; judge it from the climate and the ski areas within about two hours.');
    lines.push(`The place's seasons on record: cold months ${list(p.coldMonths)}; wet months ${list(p.wetMonths)}; dry months ${list(p.dryMonths)}.`);
    if (p.afternoonHighsF?.length === 12) lines.push(`Typical afternoon highs by month, degrees F (climate tables): ${p.afternoonHighsF.map((v, i) => `${M[i].slice(0, 3)} ${v}`).join(', ')}.`);
    lines.push(`Latitude about ${Math.abs(p.latitude).toFixed(0)} degrees ${p.latitude >= 0 ? 'north' : 'south'}${Math.abs(p.latitude) >= 66 ? ' (inside the polar circle: polar night in midwinter)' : Math.abs(p.latitude) >= 60 ? ' (very short days in midwinter)' : ''}.`);
    const storms = ((p.seasonalHazards ?? []) as any[]).filter((h) => h.category === 'storm');
    if (storms.length) lines.push(`Storm months on record: ${storms.map((h) => `${h.label} (${list(h.months)})`).join('; ')}.`);
    out[`skiingSnowboarding|${id}`] = lines.join('\n');
  }
  writeFileSync(arg('out')!, JSON.stringify(out, null, 1)); console.log(`wrote ${Object.keys(out).length} fact blocks`); process.exit(0);
})();
