/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: npx tsx --env-file=.env.local scripts/fill-mtb-blanks-dec07.ts [--apply]
// Owner, 7 Dec 2026 (bug check two, item 5): after Mountain Biking was merged into Cycling (2 Dec), its 0-10 columns were blank for the 19
// places that had Mountain Biking marked N/A, and a blank counts as a pass, so Antarctica or Churchill passed "lift-served bike parks". Those
// places were recorded as having no mountain biking, so 0 is a known fact there. Blanks in places that do have riding stay blank (not
// researched yet). Audit rows kept. Dry run unless --apply.
import { readFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts } from '../src/lib/db/schema';
import { factDefsFor } from '../src/lib/admin/interest-pages/config';

const ACTOR = '00000000-0000-0000-0000-000000000000';
const COLS = ['easyFlowTrails', 'liftServedParks', 'bikepackingRoutes', 'mtbBikeRental', 'mtbEBikeRental'];
const APPLY = process.argv.includes('--apply');

(async () => {
  const defs = factDefsFor('cyclingRoad');
  const cols = COLS.filter((c) => defs.find((d) => d.key === c)?.type === 'rating');
  const b = JSON.parse(readFileSync('docs/backups/cycling-merge-before-2026-12-02.json', 'utf8'));
  const naMtb = new Set<string>(b.places.filter((p: any) => (p.naSliders ?? []).includes('mountainBiking')).map((p: any) => p.id));
  const rows: any[] = (await db.select().from(placeInterestFacts).where(eq(placeInterestFacts.interestKey, 'cyclingRoad'))).filter((r: any) => naMtb.has(r.placeId));
  const todo = rows.map((r) => ({ r, add: Object.fromEntries(cols.filter((c) => r.facts[c] === undefined || r.facts[c] === null || r.facts[c] === '').map((c) => [c, 0])) })).filter((x) => Object.keys(x.add).length);
  console.log(`rating columns: ${cols.join(', ')}; ${todo.length} of ${naMtb.size} places get zeros (${todo.reduce((n, x) => n + Object.keys(x.add).length, 0)} cells)`);
  if (!APPLY) { console.log('dry run; pass --apply'); process.exit(0); }
  await db.transaction(async (tx) => {
    for (const { r, add } of todo) {
      await tx.update(placeInterestFacts).set({ facts: { ...r.facts, ...add } as never }).where(and(eq(placeInterestFacts.placeId, r.placeId), eq(placeInterestFacts.interestKey, 'cyclingRoad')));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${r.placeId}:cyclingRoad`, action: 'update', beforeValue: Object.fromEntries(Object.keys(add).map((k) => [k, null])), afterValue: add });
    }
  });
  console.log('saved');
  process.exit(0);
})();
