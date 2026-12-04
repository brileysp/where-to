// usage: PLACE_ROWS_FRESH=1 npx tsx --env-file=.env.local scripts/apply-dolphins-score-4dec.ts [--apply]
// Owner, 4 Dec 2026 ("do the whale watching fix"): the Dolphins and porpoises chip read the chance-of-seeing text ("likely" counted as 8), so
// a place where dolphins are merely seen jumped to 8 when the chip was ticked (Cuba from Whale Watching 1, Seychelles from 2.7). Saves the
// hand-judged dolphinsScore from data/rescore-4dec/dolphins.tsv and points the chip at it. One audit row per place and for the chip.
import { readFileSync, writeFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, interestChips, placeInterestFacts } from '../src/lib/db/schema';

const APPLY = process.argv.includes('--apply');
const KEY = 'whaleWatching';
const CHIP = 'dolphins-and-porpoises';
const COL = 'dolphinsScore';
const ACTOR = '00000000-0000-0000-0000-000000000000';
const want = new Map(readFileSync('data/rescore-4dec/dolphins.tsv', 'utf8').trim().split('\n').map((l) => { const [k, v] = l.split('\t'); return [k, Number(v)] as const; }));

async function main() {
  const rows = await db.select().from(placeInterestFacts).where(eq(placeInterestFacts.interestKey, KEY));
  const missing = [...want.keys()].filter((k) => !rows.some((r) => r.placeId === k));
  if (missing.length) throw new Error(`no whale facts for ${missing.join(', ')}`);
  const changes = rows.filter((r) => want.has(r.placeId) && (r.facts as Record<string, unknown>)[COL] !== want.get(r.placeId));
  for (const v of want.values()) if (!Number.isInteger(v) || v < 0 || v > 10) throw new Error(`bad value ${v}`);
  const [chip] = await db.select().from(interestChips).where(and(eq(interestChips.interestKey, KEY), eq(interestChips.chipKey, CHIP)));
  const drivers = [{ column: COL }];
  const repoint = JSON.stringify(chip.drivers) !== JSON.stringify(drivers);
  console.log(`${want.size} places in the file, ${changes.length} to update; chip ${repoint ? 'to re-point' : 'already points at ' + COL}.`);
  if (!APPLY) { console.log('Dry run. Pass --apply to write.'); process.exit(0); }
  writeFileSync(`data/rescore-4dec/dolphins-chip-drivers-backup.json`, JSON.stringify({ chipKey: CHIP, drivers: chip.drivers }, null, 1));
  for (const r of changes) {
    const before = (r.facts as Record<string, unknown>)[COL] ?? null;
    const facts = { ...(r.facts as Record<string, unknown>), [COL]: want.get(r.placeId) };
    await db.transaction(async (tx) => {
      await tx.update(placeInterestFacts).set({ facts: facts as never, updatedAt: new Date() }).where(and(eq(placeInterestFacts.placeId, r.placeId), eq(placeInterestFacts.interestKey, KEY)));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${r.placeId}:${KEY}`, action: 'update', beforeValue: { [COL]: before }, afterValue: { [COL]: want.get(r.placeId) } });
    });
  }
  if (repoint) {
    await db.transaction(async (tx) => {
      await tx.update(interestChips).set({ drivers: drivers as never, updatedBy: 'script:apply-dolphins-score-4dec', updatedAt: new Date() }).where(and(eq(interestChips.interestKey, KEY), eq(interestChips.chipKey, CHIP)));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'interest_chip', entityId: `${KEY}:${CHIP}`, action: 'update', beforeValue: { drivers: chip.drivers }, afterValue: { drivers } });
    });
  }
  console.log(`Saved ${changes.length} places${repoint ? ' and re-pointed the chip' : ''}.`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
