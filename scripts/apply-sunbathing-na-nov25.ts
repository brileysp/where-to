// 25 Nov 2026: marks the places the owner ruled N/A for Sunbathing (0.0 all year, standard on zero-all-year cells) in the live app, with the reason taken from the
// cell's naFrom blurb in scripts/data/finish/sunbathing/results.json. Only touches a place that is not already N/A for sunbathing. Dry run unless --apply.
// Usage: PLACE_ROWS_SNAPSHOT=1 npx tsx scripts/apply-sunbathing-na-nov25.ts [--apply]
import { readFileSync } from 'fs';
import { join } from 'path';
for (const line of readFileSync(join(__dirname, '..', '.env.local'), 'utf8').split('\n')) { const t = line.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i === -1) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
(async () => {
  const { installLabelFilter } = await import('../src/lib/places/console-labels'); await installLabelFilter(); // standard D03
  const apply = process.argv.includes('--apply'); const k = 'sunbathing';
  const results = (JSON.parse(readFileSync(join(__dirname, 'data', 'finish', 'sunbathing', 'results.json'), 'utf8')) as any[]).filter((x) => !x.gemini?.applicable);
  const { db } = await import('../src/lib/db/client'); const { places } = await import('../src/lib/db/schema');
  const { applyAdminEdits } = await import('../src/lib/admin/apply-edits'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth'); const { eq } = await import('drizzle-orm');
  const at = new Date().toISOString();
  for (const x of results) {
    const reason: string | undefined = x.naFrom?.blurbs?.[0]?.text; if (!reason) { console.log(`${x.name}: no reason text, skipped`); continue; }
    const [p] = await db.select().from(places).where(eq(places.id, x.id));
    if ((p.naSliders as string[]).includes(k)) { console.log(`${x.name}: already N/A, left alone`); continue; }
    console.log(`${x.name}: ${apply ? 'marking' : 'would mark'} N/A. Reason: ${reason}`);
    if (!apply) continue;
    const loaded = p.updatedAt.toISOString();
    const res = await applyAdminEdits([
      { entityType: 'destination', entityId: x.id, field: 'naSliders', value: [...(p.naSliders as string[]), k], loadedUpdatedAt: loaded },
      { entityType: 'destination', entityId: x.id, field: 'naReasons', value: { ...((p.naReasons ?? {}) as Record<string, unknown>), [k]: { reason, source: 'manual', by: 'Claude (owner-ruled 25 Nov 2026: 0.0 all year is N/A)', at } }, loadedUpdatedAt: loaded },
    ] as never, CLAUDE_ACTOR);
    if (res.errors.length || res.conflicts.length) console.log('PROBLEM', x.name, JSON.stringify(res.errors), JSON.stringify(res.conflicts));
  }
  process.exit(0);
})().catch((e) => { console.log('ERR', e.cause?.message ?? e.stack); process.exit(1); });
