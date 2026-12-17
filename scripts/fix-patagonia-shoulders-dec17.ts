/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/fix-patagonia-shoulders-dec17.ts [--apply]
// Owner, 17 Dec 2026: "Look into why TdP looks so good in May and Sept. on about tab", then "yes, fix TDP score data".
// Found: Landscape photography, Camping & backcountry and National parks had no month shape of their own, so they sat at a flat 10 from
// September to May (6 in June-August) and lifted the About tab's "Best months for a typical visitor" in May and September to the peak.
// Neither Patagonia place had any cold months, so weather comfort stayed near 7 all year.
// Sources:
//   Campsites and refugios open in stages from mid-September to November and run to about April; the O circuit closes 30 March; most
//   refugios suspend operations in winter; the free CONAF campsites are closed (worldlyadventurer.com camping guide; Las Torres help
//   centre, opening and closing dates; wanderlustdesigners.com 2025/26 refugio guide). One refugio (Norte) ran a winter season 1 May-31 Aug.
//   El Chaltén: most restaurants close May-September; some cabins and hostels stay open; the park stays open but most tours stop and winter
//   brings snow and ice higher up (elchalten.com FAQ and recommendations; sayhueque.com when to travel).
//   April is autumn colour (lenga beech) in both places, so photography stays high in March-April.
// Cold months: the app's own line for "cold" is an afternoon high under 50 F (WEATHER_BAND_FROM_F). Stored highs: Torres del Paine Jun 44,
//   Jul 46, Aug 48 (May 52, Sep 54); El Chaltén May 48, Jun 42, Jul 41, Aug 44 (Sep 52). Severity moderate (no extra penalty).
// Values avoid .0 and .5 below 10 (S01); no month is 0 (S12: winter photography and refuge-based winter trekking still work).

const APPLY = process.argv.includes('--apply');
type Fix = { place: string; cold: number[]; curves: Record<string, number[]> };
export const PATAGONIA_FIXES: Fix[] = [
  {
    place: 'torres-del-paine',
    cold: [6, 7, 8],
    curves: {
      landscapePhotography: [10, 10, 9.6, 9.3, 7.2, 6.1, 5.8, 6.2, 6.7, 8.1, 9.4, 10],
      nationalParks: [10, 10, 9.4, 8.3, 5.9, 4.8, 4.6, 4.9, 5.7, 7.8, 9.2, 10],
      campingBackcountry: [10, 10, 9.1, 6.8, 2.3, 1.1, 0.9, 1.2, 2.4, 6.7, 8.8, 10],
    },
  },
  {
    place: 'el-chalten-and-el-calafate',
    cold: [5, 6, 7, 8],
    curves: {
      landscapePhotography: [10, 10, 9.7, 9.4, 7.1, 5.6, 5.6, 5.6, 6.6, 8.2, 9.3, 10],
      campingBackcountry: [10, 10, 9.2, 7.9, 3.8, 1.7, 1.4, 1.8, 3.1, 6.9, 8.7, 10],
    },
  },
];

if (require.main === module) (async () => {
  const { eq } = await import('drizzle-orm');
  const { db } = await import('../src/lib/db/client');
  const { places } = await import('../src/lib/db/schema');
  const { applyAdminEdits } = await import('../src/lib/admin/apply-edits');
  const { SYSTEM_ACTOR } = await import('../src/lib/gemini/apply-actor');
  const { parseSliderCurve } = await import('../src/lib/scoring/curve');
  const { PLACE } = await import('../src/lib/places/keys.generated');
  const { scorePlace } = await import('../src/lib/db/queries/places');
  const { timingScoreForMonth } = await import('../src/lib/scoring/rank');
  const { inArray } = await import('drizzle-orm');
  const ids = PATAGONIA_FIXES.map((f) => (PLACE as Record<string, string>)[f.place]);
  const rows = (await db.select().from(places).where(inArray(places.id, ids))) as any[];
  const f1 = (a: number[]) => a.map((x) => x.toFixed(1).padStart(5)).join('');
  for (const f of PATAGONIA_FIXES) {
    const id = (PLACE as Record<string, string>)[f.place];
    const r = rows.find((x) => x.id === id);
    const before = scorePlace(r) as any;
    const curves = { ...(r.sliderCurves ?? {}) };
    for (const [k, v] of Object.entries(f.curves)) curves[k] = parseSliderCurve({ anchors: v.map((value, i) => ({ month: i + 1, value })) });
    const after = scorePlace({ ...r, sliderCurves: curves, coldMonths: f.cold, coldSeverity: 'moderate' }) as any;
    console.log(`\n== ${r.name}`);
    console.log('typical visitor now  ', f1(Array.from({ length: 12 }, (_, i) => timingScoreForMonth(before, i))));
    console.log('typical visitor after', f1(Array.from({ length: 12 }, (_, i) => timingScoreForMonth(after, i))));
    for (const k of Object.keys(after.monthly)) {
      const a = before.monthly[k] as number[], b = after.monthly[k] as number[];
      if (a.some((x, i) => Math.abs(x - b[i]) > 0.05)) console.log(`${k.padEnd(22)} now  `, f1(a), `\n${''.padEnd(22)} after`, f1(b));
    }
    if (!APPLY) continue;
    const [p]: any[] = await db.select().from(places).where(eq(places.id, id));
    const res = await applyAdminEdits(
      [
        { entityType: 'destination', entityId: id, field: 'sliderCurves', value: curves, loadedUpdatedAt: p.updatedAt.toISOString() },
        { entityType: 'destination', entityId: id, field: 'coldMonths', value: f.cold, loadedUpdatedAt: p.updatedAt.toISOString() },
        { entityType: 'destination', entityId: id, field: 'coldSeverity', value: 'moderate', loadedUpdatedAt: p.updatedAt.toISOString() },
      ] as never,
      SYSTEM_ACTOR,
    );
    if (res.errors.length || res.conflicts.length) throw new Error(JSON.stringify(res));
    console.log('saved');
  }
  if (!APPLY) console.log('\ndry run; pass --apply');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
