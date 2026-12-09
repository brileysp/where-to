/* eslint-disable @typescript-eslint/no-explicit-any */
// Owner, 9 Dec 2026, on the boundary audit page: "yes to all 3 of your recs" (answers aud-mont-surf and aud-cabos-barriles).
// Monterey & Big Sur no longer contains Santa Cruz (answer aud-mont), so its surf facts name the Monterey Peninsula and Carmel breaks and the
// ratings drop (beginner 7.5 -> 6, advanced 8.5 -> 6.5). Los Cabos now contains Los Barriles and Buena Vista on the East Cape, so its wind
// ratings describe Los Barriles instead of La Ventana (outside): kitesurfing 10 -> 9, windsurfing 5 -> 8, wing foiling 7 -> 8.
// Texts and Monterey month scores: scripts/data/text-fixes-dec09-audit.json and score-tweaks-dec09-monterey-surf.json (apply-text-fixes-oct31.ts).
// Usage: npx tsx --env-file=.env.local scripts/apply-audit-answers-dec09.ts [--apply]
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts } from '../src/lib/db/schema';
import { PLACE } from '../src/lib/places/keys.generated';

const ACTOR = '00000000-0000-0000-0000-000000000000';
const APPLY = process.argv.includes('--apply');
const SET: Array<{ pid: string; interest: string; set: Record<string, unknown>; was: Record<string, unknown> }> = [
  { pid: PLACE['monterey-and-big-sur'], interest: 'surfing', was: { beginnerRating: 7.5, advancedRating: 8.5, waveDirection: 'rights' }, set: {
    breaks: 'Del Monte Beach (beach, beginner, year-round); Asilomar State Beach (reef and beach, intermediate, Oct-Mar); Carmel Beach (beach, intermediate-advanced, Oct-Mar)',
    beginnerRating: 6, advancedRating: 6.5, waveType: ['beach', 'reef'], waveDirection: 'both' } },
  // Owner, 9 Dec 2026 ("Yes, clear them"): the crowd and localism notes described Santa Cruz (Steamer Lane), with no source for the Monterey
  // breaks, so they are cleared, and "crowded lineups" leaves the hazards.
  { pid: PLACE['monterey-and-big-sur'], interest: 'surfing', was: { crowds: 'crowded', localism: 'protective', hazards: 'Cold water, great white sharks, rips, and crowded lineups' }, set: {
    crowds: null, localism: null, hazards: 'Cold water, great white sharks and rips' } },
  { pid: PLACE['los-cabos'], interest: 'windSports', was: { kitesurfingRating: 10, windsurfingRating: 5, wingFoilingRating: 7 }, set: { kitesurfingRating: 9, windsurfingRating: 8, wingFoilingRating: 8 } },
];
(async () => {
  for (const s of SET) {
    const [row]: any[] = await db.select().from(placeInterestFacts).where(and(eq(placeInterestFacts.placeId, s.pid), eq(placeInterestFacts.interestKey, s.interest)));
    const stale = Object.entries(s.was).filter(([k, v]) => JSON.stringify(row.facts[k]) !== JSON.stringify(v));
    if (stale.length) { console.log('changed since the plan, skipped:', s.pid, s.interest, stale); continue; }
    const before = Object.fromEntries(Object.keys(s.set).map((k) => [k, row.facts[k] ?? null]));
    console.log(s.pid, s.interest, before, '->', s.set);
    if (!APPLY) continue;
    await db.transaction(async (tx) => {
      await tx.update(placeInterestFacts).set({ facts: Object.fromEntries(Object.entries({ ...row.facts, ...s.set }).filter(([, v]) => v !== null)) as never }).where(and(eq(placeInterestFacts.placeId, s.pid), eq(placeInterestFacts.interestKey, s.interest)));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${s.pid}:${s.interest}`, action: 'update', beforeValue: before, afterValue: s.set });
    });
  }
  console.log(APPLY ? 'saved' : 'dry run; pass --apply');
  process.exit(0);
})();
