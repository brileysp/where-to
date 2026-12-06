/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/check-walking-safari-hiking.ts
// Standard S13: guided game walks are not hiking. Lists places whose Hiking texts are about walking safaris yet peak above 6.6. Exit 1 on any hit.
import { getPrimaryPlaceRows } from '../src/lib/db/queries/primary-place-rows';
import { scorePlace } from '../src/lib/db/queries/places';
import { walkingSafariHits } from '../src/lib/authoring/walking-safari';
(async () => {
  const all = await getPrimaryPlaceRows();
  const rows = all.filter((r: any) => !(r.naSliders ?? []).includes('hiking')).flatMap((r: any) => {
    const m = scorePlace(r).monthly.hiking;
    return m ? [{ id: r.id, label: r.name, monthly: m, texts: r.sliderMonthlyWeather?.hiking ?? [] }] : [];
  });
  const hits = walkingSafariHits(rows);
  if (process.argv.includes('--plus3')) console.log('if 3 higher:', walkingSafariHits(rows.map((r) => ({ ...r, monthly: r.monthly.map((x: number) => x + 3) }))).map((h) => h.label).join(', '));
  for (const h of hits) console.log(`${h.label}: Hiking peaks at ${h.peak.toFixed(1)}, ${h.why}`);
  console.log(`${rows.length} places checked, ${hits.length} flagged.`);
  process.exit(hits.length ? 1 : 0);
})();
