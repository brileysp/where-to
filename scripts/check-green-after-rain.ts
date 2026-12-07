/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/check-green-after-rain.ts
// Standard S16: a Scenic Landscapes green boost raises only dry months right after the rains, by 0.3 at most.
// For each place in scripts/data/scenic-green-after-rain.json, compares the live Scenic months with the stored before/after and
// checks the live months against the rule. Exit 1 on any problem.
import { getPrimaryPlaceRows } from '../src/lib/db/queries/primary-place-rows';
import { scorePlace } from '../src/lib/db/queries/places';
import { PLACE } from '../src/lib/places/keys.generated';
import { greenBoostProblems } from '../src/lib/authoring/green-after-rain';
import data from './data/scenic-green-after-rain.json';
(async () => {
  const rows = new Map((await getPrimaryPlaceRows()).map((r: any) => [r.id, r]));
  let bad = 0;
  const same = (a: number[], b: number[]) => a.every((x, i) => Math.abs(x - b[i]) < 0.05);
  for (const e of data) {
    const r = rows.get((PLACE as any)[e.slug]);
    const live: number[] | undefined = r && scorePlace(r).monthly.scenicLandscapes;
    if (!live) { console.log(`${e.label}: no live Scenic months`); bad++; continue; }
    const state = same(live, e.after) ? (same(live, e.before) ? 'no change proposed' : 'boost applied') : same(live, e.before) ? 'not applied yet' : 'live months differ from both before and after';
    const p = greenBoostProblems(e.rainMm, e.before, live);
    if (p.length || state.startsWith('live')) bad++;
    console.log(`${e.label}: ${state}${p.length ? ' | ' + p.join('; ') : ''}`);
  }
  console.log(`${data.length} places checked, ${bad} with problems.`);
  process.exit(bad ? 1 : 0);
})();
