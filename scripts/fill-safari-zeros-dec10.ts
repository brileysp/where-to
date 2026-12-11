/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: npx tsx --env-file=.env.local scripts/fill-safari-zeros-dec10.ts [--apply]
// Owner yes, 10 Dec 2026 (Bug Check Three, decision bug8-safari-zero): after Safari folded into Wildlife Viewing (2 Dec), the animal columns
// that the Safari question "Which animal would make the trip for you?" reads were filled only for the 17 Safari places, and a blank counts as
// a pass, so Bavaria passed "must see leopards". The other 183 places have Safari marked N/A and a Safari rating of 0 already, so "Not present"
// (the likelihood scale's 0) for each animal is what the data already says. Crowding and Access (vehicles at a sighting, how you reach camp) have no honest value where there is
// no safari, so they stay blank. Only blank cells change. Backup and audit rows kept. Dry run unless --apply.
import { writeFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts } from '../src/lib/db/schema';
import { factDefsFor } from '../src/lib/admin/interest-pages/config';
import { getListScoredPlaces } from '../src/lib/db/queries/places';

const ACTOR = '00000000-0000-0000-0000-000000000000';
export const SAFARI_ANIMALS = ['leopard', 'lion', 'cheetah', 'elephant', 'rhino', 'wildDog', 'tiger'];
const APPLY = process.argv.includes('--apply');
const blank = (v: unknown) => v === undefined || v === null || v === '';

(async () => {
  const defs = factDefsFor('wildlifeViewing');
  const cols = SAFARI_ANIMALS.filter((c) => defs.find((d) => d.key === c)?.type === 'likelihood');
  if (cols.length !== SAFARI_ANIMALS.length) throw new Error(`not all animal columns are likelihoods: ${cols.join(',')}`);
  const places: any[] = await getListScoredPlaces();
  const naSafari = new Set(places.filter((p) => (p.naSliders ?? []).includes('safari')).map((p) => p.id));
  const rows: any[] = (await db.select().from(placeInterestFacts).where(eq(placeInterestFacts.interestKey, 'wildlifeViewing'))).filter((r: any) => naSafari.has(r.placeId));
  const bad = rows.filter((r) => typeof r.facts.safariScore === 'number' && r.facts.safariScore > 0);
  if (bad.length) throw new Error(`Safari N/A places with a Safari rating above 0: ${bad.map((r) => r.placeId).join(', ')}`);
  const todo = rows.map((r) => ({ r, add: Object.fromEntries(cols.filter((c) => blank(r.facts[c])).map((c) => [c, 'notPresent'])) })).filter((x) => Object.keys(x.add).length);
  console.log(`${naSafari.size} Safari N/A places; ${todo.length} rows get "Not present" (${todo.reduce((n, x) => n + Object.keys(x.add).length, 0)} cells)`);
  if (!APPLY) { console.log('dry run; pass --apply'); process.exit(0); }
  writeFileSync('docs/backups/safari-zeros-before-2026-12-10.json', JSON.stringify(todo.map(({ r, add }) => ({ placeId: r.placeId, before: Object.fromEntries(Object.keys(add).map((k) => [k, r.facts[k] ?? null])) })), null, 1));
  await db.transaction(async (tx) => {
    for (const { r, add } of todo) {
      await tx.update(placeInterestFacts).set({ facts: { ...r.facts, ...add } as never }).where(and(eq(placeInterestFacts.placeId, r.placeId), eq(placeInterestFacts.interestKey, 'wildlifeViewing')));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${r.placeId}:wildlifeViewing`, action: 'update', beforeValue: Object.fromEntries(Object.keys(add).map((k) => [k, null])), afterValue: add });
    }
  });
  console.log('saved');
  process.exit(0);
})();
