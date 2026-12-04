import { readFileSync, writeFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, interestChips, placeInterestFacts } from '../src/lib/db/schema';

/**
 * Saves the five hand-judged Wildlife animal scores (owner, 4 Dec 2026: "sure, save them"; review page XkFsZjXwmzhVahcB4jMv5k) into the
 * rating columns primatesScore, herpsScore, marineScore, predatorsScore and birdsScore, then points each animal chip at its score column instead
 * of the old "chance of seeing it" text column. Only the score is saved; the reasons stay on the review page. Writes a backup of the old chip
 * drivers and one audit row per place and per chip. Dry run unless --apply.
 */
const APPLY = process.argv.includes('--apply');
const KEY = 'wildlifeViewing';
const COLS = ['primatesScore', 'herpsScore', 'marineScore', 'predatorsScore', 'birdsScore'] as const;
const CHIP_TO_COL: Record<string, string> = { primates: 'primatesScore', 'reptiles-and-amphibians': 'herpsScore', 'marine-life': 'marineScore', predators: 'predatorsScore', birds: 'birdsScore' };
const ACTOR = '00000000-0000-0000-0000-000000000000';
const want: Record<string, Record<string, number | string>> = JSON.parse(readFileSync('data/wildlife-scores/wildlife-scores-4dec2026.json', 'utf8'));

async function main() {
  const existing = await db.select().from(placeInterestFacts).where(eq(placeInterestFacts.interestKey, KEY));
  const byPlace = new Map(existing.map((r) => [r.placeId, (r.facts ?? {}) as Record<string, unknown>]));
  const changes: Array<{ placeId: string; before: Record<string, unknown>; after: Record<string, number> }> = [];
  for (const [placeId, row] of Object.entries(want)) {
    const facts = byPlace.get(placeId) ?? {};
    const after: Record<string, number> = {};
    const before: Record<string, unknown> = {};
    for (const c of COLS) {
      const v = row[c];
      if (typeof v !== 'number' || v < 0 || v > 10) throw new Error(`${placeId} ${c}: bad value ${v}`);
      if (facts[c] !== v) { after[c] = v; before[c] = facts[c] ?? null; }
    }
    if (Object.keys(after).length) changes.push({ placeId, before, after });
  }
  const chips = (await db.select().from(interestChips).where(eq(interestChips.interestKey, KEY))).filter((c) => CHIP_TO_COL[c.chipKey]);
  const chipChanges = chips.filter((c) => JSON.stringify(c.drivers) !== JSON.stringify([{ column: CHIP_TO_COL[c.chipKey] }]));
  console.log(`${Object.keys(want).length} places in the file, ${changes.length} to update; ${chips.length} animal chips, ${chipChanges.length} to re-point.`);
  if (!APPLY) { console.log('Dry run. Pass --apply to write.'); process.exit(0); }
  writeFileSync(`data/wildlife-scores/chip-drivers-backup-${Date.now()}.json`, JSON.stringify(chips.map((c) => ({ chipKey: c.chipKey, drivers: c.drivers })), null, 1));
  for (const ch of changes) {
    await db.transaction(async (tx) => {
      const facts = { ...(byPlace.get(ch.placeId) ?? {}), ...ch.after };
      await tx.insert(placeInterestFacts).values({ placeId: ch.placeId, interestKey: KEY, facts: facts as never }).onConflictDoUpdate({ target: [placeInterestFacts.placeId, placeInterestFacts.interestKey], set: { facts: facts as never, updatedAt: new Date() } });
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${ch.placeId}:${KEY}`, action: 'update', beforeValue: ch.before, afterValue: ch.after });
    });
  }
  for (const c of chipChanges) {
    const drivers = [{ column: CHIP_TO_COL[c.chipKey] }];
    await db.transaction(async (tx) => {
      await tx.update(interestChips).set({ drivers: drivers as never, updatedBy: 'script:apply-wildlife-scores', updatedAt: new Date() }).where(and(eq(interestChips.interestKey, KEY), eq(interestChips.chipKey, c.chipKey)));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'interest_chip', entityId: `${KEY}:${c.chipKey}`, action: 'update', beforeValue: { drivers: c.drivers }, afterValue: { drivers } });
    });
  }
  console.log(`Saved scores for ${changes.length} places and re-pointed ${chipChanges.length} chips.`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
