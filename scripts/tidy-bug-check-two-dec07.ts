/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: npx tsx --env-file=.env.local scripts/tidy-bug-check-two-dec07.ts [--apply]
// Owner, 7 Dec 2026 (bug check two, item 7, approved): (1) Marrakech & Atlas kept its Surfing research values (point breaks 10, big waves 9)
// after Surfing went N/A there; the facts row is removed (kept in the audit row). (2) Two Mountain Biking column names that do not exist
// for Cycling (mtbSourceChecked, mtbDayLengths) were copied into saved Cycling facts by the 2 Dec merge; they are removed (known truth F02).
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts } from '../src/lib/db/schema';
import { PLACE } from '../src/lib/places/keys.generated';

const ACTOR = '00000000-0000-0000-0000-000000000000';
const STRAY = ['mtbSourceChecked', 'mtbDayLengths'];
const APPLY = process.argv.includes('--apply');

(async () => {
  const m = PLACE['marrakech-and-atlas'];
  const [surf]: any[] = await db.select().from(placeInterestFacts).where(and(eq(placeInterestFacts.placeId, m), eq(placeInterestFacts.interestKey, 'surfing')));
  const cyc: any[] = (await db.select().from(placeInterestFacts).where(eq(placeInterestFacts.interestKey, 'cyclingRoad'))).filter((r: any) => STRAY.some((k) => k in (r.facts ?? {})));
  console.log(`Marrakech surfing facts row: ${surf ? 'present' : 'none'}; Cycling rows with stray columns: ${cyc.length}`);
  if (!APPLY) { console.log('dry run; pass --apply'); process.exit(0); }
  await db.transaction(async (tx) => {
    if (surf) {
      await tx.delete(placeInterestFacts).where(and(eq(placeInterestFacts.placeId, m), eq(placeInterestFacts.interestKey, 'surfing')));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${m}:surfing`, action: 'delete', beforeValue: surf.facts, afterValue: null });
    }
    for (const r of cyc) {
      const before = Object.fromEntries(STRAY.filter((k) => k in r.facts).map((k) => [k, r.facts[k]]));
      const facts = Object.fromEntries(Object.entries(r.facts).filter(([k]) => !STRAY.includes(k)));
      await tx.update(placeInterestFacts).set({ facts: facts as never }).where(and(eq(placeInterestFacts.placeId, r.placeId), eq(placeInterestFacts.interestKey, 'cyclingRoad')));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${r.placeId}:cyclingRoad`, action: 'update', beforeValue: before, afterValue: {} });
    }
  });
  console.log('saved');
  process.exit(0);
})();
