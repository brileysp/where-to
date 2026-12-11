// 11 Dec 2026: the owner's approved changes from the to-do sort page (scripts/data/todo-sort-approved-dec11.json): Antarctic Peninsula Stargazing N/A,
// delete the 2seewhales.com and Sea Life Guide whale-watching sources (16 places), trim six birding overviews to the length limit. (Kerala's Stargazing
// move to 6.4 goes through apply-rank-moves-nov1.ts.) Dry run unless --apply.
import { readFileSync } from 'fs'; import { join } from 'path';
for (const line of readFileSync(join(__dirname, '..', '.env.local'), 'utf8').split('\n')) { const t = line.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i === -1) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
const apply = process.argv.includes('--apply');
const plan = JSON.parse(readFileSync(join(__dirname, 'data', 'todo-sort-approved-dec11.json'), 'utf8'));
(async () => {
  const { installLabelFilter } = await import('../src/lib/places/console-labels'); await installLabelFilter(); // standard D03
  const { db } = await import('../src/lib/db/client'); const { places } = await import('../src/lib/db/schema'); const { eq, inArray } = await import('drizzle-orm');
  const { applyAdminEdits } = await import('../src/lib/admin/apply-edits'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  // only the rows this script touches (a full read of places is not allowed: tests/scripts/no-full-table-reads.test.ts)
  const all = await db.select().from(places).where(inArray(places.name, [plan.antarctic.place, ...plan.birding.map((b: { place: string }) => b.place)]));
  const whaleRows = await db.select({ id: places.id, name: places.name, sliderSources: places.sliderSources, updatedAt: places.updatedAt }).from(places);
  const named = (n: string) => { const m = all.filter((p) => p.name === n); if (m.length !== 1) throw new Error(`${n}: ${m.length} matches`); return m[0]; };
  const at = new Date().toISOString(); const run = async (p: { id: string; name: string; updatedAt: Date }, edits: Array<{ field: string; value: unknown }>) => {
    if (!apply) return; const res = await applyAdminEdits(edits.map((e) => ({ entityType: 'destination', entityId: p.id, ...e, loadedUpdatedAt: p.updatedAt.toISOString() })) as never, CLAUDE_ACTOR);
    if (res.errors.length || res.conflicts.length) throw new Error(`${p.name}: ${JSON.stringify(res.errors)} ${JSON.stringify(res.conflicts)}`); };
  // 1. Antarctic Peninsula: Stargazing N/A
  { const p = named(plan.antarctic.place); const na = p.naSliders as string[];
    if (na.includes('stargazing')) console.log('Antarctic Peninsula: already N/A for stargazing');
    else { console.log(`Antarctic Peninsula: ${apply ? 'marking' : 'would mark'} Stargazing N/A. Reason: ${plan.antarctic.reason}`);
      await run(p, [{ field: 'naSliders', value: [...na, 'stargazing'] }, { field: 'naReasons', value: { ...((p.naReasons ?? {}) as object), stargazing: { reason: plan.antarctic.reason, source: 'manual', by: "Claude (owner's answer 'antarctic' on the to-do sort page, 11 Dec 2026: N/A)", at } } }]); } }
  // 2. whale-watching sources from the weak hosts
  const weak = (u: string) => plan.whaleWeakHosts.some((h: string) => u.includes(h)); let n = 0;
  for (const p of whaleRows) { const src = ((p.sliderSources ?? {}) as Record<string, Array<{ url: string; label: string }>>); const list = src.whaleWatching ?? []; const keep = list.filter((s) => !weak(s.url));
    if (keep.length === list.length) continue; n++;
    console.log(`${p.name}: ${apply ? 'removing' : 'would remove'} ${list.length - keep.length} whale sources, ${keep.length} left${keep.length ? '' : ' (NONE LEFT)'}`);
    await run(p, [{ field: 'sliderSources', value: { ...src, whaleWatching: keep } }]); }
  console.log(`whale sources: ${n} places`);
  // 3. birding overviews (and Chaltén's January blurb)
  const stamp = { origin: 'claude', lastEditedBy: 'claude', lastEditorName: 'claude-opus-5.5', lastEditedAt: at, lastChange: "Trimmed to the length limit (owner's answer 'birding-long', to-do sort page, 11 Dec 2026)" };
  for (const b of plan.birding) { const p = all.find((x) => x.name === b.place)!; const fresh = (await db.select().from(places).where(eq(places.id, p.id)))[0];
    const ov = fresh.sliderOverview as Record<string, string>; console.log(`${b.place}: overview ${ov.birding.length} -> ${b.overview.length}${b.months ? `, months ${Object.keys(b.months).join(',')}` : ''}`);
    const edits: Array<{ field: string; value: unknown }> = [{ field: 'sliderOverview', value: { ...ov, birding: b.overview } }, { field: 'sliderOverviewMeta', value: { ...(fresh.sliderOverviewMeta as object), birding: stamp } }];
    if (b.months) { const mw = { ...(fresh.sliderMonthlyWeather as Record<string, string[]>) }; const mm = { ...(fresh.sliderMonthlyWeatherMeta as Record<string, unknown[]>) };
      const texts = [...mw.birding]; const metas = [...(mm.birding ?? new Array(12).fill(null))]; for (const [k, v] of Object.entries(b.months)) { texts[+k - 1] = v as string; metas[+k - 1] = stamp; }
      edits.push({ field: 'sliderMonthlyWeather', value: { ...mw, birding: texts } }, { field: 'sliderMonthlyWeatherMeta', value: { ...mm, birding: metas } }); }
    await run(fresh, edits); }
  console.log(apply ? 'saved' : 'dry run: nothing written'); process.exit(0);
})().catch((e) => { console.log('ERR', e.cause?.message ?? e.message); process.exit(1); });
