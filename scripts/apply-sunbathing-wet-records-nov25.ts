// 25 Nov 2026: writes the owner-approved wet and dry month records for five Sunbathing places and the Cardiff afternoon highs for Wales
// (scripts/data/sunbathing-wet-records-nov25.json, sources and evidence inside). Only changes a record that is still what the review saw.
// Backs up the old values first. Usage: PLACE_ROWS_SNAPSHOT=1 npx tsx scripts/apply-sunbathing-wet-records-nov25.ts [--apply]
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
for (const line of readFileSync(join(__dirname, '..', '.env.local'), 'utf8').split('\n')) { const t = line.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i === -1) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
(async () => {
  const { installLabelFilter } = await import('../src/lib/places/console-labels'); await installLabelFilter(); // standard D03
  const apply = process.argv.includes('--apply');
  const data = JSON.parse(readFileSync(join(__dirname, 'data', 'sunbathing-wet-records-nov25.json'), 'utf8')) as Record<string, any>;
  const { db } = await import('../src/lib/db/client'); const { places, placeInterestFacts, placeIdentity } = await import('../src/lib/db/schema');
  const { applyAdminEdits } = await import('../src/lib/admin/apply-edits'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth'); const { and, eq } = await import('drizzle-orm');
  const same = (a: number[], b: number[]) => JSON.stringify([...a].sort((x, y) => x - y)) === JSON.stringify([...b].sort((x, y) => x - y));
  const backup: any[] = []; let done = 0;
  for (const [id, d] of Object.entries(data)) {
    if (id === '_wales') continue;
    const [p] = await db.select().from(places).where(eq(places.id, id));
    backup.push({ id, name: p.name, dryMonths: p.dryMonths, wetMonths: p.wetMonths });
    if (!same(p.wetMonths as number[], d.wet_from) || !same(p.dryMonths as number[], d.dry_from)) { console.log(`${d.name}: the record is not what the review saw (wet ${p.wetMonths}, dry ${p.dryMonths}); left alone`); continue; }
    console.log(`${d.name}: wet ${JSON.stringify(d.wet_from)} -> ${JSON.stringify(d.wet_to)}, dry ${JSON.stringify(d.dry_from)} -> ${JSON.stringify(d.dry_to)}`);
    if (!apply) continue;
    const loaded = p.updatedAt.toISOString();
    const res = await applyAdminEdits([
      { entityType: 'destination', entityId: id, field: 'wetMonths', value: d.wet_to, loadedUpdatedAt: loaded },
      { entityType: 'destination', entityId: id, field: 'dryMonths', value: d.dry_to, loadedUpdatedAt: loaded },
    ] as never, CLAUDE_ACTOR);
    if (res.errors.length || res.conflicts.length) console.log('PROBLEM', d.name, JSON.stringify(res.errors), JSON.stringify(res.conflicts)); else done++;
  }
  const w = data._wales; const [row] = await db.select().from(placeInterestFacts).where(and(eq(placeInterestFacts.placeId, w.id), eq(placeInterestFacts.interestKey, 'sunbathing')));
  const facts = { ...((row?.facts ?? {}) as Record<string, unknown>) }; backup.push({ id: w.id, name: 'Wales', afternoonHighsF: facts.afternoonHighsF });
  if (String(facts.afternoonHighsF) !== w.from_) console.log(`Wales: highs are ${String(facts.afternoonHighsF)}, not what the review saw; left alone`);
  else {
    console.log(`Wales: highs ${w.from_} -> ${w.to}`);
    if (apply) { const [ident] = await db.select().from(placeIdentity).where(eq(placeIdentity.placeId as never, w.id as never)); facts.afternoonHighsF = w.to; await db.update(placeInterestFacts).set({ facts: facts as never, scopeVersion: ident?.scopeVersion ?? 1, updatedAt: new Date() } as never).where(and(eq(placeInterestFacts.placeId, w.id), eq(placeInterestFacts.interestKey, 'sunbathing'))); done++; }
  }
  if (apply) writeFileSync(join(__dirname, 'data', 'backups', 'sunbathing-wet-records-before-nov25.json'), JSON.stringify(backup, null, 1));
  console.log(`${apply ? 'wrote' : 'would write'} ${apply ? done : 6} changes`);
  process.exit(0);
})().catch((e) => { console.log('ERR', e.cause?.message ?? e.stack); process.exit(1); });
