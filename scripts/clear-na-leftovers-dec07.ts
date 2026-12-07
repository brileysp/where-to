/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: npx tsx --env-file=.env.local scripts/clear-na-leftovers-dec07.ts [--apply]
// Owner, 7 Dec 2026 (bug check two, item 2, approved): nine N/A interests still held old scores of 5 or more, and sorting the list by that
// interest ranked them (Northern Tanzania 9th for Beaches & Swimming from old Zanzibar scores). By the N/A convention the interest's curve,
// texts, overrides and base score are cleared; the N/A reason is kept. Saved through applyAdminEdits (audit rows). Dry run unless --apply.
import { eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { places } from '../src/lib/db/schema';
import { applyAdminEdits } from '../src/lib/admin/apply-edits';
import { SYSTEM_ACTOR } from '../src/lib/gemini/apply-actor';
import { PLACE } from '../src/lib/places/keys.generated';

const CELLS: Record<string, string[]> = {
  'northern-tanzania': ['beachesSwimming', 'diving', 'windSports', 'whaleWatching'],
  'antarctic-peninsula': ['luxuryHotels'],
  bhutan: ['festivals'],
  'chilean-lake-district': ['beachesSwimming'],
  'petra-and-wadi-rum': ['festivals'],
  'olympic-national-park': ['coffeeTea'],
};
const APPLY = process.argv.includes('--apply');
const MAP_FIELDS = ['sliderCurves', 'sliderOverview', 'sliderMonthlyWeather', 'sliderOverviewMeta', 'sliderMonthlyWeatherMeta', 'scoreOverrides', 'baseScores'] as const;

(async () => {
  let problems = 0;
  for (const [slug, keys] of Object.entries(CELLS)) {
    const id = (PLACE as Record<string, string>)[slug];
    if (!id) throw new Error('unknown place ' + slug);
    const [p]: any[] = await db.select().from(places).where(eq(places.id, id));
    const notNA = keys.filter((k) => !(p.naSliders ?? []).includes(k));
    if (notNA.length) throw new Error(`${p.name}: not N/A: ${notNA.join(', ')}`);
    const patches: any[] = [];
    for (const f of MAP_FIELDS) {
      const cur = (p[f] ?? {}) as Record<string, unknown>;
      if (!keys.some((k) => k in cur)) continue;
      patches.push({ field: f, value: Object.fromEntries(Object.entries(cur).filter(([k]) => !keys.includes(k))) });
    }
    if (keys.some((k) => (p.authoredCurves ?? []).includes(k))) patches.push({ field: 'authoredCurves', value: (p.authoredCurves ?? []).filter((k: string) => !keys.includes(k)) });
    const noReason = keys.filter((k) => !(p.naReasons ?? {})[k]);
    console.log(`${p.name}: ${keys.join(', ')} -> ${patches.map((x) => x.field).join(', ')}${noReason.length ? `  (no N/A reason on file: ${noReason.join(', ')})` : ''}`);
    if (!APPLY || !patches.length) continue;
    const loadedUpdatedAt = p.updatedAt.toISOString();
    const res = await applyAdminEdits(patches.map((x) => ({ entityType: 'destination', entityId: id, loadedUpdatedAt, ...x })) as never, SYSTEM_ACTOR);
    if (res.errors.length || res.conflicts.length) { problems++; console.log('PROBLEM', JSON.stringify(res.errors), JSON.stringify(res.conflicts)); }
  }
  console.log(APPLY ? (problems ? 'finished with problems' : 'saved') : 'dry run; pass --apply');
  process.exit(problems ? 1 : 0);
})();
