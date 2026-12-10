/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/fix-zero-months-dec07.ts [--apply]
// Owner, 7 Dec 2026 (bug check two, item 3: "fix anything that's obvious"): months scored 0 although the interest can still be done, against
// standard S12 (0 only when no kind of the interest works). None of these cells has month texts, so only scores change. Sources:
//   Pompeii and Herculaneum open all winter (Pompeii winter hours 9:00-17:00, 15 Oct-15 Mar; closed only 25 Dec and 1 Jan: pompeiionline.net FAQ).
//   Dubrovnik's walls open all year except 25 Dec, shorter winter hours (citywallsdubrovnik.hr FAQ); Diocletian's Palace is Split's old town.
//   Costa del Sol golf: winter and early spring are the main golf season, December-February highs 16-20 C (malaga.us, rioreal.com).
//   Phuket: resorts stay open and run rainy-season deals May-October (phuket101.net). Barbados and Okinawa resorts stay open in storm season.
//   Taiwan: January-February is Taipei's cool, dry-ish season; museums close at most a day or two at Lunar New Year.
// Rule for a stretch of off-season 0s: just under the lower of the two open months on either side (first month -0.3, middle -0.4, last -0.2,
// so the quiet season sits a little below the shoulder months and warms toward spring; no last digit .0 or .5, S01).
// Storm and heat months use a stated level instead (Rainy months near 60% of the peak; Andalucía golf in the heat near 20-40%).
import { eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { places } from '../src/lib/db/schema';
import { applyAdminEdits } from '../src/lib/admin/apply-edits';
import { SYSTEM_ACTOR } from '../src/lib/gemini/apply-actor';
import { parseSliderCurve } from '../src/lib/scoring/curve';
import { PLACE } from '../src/lib/places/keys.generated';

const APPLY = process.argv.includes('--apply');
type Fix = { place: string; key: string; set?: Record<number, number>; ramp?: number[] };
// ramp: the zero months (1-12) to fill by the nearest-open-month rule. set: explicit month values.
const FIXES: Fix[] = [
  { place: 'amalfi-coast', key: 'historyArchaeology', ramp: [12, 1, 2] },
  { place: 'amalfi-coast', key: 'cityExploration', ramp: [12, 1, 2] },
  { place: 'amalfi-coast', key: 'religiousSites', ramp: [12, 1, 2] },
  { place: 'amalfi-coast', key: 'familyFun', ramp: [12, 1, 2] },
  { place: 'dalmatian-coast', key: 'historyArchaeology', ramp: [12, 1, 2] },
  { place: 'dalmatian-coast', key: 'religiousSites', ramp: [12, 1, 2] },
  { place: 'dalmatian-coast', key: 'familyFun', ramp: [12, 1, 2] },
  { place: 'santorini-and-cyclades', key: 'cityExploration', ramp: [11, 12, 1, 2] },
  { place: 'santorini-and-cyclades', key: 'familyFun', ramp: [11, 12, 1, 2] },
  { place: 'taiwan', key: 'historyArchaeology', ramp: [1, 2] },
  { place: 'taiwan', key: 'cityExploration', ramp: [1, 2] },
  { place: 'taiwan', key: 'indigenousCultures', ramp: [1, 2] },
  { place: 'andalucia', key: 'golf', ramp: [11, 12, 1, 2, 3], set: { 6: 2.3, 7: 1.4, 8: 1.6 } },
  { place: 'andalucia', key: 'geologyVolcanoes', ramp: [11, 12, 1, 2, 3] },
  { place: 'andalucia', key: 'adventureSports', ramp: [11, 12, 1, 2, 3] },
  { place: 'andalucia', key: 'mountainBiking', ramp: [11, 12, 1, 2, 3] },
  { place: 'andalucia', key: 'landscapePhotography', ramp: [11, 12, 1, 2, 3] },
  { place: 'phuket-and-krabi', key: 'allInclusive', set: { 6: 3.1, 7: 3.2, 8: 3.1, 9: 2.6, 10: 2.8 } },
  { place: 'barbados', key: 'allInclusive', set: { 8: 2.9, 9: 2.4, 10: 2.6 } },
  { place: 'okinawa', key: 'allInclusive', set: { 8: 1.1, 9: 1.2 } },
];
const tidy = (v: number) => { let x = Math.round(v * 10) / 10; if (Math.round(x * 10) % 5 === 0) x = Math.round((x - 0.1) * 10) / 10; return Math.max(0.1, x); };

(async () => {
  const { getPrimaryPlaceRows } = await import('../src/lib/db/queries/primary-place-rows'); const { scorePlace } = await import('../src/lib/db/queries/places');
  const rows = (await getPrimaryPlaceRows()) as any[];
  const byPlace = new Map<string, Array<{ key: string; after: number[] }>>();
  for (const f of FIXES) {
    const id = (PLACE as Record<string, string>)[f.place]; if (!id) throw new Error('unknown place ' + f.place);
    const r = rows.find((x) => x.id === id); const now = ((scorePlace(r) as any).monthly[f.key] as number[]).map((x) => Math.round(x * 10) / 10);
    const after = [...now];
    for (const [m, v] of Object.entries(f.set ?? {})) { if (now[+m - 1] !== 0) throw new Error(`${r.name} ${f.key} month ${m} is not 0`); after[+m - 1] = v; }
    const ramp = new Set(f.ramp ?? []);
    for (const m of ramp) if (now[m - 1] !== 0) throw new Error(`${r.name} ${f.key} month ${m} is not 0`);
    // contiguous stretches of ramp months (wrapping round the year)
    const starts = [...ramp].filter((m) => !ramp.has(m === 1 ? 12 : m - 1));
    for (const start of starts) {
      const block: number[] = []; for (let m = start; ramp.has(m) && block.length < 12; m = m === 12 ? 1 : m + 1) block.push(m);
      const before = now[(start + 10) % 12], last = block[block.length - 1], after_ = now[last % 12];
      const base = Math.min(before, after_);
      block.forEach((m, i) => { const off = i === 0 ? 0.3 : i === block.length - 1 ? 0.2 : 0.4; after[m - 1] = tidy(base - off); });
    }
    console.log(`${r.name} / ${f.key}\n   now   ${now.map((x) => x.toFixed(1)).join(' ')}\n   after ${after.map((x) => x.toFixed(1)).join(' ')}`);
    (byPlace.get(id) ?? byPlace.set(id, []).get(id)!).push({ key: f.key, after });
  }
  if (!APPLY) { console.log('dry run; pass --apply'); process.exit(0); }
  for (const [id, list] of byPlace) {
    const [p]: any[] = await db.select().from(places).where(eq(places.id, id));
    const curves = { ...(p.sliderCurves ?? {}) };
    for (const { key, after } of list) curves[key] = parseSliderCurve({ anchors: after.map((v, i) => ({ month: i + 1, value: v })) });
    const res = await applyAdminEdits([{ entityType: 'destination', entityId: id, field: 'sliderCurves', value: curves, loadedUpdatedAt: p.updatedAt.toISOString() }] as never, SYSTEM_ACTOR);
    if (res.errors.length || res.conflicts.length) throw new Error(JSON.stringify(res));
  }
  console.log('saved');
  process.exit(0);
})();
