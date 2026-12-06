/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/apply-booking-months-dec05.ts [--apply]
// Owner, 5 Dec 2026 ("do your rec"): "Needs booking ahead" counts only in a place's busy hiking months. Writes the hiking column bookingMonths
// (months whose Hiking score is at least 70% of the best month) for every place whose booking is 'weeks' or 'months', and saves the new
// hiking.q4 rule. One audit row per place. Dry run unless --apply.
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, interestQuestions, placeInterestFacts } from '../src/lib/db/schema';
import { getPrimaryPlaceRows } from '../src/lib/db/queries/primary-place-rows';
import { scorePlace } from '../src/lib/db/queries/places';
import { bookingMonths } from '../src/lib/onboarding/booking-months';
import { QUESTION_FIT_RULES } from '../src/lib/onboarding/question-fit-rules';
const APPLY = process.argv.includes('--apply');
const ACTOR = '00000000-0000-0000-0000-000000000000';
(async () => {
  const rows = await getPrimaryPlaceRows();
  const byId = new Map(rows.map((r: any) => [r.id, r]));
  const facts = await db.select().from(placeInterestFacts).where(eq(placeInterestFacts.interestKey, 'hiking'));
  let n = 0;
  for (const f of facts) {
    const cur = f.facts as Record<string, unknown>;
    if (cur.bookingAhead !== 'weeks' && cur.bookingAhead !== 'months') continue;
    const r: any = byId.get(f.placeId);
    const m = r ? scorePlace(r).monthly.hiking : undefined;
    if (!m) { console.log('no hiking curve', f.placeId); continue; }
    const months = bookingMonths(m);
    console.log(`${(r.name as string).padEnd(32)} ${String(cur.bookingAhead).padEnd(6)} ${months.join(' ')}`);
    if (JSON.stringify(cur.bookingMonths) === JSON.stringify(months)) continue;
    n++;
    if (!APPLY) continue;
    const next = { ...cur, bookingMonths: months };
    await db.transaction(async (tx) => {
      await tx.update(placeInterestFacts).set({ facts: next as any }).where(and(eq(placeInterestFacts.placeId, f.placeId), eq(placeInterestFacts.interestKey, 'hiking')));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${f.placeId}/hiking`, action: 'update', beforeValue: { bookingMonths: cur.bookingMonths ?? null }, afterValue: { bookingMonths: months } });
    });
  }
  const where = and(eq(interestQuestions.interestKey, 'hiking'), eq(interestQuestions.questionKey, 'q4'));
  const [q] = await db.select().from(interestQuestions).where(where);
  const rule = QUESTION_FIT_RULES['hiking.q4'];
  const ruleChanged = JSON.stringify(q?.fitRule) !== JSON.stringify(rule);
  if (APPLY && q && ruleChanged) {
    await db.update(interestQuestions).set({ fitRule: rule }).where(where);
    await db.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'interest_question', entityId: 'hiking/q4', action: 'update', beforeValue: { fitRule: q.fitRule }, afterValue: { fitRule: rule } });
  }
  console.log(`${n} places to change; rule ${ruleChanged ? 'to change' : 'already saved'}. ${APPLY ? 'Saved.' : 'Dry run.'}`);
  process.exit(0);
})();
