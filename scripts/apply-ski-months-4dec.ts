/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: PLACE_ROWS_FRESH=1 npx tsx --env-file=.env.local scripts/apply-ski-months-4dec.ts [--apply]
// Owner, 4 Dec 2026: "what about cross country skiing? that doesnt feel like a zero!" Standard S12: a skiing month is 0 only when no skiing
// of any kind (lifts, cross-country, touring) can be done there. The old formula months were steps: Finnish Lapland 0 in April (its best
// cross-country month), Banff and Aspen 0 in April, Zermatt 0 all summer (year-round glacier), Queenstown 9.1 in April, New York in June.
// data/rescore-4dec/ski-months.tsv holds all 12 months for each place it lists, judged by hand; they are saved as the place's skiing month
// overrides (all 12, replacing any earlier ones, so a later curve refit cannot move them). Supersedes apply-ski-seasons-4dec.ts for these places.
import { readFileSync } from 'node:fs';
const r1 = (x: number) => Math.round(x * 10) / 10;
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client');
  const { places } = await import('../src/lib/db/schema');
  const { eq } = await import('drizzle-orm');
  const { scorePlace } = await import('../src/lib/db/queries/places');
  const { applyAdminEdits } = await import('../src/lib/admin/apply-edits');
  const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const KEY = 'skiingSnowboarding';
  const rows = readFileSync('data/rescore-4dec/ski-months.tsv', 'utf8').trim().split('\n').map((l) => l.split('\t'));
  let bad = 0;
  for (const r of rows) {
    const id = r[0];
    const want = r.slice(1, 13).map(Number);
    if (want.length !== 12 || want.some((v) => !(v >= 0 && v <= 10))) throw new Error(`${id}: bad months`);
    const [row] = (await db.select().from(places).where(eq(places.id, id))) as any[];
    const before: number[] = (scorePlace(row) as any).monthly[KEY].map(r1);
    console.log(`${String(row.name).padEnd(28)} ${before.join(' ')}\n${''.padEnd(28)} ${want.join(' ')}`);
    if (!apply) continue;
    const ov = { ...((row.scoreOverrides as any) ?? {}), [KEY]: Object.fromEntries(want.map((v, i) => [String(i), v])) };
    const res = await applyAdminEdits([{ entityType: 'destination', entityId: id, field: 'scoreOverrides', value: ov, loadedUpdatedAt: row.updatedAt.toISOString() }], CLAUDE_ACTOR);
    if (res.errors.length || res.conflicts.length) { console.log('PROBLEM', id, JSON.stringify(res.errors), JSON.stringify(res.conflicts)); bad++; continue; }
    const [after] = (await db.select().from(places).where(eq(places.id, id))) as any[];
    const shown: number[] = (scorePlace(after) as any).monthly[KEY].map(r1);
    if (shown.some((v, i) => Math.abs(v - want[i]) > 0.05)) { console.log('MISMATCH', id, shown.join(' ')); bad++; }
  }
  console.log(apply ? `applied; ${bad} problem(s)` : `dry run; ${bad} problem(s)`);
  process.exit(0);
})();
