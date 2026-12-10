// 25 Nov 2026: applies the owner-approved Stargazing changes to the recorded sky ratings: 7 dark-sky ticks removed, 5 added, 4 Bortle classes changed
// (review page "Stargazing Before Gemini"; owner said "yes to all" in chat). Only changes a value that is still what the review saw. Backs up the old fact rows.
// Usage: PLACE_ROWS_SNAPSHOT=1 npx tsx scripts/apply-stargazing-ticks-bortle-nov25.ts [--apply]
import { readFileSync, writeFileSync } from 'fs'; import { join } from 'path';
for (const line of readFileSync(join(__dirname, '..', '.env.local'), 'utf8').split('\n')) { const t = line.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i === -1) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
const TICK_OFF = ['Banff & Jasper National Parks', 'Nova Scotia', 'Berlin', 'Budapest', 'Edinburgh', 'London', 'Provence'];
const TICK_ON = ['Scottish Highlands & Isle of Skye', 'Dalmatian Coast', 'Queenstown', 'Milford Sound & Fiordland', 'Marlborough & Abel Tasman'];
const BORTLE: Record<string, [number, number]> = { Queenstown: [3, 2], 'Texas Hill Country': [3, 2], 'Northern Ireland': [3, 2], Okinawa: [2, 3] };
(async () => {
  const { installLabelFilter } = await import('../src/lib/places/console-labels'); await installLabelFilter();
  const apply = process.argv.includes('--apply'); const k = 'stargazing';
  const { db } = await import('../src/lib/db/client'); const { placeInterestFacts, placeIdentity } = await import('../src/lib/db/schema'); const { and, eq } = await import('drizzle-orm');
  const idents = await db.select().from(placeIdentity); const byLabel = new Map(idents.map((i) => [i.label, i]));
  const rows = await db.select().from(placeInterestFacts).where(eq(placeInterestFacts.interestKey, k)); const by = new Map(rows.map((r) => [r.placeId, r]));
  if (apply) writeFileSync(join(__dirname, 'data', 'backups', 'stargazing-facts-before-ticks-bortle-nov25.json'), JSON.stringify(rows, null, 1));
  const next = new Map<string, Record<string, unknown>>(); let n = 0; const left: string[] = [];
  const edit = (label: string, f: (facts: Record<string, any>) => string | null) => { const id = byLabel.get(label); if (!id) { left.push(`${label}: no such place`); return; } const row = by.get(id.placeId); const facts = { ...((next.get(id.placeId) ?? row?.facts ?? {}) as Record<string, any>) }; const msg = f(facts); if (msg === null) { left.push(`${label}: not what the review saw; left alone`); return; } next.set(id.placeId, facts); n++; console.log(`  ${label}: ${msg}`); };
  for (const l of TICK_OFF) edit(l, (f) => { if (f.darkSkyCertified !== true) return null; f.darkSkyCertified = false; return 'tick removed'; });
  for (const l of TICK_ON) edit(l, (f) => { if (f.darkSkyCertified === true) return null; f.darkSkyCertified = true; return 'tick added'; });
  for (const [l, [from, to]] of Object.entries(BORTLE)) edit(l, (f) => { if (f.bortle !== from) return null; f.bortle = to; return `Bortle ${from} -> ${to}`; });
  if (apply) for (const [pid, facts] of next) { const ident = idents.find((i) => i.placeId === pid); await db.update(placeInterestFacts).set({ facts: facts as never, scopeVersion: ident?.scopeVersion ?? 1, updatedAt: new Date() } as never).where(and(eq(placeInterestFacts.placeId, pid), eq(placeInterestFacts.interestKey, k))); }
  console.log(`${apply ? 'wrote' : 'would write'} ${n} of 16 changes`); if (left.length) console.log('LEFT ALONE:\n ' + left.join('\n '));
  process.exit(0);
})().catch((e) => { console.log('ERR', e.cause?.message ?? e.stack); process.exit(1); });
