// 16 Dec 2026: Skiing to-dos after filling the switched-on places' columns and the missing season months (pilot page answer ski-gaps).
import { and, eq } from 'drizzle-orm';
(async () => {
  const { db } = await import('../src/lib/db/client'); const { interestTodos } = await import('../src/lib/db/schema');
  const { withAdminAudit } = await import('../src/lib/admin/write'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const all = (await db.select().from(interestTodos).where(eq(interestTodos.interestKey, 'skiingSnowboarding'))) as any[];
  const upd = async (title: string, set: Record<string, unknown>) => { const row = all.find((x) => x.title === title); if (!row) { console.log('missing', title); return; }
    await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_todo', entityId: row.id, action: 'update', before: row, after: { ...row, ...set },
      write: (tx: any) => tx.update(interestTodos).set({ ...set, updatedAt: new Date() }).where(eq(interestTodos.id, row.id)).returning() }); console.log('updated', title); };
  const b = all.find((x) => x.title.startsWith('Build 3 switched-on'));
  if (b) await upd(b.title, { status: 'done', doneAt: new Date(), detail: b.detail + ' 16 Dec 2026: columns filled from resort and park pages (scripts/data/ski-columns-dec16.json).' });
  const t = all.find((x) => x.title.startsWith('Fill the Skiing columns for Taiwan'));
  if (t) await upd(t.title, { status: 'needs_you', detail: t.detail + ' 16 Dec 2026: no ski area operates in Taiwan (Hehuanshan\'s closed decades ago) and its months are 0 all year; W38 says that is N/A. Waiting on the owner (pilot page question ski-taiwan).' });
  process.exit(0);
})();
