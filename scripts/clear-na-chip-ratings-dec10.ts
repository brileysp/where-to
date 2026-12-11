/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: npx tsx --env-file=.env.local scripts/clear-na-chip-ratings-dec10.ts [--apply]
// Owner yes, 10 Dec 2026 (Bug Check Three, decision bug8-clear-na-chips): interests marked N/A for a place still held 0-10 chip ratings (South
// Luangwa nightlife, Maasai Mara & Amboseli fine dining, a template-looking food 2 / music 2 / sports 1 for Festivals in a dozen wild places).
// Nothing showed or scored, because N/A wins, but the values would come back if an N/A were ever lifted. This removes the 0-10 rating columns
// from those rows (the same treatment as the Marrakech surf values on 7 Dec). Bhutan and Ladakh Festivals are left alone while their N/A is
// being researched (decision bug8-festivals-na). Backup and audit rows kept. Dry run unless --apply.
import { writeFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts } from '../src/lib/db/schema';
import { factDefsFor } from '../src/lib/admin/interest-pages/config';
import { getListScoredPlaces } from '../src/lib/db/queries/places';
import { PLACE } from '../src/lib/places/keys.generated';

const ACTOR = '00000000-0000-0000-0000-000000000000';
const APPLY = process.argv.includes('--apply');
const ALL = process.argv.includes('--all');
const SKIP = new Set([`${PLACE.bhutan}:festivals`, `${PLACE.ladakh}:festivals`]);

(async () => {
  const places: any[] = await getListScoredPlaces();
  const name = new Map(places.map((p) => [p.id, p.name]));
  const na = new Set(places.flatMap((p) => (p.naSliders ?? []).map((k: string) => `${p.id}:${k}`)));
  const rows: any[] = (await db.select().from(placeInterestFacts)).filter((r: any) => na.has(`${r.placeId}:${r.interestKey}`) && !SKIP.has(`${r.placeId}:${r.interestKey}`));
  const todo = rows.map((r) => {
    const ratingCols = new Set(factDefsFor(r.interestKey).filter((d) => d.type === 'rating').map((d) => d.key));
    const drop = Object.keys(r.facts ?? {}).filter((c) => ratingCols.has(c) && typeof r.facts[c] === 'number' && r.facts[c] > 0);
    // The approved set is the 24 rows listed on the Bug Check Three page: rows with more than 3 positive numbers (bookkeeping columns not
    // counted). A full scan found 148 rows; the other 124 wait for a separate answer (--all clears them too).
    const positives = Object.entries(r.facts ?? {}).filter(([c, v]) => typeof v === 'number' && v > 0 && !/Checked|Count/i.test(c)).length;
    return { r, drop, listed: positives > 3 };
  }).filter((x) => x.drop.length && (ALL || x.listed));
  for (const { r, drop } of todo) console.log(`${name.get(r.placeId)}: ${r.interestKey} ${drop.map((c) => `${c}=${r.facts[c]}`).join(', ')}`);
  console.log(`${todo.length} N/A rows hold ratings above 0 (${todo.reduce((n, x) => n + x.drop.length, 0)} cells)`);
  if (!APPLY) { console.log('dry run; pass --apply'); process.exit(0); }
  writeFileSync('docs/backups/na-chip-ratings-before-2026-12-10.json', JSON.stringify(todo.map(({ r, drop }) => ({ placeId: r.placeId, interestKey: r.interestKey, before: Object.fromEntries(drop.map((c) => [c, r.facts[c]])) })), null, 1));
  await db.transaction(async (tx) => {
    for (const { r, drop } of todo) {
      const next = Object.fromEntries(Object.entries(r.facts).filter(([c]) => !drop.includes(c)));
      await tx.update(placeInterestFacts).set({ facts: next as never }).where(and(eq(placeInterestFacts.placeId, r.placeId), eq(placeInterestFacts.interestKey, r.interestKey)));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${r.placeId}:${r.interestKey}`, action: 'update', beforeValue: Object.fromEntries(drop.map((c) => [c, r.facts[c]])), afterValue: Object.fromEntries(drop.map((c) => [c, null])) });
    }
  });
  console.log('saved');
  process.exit(0);
})();
