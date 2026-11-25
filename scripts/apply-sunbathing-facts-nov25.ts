// 25 Nov 2026: writes the owner-approved Sunbathing rating changes recorded as `columnChange` on the cells of the full batch
// (scripts/data/finish/sunbathing/results.json) into place_interest_facts. Only changes a value that is still what the review saw
// (or empty where the review saw "no draft facts"); anything else is listed and left alone. Backs up the old fact rows first.
// Usage: PLACE_ROWS_SNAPSHOT=1 npx tsx scripts/apply-sunbathing-facts-nov25.ts [--apply]
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
for (const line of readFileSync(join(__dirname, '..', '.env.local'), 'utf8').split('\n')) { const t = line.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i === -1) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
(async () => {
  const { installLabelFilter } = await import('../src/lib/places/console-labels'); await installLabelFilter(); // standard D03: a report never prints a place key
  const apply = process.argv.includes('--apply');
  const results = JSON.parse(readFileSync(join(__dirname, 'data', 'finish', 'sunbathing', 'results.json'), 'utf8')) as any[];
  const changes: Array<{ id: string; name: string; column: string; from: unknown; to: number }> = [];
  for (const r of results) { const cc = r.columnChange ? (Array.isArray(r.columnChange) ? r.columnChange : [r.columnChange]) : []; for (const c of cc) changes.push({ id: r.id, name: r.name, column: c.column, from: c.from, to: c.to }); }
  const { db } = await import('../src/lib/db/client');
  const { placeInterestFacts, placeIdentity } = await import('../src/lib/db/schema');
  const { and, eq, inArray } = await import('drizzle-orm');
  const { factDefsFor, parseFact } = await import('../src/lib/admin/interest-pages/config');
  const defs = factDefsFor('sunbathing');
  const ids = [...new Set(changes.map((c) => c.id))];
  const rows = await db.select().from(placeInterestFacts).where(and(eq(placeInterestFacts.interestKey, 'sunbathing'), inArray(placeInterestFacts.placeId, ids)));
  const idents = await db.select().from(placeIdentity).where(inArray(placeIdentity.placeId as never, ids as never));
  const ver = new Map(idents.map((x) => [x.placeId, x.scopeVersion]));
  const have = new Map(rows.map((r) => [r.placeId, r]));
  if (apply) writeFileSync(join(__dirname, 'data', 'backups', 'sunbathing-facts-before-nov25.json'), JSON.stringify(rows, null, 1));
  const next = new Map<string, Record<string, unknown>>(); let wrote = 0; const skipped: string[] = [];
  for (const c of changes) {
    const cur = { ...((have.get(c.id)?.facts ?? {}) as Record<string, unknown>) }; const target = next.get(c.id) ?? cur;
    const live = target[c.column]; const fromNum = typeof c.from === 'number' ? c.from : null;
    const ok = fromNum === null ? live === undefined || live === null : Number(live) === fromNum;
    if (!ok) { skipped.push(`${c.name} ${c.column}: the review saw ${String(c.from)}, the app has ${String(live)}; left alone`); continue; }
    const def = defs.find((d) => d.key === c.column); if (!def) { skipped.push(`${c.name}: no column ${c.column}`); continue; }
    const p = parseFact(def, c.to); if (!p.ok) { skipped.push(`${c.name} ${c.column}: ${p.message}`); continue; }
    target[c.column] = p.value; next.set(c.id, target); wrote++; console.log(`  ${c.name}: ${c.column} ${String(live)} -> ${String(p.value)}`);
  }
  if (apply) for (const [id, facts] of next) await db.insert(placeInterestFacts).values({ placeId: id, interestKey: 'sunbathing', facts: facts as never, scopeVersion: ver.get(id) ?? 1 } as never).onConflictDoUpdate({ target: [placeInterestFacts.placeId, placeInterestFacts.interestKey], set: { facts: facts as never, scopeVersion: ver.get(id) ?? 1, updatedAt: new Date() } as never });
  console.log(`${apply ? 'wrote' : 'would write'} ${wrote} of ${changes.length} rating changes on ${next.size} places`);
  if (skipped.length) console.log('LEFT ALONE:\n ' + skipped.join('\n '));
  process.exit(0);
})().catch((e) => { console.log('ERR', e.cause?.message ?? e.stack); process.exit(1); });
