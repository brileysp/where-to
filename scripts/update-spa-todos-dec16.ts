// 16 Dec 2026 (standard P08): Spa to-dos after the Natural hot springs column and chip (owner, 15 Dec: "yes, build it and narrow thermal baths") and the
// Chilean Lake District raise (owner, 16 Dec: "raise it to 6.8"). Usage: npx tsx --env-file=.env.local scripts/update-spa-todos-dec16.ts [--apply]
import { eq } from 'drizzle-orm';
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client'); const { interestTodos } = await import('../src/lib/db/schema');
  const { withAdminAudit } = await import('../src/lib/admin/write'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const all = (await db.select().from(interestTodos).where(eq(interestTodos.interestKey, 'spaWellness'))) as any[];
  const cols = all.find((x) => x.title === 'Spa & Wellness: source-check the data columns');
  if (!cols) { console.log('missing columns to-do'); process.exit(1); }
  const set = { detail: cols.detail + ' 16 Dec 2026: add the new Natural hot springs column (72 places above 0, started from the Hot Springs natural-pool ratings; four lowered to 5 by the chip check) and the nine Thermal baths values moved back to built bathing. Chilean Lake District: chip 10, Spa score raised to 6.8 by the owner; the chip check still counts a gap of 3.2.' };
  console.log(`${apply ? '' : 'would '}update the columns to-do`);
  if (apply) await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_todo', entityId: cols.id, action: 'update', before: cols, after: { ...cols, ...set },
    write: (tx: any) => tx.update(interestTodos).set({ ...set, updatedAt: new Date() }).where(eq(interestTodos.id, cols.id)).returning() });
  process.exit(0);
})();
