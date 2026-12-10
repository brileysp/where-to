/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/fix-flat-festivals-dec07.ts [--apply]
// Owner, 7 Dec 2026 (bug check two, item 4: "fix anything that's obvious"): three places scored Festivals the same in every month, though
// festivals depend on the month. Each keeps its old score as the peak, in the month of its biggest festival; other months follow the calendar:
//   Bavaria & Munich (was 10 all year): Oktoberfest mid-September to the first Sunday of October (10 / 8.3); Christmas markets late November
//     to 24 December (9.4); Tollwood summer festival June-July; Frühlingsfest April-May; Starkbierfest March; Fasching February; January quiet.
//   Mongolia (was 8 all year): Naadam 11-15 July (8); Golden Eagle Festival, Bayan-Ölgii, early October; Ice Festival on Lake Khövsgöl and
//     the Thousand Camel Festival in early March; Tsagaan Sar (Lunar New Year) in February, mostly at home; winter otherwise -20 C and quiet.
//   Chicago (was 6 all year): Blues Fest and Pride in June, Lollapalooza and the Air & Water Show in August (6); Jazz and Riot Fest in
//     September; St Patrick's Day river dyeing in March; Christkindlmarket late November-December; January-February little on.
// New Orleans at 9 all year was left: it has a major festival nearly every month.
import { eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { places } from '../src/lib/db/schema';
import { applyAdminEdits } from '../src/lib/admin/apply-edits';
import { SYSTEM_ACTOR } from '../src/lib/gemini/apply-actor';
import { parseSliderCurve } from '../src/lib/scoring/curve';
import { PLACE } from '../src/lib/places/keys.generated';

const APPLY = process.argv.includes('--apply');
const NEW: Record<string, { was: number; months: number[] }> = {
  'bavaria-and-munich': { was: 10, months: [3.6, 5.4, 5.8, 6.6, 6.4, 7.2, 7.3, 6.1, 10, 8.3, 6.2, 9.4] },
  mongolia: { was: 8, months: [1.3, 3.4, 4.6, 1.8, 2.1, 3.1, 8, 4.2, 3.3, 6.7, 1.6, 1.2] },
  chicago: { was: 6, months: [1.4, 1.7, 3.3, 2.4, 3.6, 6, 5.8, 6, 5.3, 3.2, 3.1, 3.8] },
};

(async () => {
  const { getPrimaryPlaceRows } = await import('../src/lib/db/queries/primary-place-rows'); const { scorePlace } = await import('../src/lib/db/queries/places');
  const rows = (await getPrimaryPlaceRows()) as any[];
  for (const [slug, n] of Object.entries(NEW)) {
    const id = (PLACE as Record<string, string>)[slug]; const r = rows.find((x) => x.id === id);
    const now = ((scorePlace(r) as any).monthly.festivals as number[]).map((x) => Math.round(x * 10) / 10);
    if (now.some((x) => x !== n.was)) throw new Error(`${r.name} Festivals is not flat ${n.was}: ${now.join(' ')}`);
    console.log(`${r.name}: ${now.join(' ')}  ->  ${n.months.join(' ')}`);
    if (!APPLY) continue;
    const [p]: any[] = await db.select().from(places).where(eq(places.id, id));
    const curves = { ...(p.sliderCurves ?? {}), festivals: parseSliderCurve({ anchors: n.months.map((v, i) => ({ month: i + 1, value: v })) }) };
    const res = await applyAdminEdits([{ entityType: 'destination', entityId: id, field: 'sliderCurves', value: curves, loadedUpdatedAt: p.updatedAt.toISOString() }] as never, SYSTEM_ACTOR);
    if (res.errors.length || res.conflicts.length) throw new Error(JSON.stringify(res));
  }
  console.log(APPLY ? 'saved' : 'dry run; pass --apply');
  process.exit(0);
})();
