/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: PLACE_ROWS_FRESH=1 npx tsx --env-file=.env.local scripts/apply-ski-seasons-4dec.ts [--apply]
// SUPERSEDED for the places in data/rescore-4dec/ski-months.tsv by apply-ski-months-4dec.ts (same day, after the cross-country correction); do not re-run it.
// Owner decision rs-sk-1 (review page PjK66cS45ggsUBMxCdG9q4, approved 4 Dec 2026): skiing scores showed lift skiing in months with
// no snow (Vermont 7.9 all year, Beijing 3.3 in July, Bariloche 6.2 in January). Months with no lift skiing go to 0; Tierra del Fuego
// drops to about 5 and Piedmont rises to about 8 to match their new downhill ratings. Norwegian Fjords keeps June and July for the
// Stryn summer glacier ski centre. Set as monthly score overrides (highest precedence); each change writes an audit row.
const MONTHS: Record<string, Record<number, number>> = {
  // index 0 = January
  vermont: { 3: 4.0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 3.0 },
  'beijing-and-great-wall': { 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 2.0 },
  seoul: { 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 2.0 },
  'yosemite-national-park': { 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0 },
  'black-forest': { 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0 },
  'tbilisi-and-the-caucasus': { 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0 },
  'yellowstone-national-park': { 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 },
  mendoza: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 3.1, 6: 6.0, 7: 6.0, 8: 3.1, 9: 0, 10: 0, 11: 0 },
  'argentine-lake-district': { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 9: 3.0, 10: 0, 11: 0 },
  'tierra-del-fuego': { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 4.4, 6: 5.0, 7: 5.0, 8: 4.0, 9: 2.0, 10: 0, 11: 0 },
  'lofoten-islands': { 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 },
  'north-cascades': { 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 },
  'norwegian-fjords': { 7: 0, 8: 0, 9: 0 },
  piedmont: { 0: 8.0, 1: 8.0, 2: 7.0, 3: 3.0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 7.0 },
  // Same rule, found by the flow re-check the same day: 19 more places still showed lift skiing in summer. Northern places go to 0 for
  // June to September (Vancouver Island May to November, Tokyo & Kyoto May to September); southern ones for their summer. Spring ski
  // touring months in Svalbard and Greenland are kept.
  ...Object.fromEntries(['bavaria-and-munich', 'budapest', 'churchill', 'denali-and-the-interior', 'great-smoky-mountains', 'greenland', 'hudson-valley',
    'nice-and-the-french-riviera', 'prague', 'provence', 'vienna'].map((k) => [k, { 5: 0, 6: 0, 7: 0, 8: 0 }])),
  // A save refits curves the formula still owns; for these two it moved October, so October is held at its old value.
  'scottish-highlands-and-isle-of-skye': { 5: 0, 6: 0, 7: 0, 8: 0, 9: 2.0 },
  wales: { 5: 0, 6: 0, 7: 0, 8: 0, 9: 1.0 },
  svalbard: { 6: 0, 7: 0, 8: 0 },
  'tokyo-and-kyoto': { 4: 0, 5: 0, 6: 0, 7: 0, 8: 0 },
  'vancouver-island': { 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0 },
  'chilean-lake-district': { 0: 0, 1: 0, 2: 0, 3: 0, 10: 0, 11: 0 },
  'atacama-desert': { 0: 0, 1: 0, 11: 0 },
  'north-island': { 0: 0, 1: 0, 2: 0, 10: 0, 11: 0 },
};
const r1 = (x: number) => Math.round(x * 10) / 10;
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client');
  const { places } = await import('../src/lib/db/schema');
  const { eq } = await import('drizzle-orm');
  const { scorePlace } = await import('../src/lib/db/queries/places');
  const { applyAdminEdits } = await import('../src/lib/admin/apply-edits');
  const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const { PLACE } = await import('../src/lib/places/keys.generated');
  const KEY = 'skiingSnowboarding';
  let bad = 0;
  for (const [slug, months] of Object.entries(MONTHS)) {
    const id = (PLACE as any)[slug];
    if (!id) { console.log('NO PLACE', slug); bad++; continue; }
    const [row] = (await db.select().from(places).where(eq(places.id, id))) as any[];
    const before: number[] = (scorePlace(row) as any).monthly[KEY].map(r1);
    const want = before.map((v, i) => (i in months ? months[i] : v));
    console.log(`${String(row.label ?? row.name).padEnd(26)} ${before.join(' ')}\n${''.padEnd(26)} ${want.join(' ')}`);
    if (!apply) continue;
    const ov = { ...((row.scoreOverrides as any) ?? {}) };
    ov[KEY] = { ...(ov[KEY] ?? {}), ...Object.fromEntries(Object.entries(months).map(([k, v]) => [String(k), v])) };
    const res = await applyAdminEdits([{ entityType: 'destination', entityId: id, field: 'scoreOverrides', value: ov, loadedUpdatedAt: row.updatedAt.toISOString() }], CLAUDE_ACTOR);
    if (res.errors.length || res.conflicts.length) { console.log('PROBLEM', slug, JSON.stringify(res.errors), JSON.stringify(res.conflicts)); bad++; continue; }
    const [after] = (await db.select().from(places).where(eq(places.id, id))) as any[];
    const shown: number[] = (scorePlace(after) as any).monthly[KEY].map(r1);
    if (shown.some((v, i) => Math.abs(v - want[i]) > 0.05)) { console.log('MISMATCH', slug, shown.join(' ')); bad++; }
  }
  console.log(apply ? `applied; ${bad} problem(s)` : `dry run; ${bad} problem(s)`);
  process.exit(0);
})();
