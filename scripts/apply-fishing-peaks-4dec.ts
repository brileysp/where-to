/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: PLACE_ROWS_FRESH=1 npx tsx --env-file=.env.local scripts/apply-fishing-peaks-4dec.ts [--apply]
// Owner decisions rs-fi-3 and rs-fi-4 (4 Dec 2026, review page PjK66cS45ggsUBMxCdG9q4): the Fishing score itself, for the 35 places in
// data/rescore-4dec/fishing-interest.tsv (Cuba 4 -> 9, Uganda 2 -> 7, Maasai Mara 4 -> 1 ...) and the 50 in fishing-raise.tsv (raised to their
// best kind of fishing minus 1). Each place's Fishing months are scaled so the best month lands on the new number and the shape of the year
// stays the same, then saved as all 12 monthly overrides (so a later curve refit cannot move them). One audit row per place.
import { readFileSync } from 'node:fs';
const r1 = (x: number) => Math.round(x * 10) / 10;
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client');
  const { places } = await import('../src/lib/db/schema');
  const { eq } = await import('drizzle-orm');
  const { scorePlace } = await import('../src/lib/db/queries/places');
  const { isSliderNA } = await import('../src/lib/scoring/destinations');
  const { applyAdminEdits } = await import('../src/lib/admin/apply-edits');
  const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const KEY = 'fishing';
  const read = (f: string) => readFileSync(f, 'utf8').trim().split('\n').map((l) => { const [k, v] = l.split('\t'); return [k, Number(v)] as const; });
  const targets = new Map([...read('data/rescore-4dec/fishing-interest.tsv'), ...read('data/rescore-4dec/fishing-raise.tsv')]);
  let bad = 0, done = 0;
  for (const [id, target] of targets) {
    const [row] = (await db.select().from(places).where(eq(places.id, id))) as any[];
    const d = scorePlace(row) as any;
    if (isSliderNA(d, KEY)) { console.log('N/A, skipped:', row.name); bad++; continue; }
    const before: number[] = d.monthly[KEY].map(r1);
    const peak = Math.max(...before);
    if (!(peak > 0)) { console.log('no Fishing months, skipped:', row.name); bad++; continue; }
    const want = before.map((v) => Math.min(10, r1((v * target) / peak)));
    const top = Math.max(...want);
    if (top !== target) want[want.indexOf(top)] = target;
    console.log(`${String(row.name).padEnd(28)} ${peak} -> ${target}   ${want.join(' ')}`);
    if (!apply) continue;
    const ov = { ...((row.scoreOverrides as any) ?? {}), [KEY]: Object.fromEntries(want.map((v, i) => [String(i), v])) };
    const res = await applyAdminEdits([{ entityType: 'destination', entityId: id, field: 'scoreOverrides', value: ov, loadedUpdatedAt: row.updatedAt.toISOString() }], CLAUDE_ACTOR);
    if (res.errors.length || res.conflicts.length) { console.log('PROBLEM', id, JSON.stringify(res.errors), JSON.stringify(res.conflicts)); bad++; continue; }
    const [after] = (await db.select().from(places).where(eq(places.id, id))) as any[];
    const shown: number[] = (scorePlace(after) as any).monthly[KEY].map(r1);
    if (shown.some((v, i) => Math.abs(v - want[i]) > 0.05)) { console.log('MISMATCH', id, shown.join(' ')); bad++; continue; }
    done++;
  }
  console.log(`${targets.size} places; ${apply ? `saved ${done}` : 'dry run'}; ${bad} problem(s)`);
  process.exit(0);
})();
