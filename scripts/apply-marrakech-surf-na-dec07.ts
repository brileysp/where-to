/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: npx tsx --env-file=.env.local scripts/apply-marrakech-surf-na-dec07.ts [--apply]
// Owner, 7 Dec 2026 (bug check item 2, approved): Marrakech & Atlas scored Surfing 9.1 in January for breaks three to four hours' drive away,
// outside the place (own-area rule). Surfing becomes N/A: by catalog convention the interest's scores, texts and overrides are cleared and the
// reason is kept in naReasons. Saved through applyAdminEdits (audit rows). Dry run unless --apply.
import { eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { places } from '../src/lib/db/schema';
import { applyAdminEdits } from '../src/lib/admin/apply-edits';
import { SYSTEM_ACTOR } from '../src/lib/gemini/apply-actor';
import { PLACE } from '../src/lib/places/keys.generated';

const K = 'surfing';
const REASON = "Morocco's surf breaks (Anchor Point, Killer Point, Imsouane) are on the Atlantic coast, three to four hours' drive from Marrakech, outside this place.";
const APPLY = process.argv.includes('--apply');
const without = <T,>(obj: Record<string, T> | null | undefined): Record<string, T> => { const { [K]: _drop, ...rest } = (obj ?? {}) as Record<string, T>; return rest; };

(async () => {
  const id = PLACE['marrakech-and-atlas'];
  const [p] = await db.select().from(places).where(eq(places.id, id));
  if ((p.naSliders ?? []).includes(K)) { console.log('already N/A'); process.exit(0); }
  const loadedUpdatedAt = p.updatedAt.toISOString();
  const patches: any[] = [
    { field: 'naSliders', value: [...(p.naSliders ?? []), K] },
    { field: 'sliderCurves', value: without(p.sliderCurves as any) },
    { field: 'sliderOverview', value: without(p.sliderOverview as any) },
    { field: 'sliderMonthlyWeather', value: without(p.sliderMonthlyWeather as any) },
    { field: 'sliderOverviewMeta', value: without(p.sliderOverviewMeta as any) },
    { field: 'sliderMonthlyWeatherMeta', value: without(p.sliderMonthlyWeatherMeta as any) },
    { field: 'naReasons', value: { ...((p.naReasons as any) ?? {}), [K]: { reason: REASON, source: 'manual', by: 'owner (bug check, 7 Dec 2026)', at: new Date().toISOString() } } },
  ];
  if ((p.scoreOverrides as any)?.[K]) patches.push({ field: 'scoreOverrides', value: without(p.scoreOverrides as any) });
  if ((p.baseScores as any)?.[K] !== undefined) patches.push({ field: 'baseScores', value: without(p.baseScores as any) });
  console.log(`${p.name}: surfing -> N/A, ${patches.length} fields`);
  if (!APPLY) { console.log('dry run; pass --apply'); process.exit(0); }
  const res = await applyAdminEdits(patches.map((x) => ({ entityType: 'destination', entityId: id, loadedUpdatedAt, ...x })) as never, SYSTEM_ACTOR);
  if (res.errors.length || res.conflicts.length) { console.log('PROBLEM', JSON.stringify(res.errors), JSON.stringify(res.conflicts)); process.exit(1); }
  console.log('saved');
  process.exit(0);
})();
