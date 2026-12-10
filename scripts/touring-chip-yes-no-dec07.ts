// usage: npx tsx --env-file=.env.local scripts/touring-chip-yes-no-dec07.ts [--apply]
// Owner, 7 Dec 2026 (bug check two, item 1, option A): Cycling's Multi-day touring chip mixed a yes/no tick (supported tours run here) with
// the 0-10 bikepacking rating, so it was scored as a rated kind and a tick counted as 10: any ticked place jumped to a perfect Cycling score
// (Northern Tanzania, normal peak 4.0). It becomes a yes-or-no chip: yes = the tick, or a bikepacking rating of 4 or more (any mapped
// 150 km route rates 7+). A yes keeps the place's own Cycling level; a no brings it down to the yes-or-no miss level. Dry run unless --apply.
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, interestChips } from '../src/lib/db/schema';

const ACTOR = '00000000-0000-0000-0000-000000000000';
const AFTER = [{ column: 'multiDayTouring' }, { column: 'bikepackingRoutes', atLeast: 4 }];
const APPLY = process.argv.includes('--apply');

(async () => {
  const where = and(eq(interestChips.interestKey, 'cyclingRoad'), eq(interestChips.chipKey, 'multi-day-touring'));
  const [c] = await db.select().from(interestChips).where(where);
  console.log('before', JSON.stringify(c.drivers), '-> after', JSON.stringify(AFTER));
  if (JSON.stringify(c.drivers) === JSON.stringify(AFTER)) { console.log('already done'); process.exit(0); }
  if (!APPLY) { console.log('dry run; pass --apply'); process.exit(0); }
  await db.transaction(async (tx) => {
    await tx.update(interestChips).set({ drivers: AFTER as never, updatedBy: 'Claude (owner-approved, bug check two, 7 Dec 2026)', updatedAt: new Date() }).where(where);
    await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'interest_chip', entityId: 'cyclingRoad/multi-day-touring', action: 'update', beforeValue: { drivers: c.drivers }, afterValue: { drivers: AFTER } });
  });
  console.log('saved');
  process.exit(0);
})();
