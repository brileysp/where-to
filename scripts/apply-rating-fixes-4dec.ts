import { readFileSync, writeFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts } from '../src/lib/db/schema';
import { PLACE } from '../src/lib/places/keys.generated';

/**
 * Three ratings the owner asked to fix (4 Dec 2026, after the flow check on review page UHDabuU9hGHX1uASKVyw2F):
 * - Mexico City castles and palaces 3 -> 7: "the City of Palaces", with Chapultepec Castle (a royal residence), the National Palace,
 *   the Palace of Fine Arts, the Palacio de Iturbide and the Palacio Postal.
 * - Dubai thermal baths and hammams 3 -> 6: no natural springs, but many full hammams in the big hotel spas (Talise Ottoman Spa,
 *   One&Only Royal Mirage's Oriental Hammam), level with Andalucía's hammams (6).
 * - Bali wave type gains "point": Medewi is a classic long left point break, and Uluwatu is a reef point.
 * Updates the database (with one audit row each) and the two draft files the columns were filled from. Dry run unless --apply.
 */
const APPLY = process.argv.includes('--apply');
const ACTOR = '00000000-0000-0000-0000-000000000000';
const FIXES: Array<{ place: string; interest: string; col: string; value: unknown; draft?: string }> = [
  { place: PLACE['mexico-city'], interest: 'architecture', col: 'castlesPalaces', value: 7, draft: 'scripts/data/architecture-facts-draft.json' },
  { place: PLACE.dubai, interest: 'spaWellness', col: 'thermalBaths', value: 6, draft: 'scripts/data/spa-facts-draft.json' },
  { place: PLACE.bali, interest: 'surfing', col: 'waveType', value: ['beach', 'point', 'reef'] },
];

async function main() {
  for (const f of FIXES) {
    const [row] = await db.select().from(placeInterestFacts).where(and(eq(placeInterestFacts.placeId, f.place), eq(placeInterestFacts.interestKey, f.interest)));
    if (!row) throw new Error(`no ${f.interest} facts for ${f.place}`);
    const facts = row.facts as Record<string, unknown>;
    console.log(`${f.place} ${f.interest}.${f.col}: ${JSON.stringify(facts[f.col])} -> ${JSON.stringify(f.value)}`);
    if (!APPLY || JSON.stringify(facts[f.col]) === JSON.stringify(f.value)) continue;
    await db.transaction(async (tx) => {
      await tx.update(placeInterestFacts).set({ facts: { ...facts, [f.col]: f.value } as never, updatedAt: new Date() }).where(and(eq(placeInterestFacts.placeId, f.place), eq(placeInterestFacts.interestKey, f.interest)));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${f.place}:${f.interest}`, action: 'update', beforeValue: { [f.col]: facts[f.col] ?? null }, afterValue: { [f.col]: f.value } });
    });
    if (f.draft) {
      const d = JSON.parse(readFileSync(f.draft, 'utf8'));
      if (d[f.place]) { d[f.place][f.col] = f.value; writeFileSync(f.draft, JSON.stringify(d, null, 1)); }
    }
  }
  console.log(APPLY ? 'Saved.' : 'Dry run. Pass --apply to write.');
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
