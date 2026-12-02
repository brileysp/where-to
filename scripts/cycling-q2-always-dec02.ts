// 2 Dec 2026: after the cycling merge every Cycling question was opened by a chip, so a rider whose only top interest is Cycling got no live quiz
// (the old taste cards came back). The shared rental question (q2) loses its chip links so it is always asked. Dry run by default; --apply writes.
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, interestQuestionChips } from '../src/lib/db/schema';
(async () => {
  const where = and(eq(interestQuestionChips.interestKey, 'cyclingRoad'), eq(interestQuestionChips.questionKey, 'q2'));
  const rows = await db.select().from(interestQuestionChips).where(where);
  console.log(`cyclingRoad.q2 links: ${rows.map((r) => r.chipKey).join(', ') || 'none'}`);
  if (!process.argv.includes('--apply')) { console.log('dry run'); process.exit(0); }
  await db.delete(interestQuestionChips).where(where);
  await db.insert(adminAuditLog).values({ actorId: '00000000-0000-0000-0000-000000000000', entityType: 'interest_question', entityId: 'cyclingRoad:q2', action: 'update', beforeValue: { links: rows }, afterValue: { links: [] } });
  console.log('Removed: q2 is always asked now.');
  process.exit(0);
})();
