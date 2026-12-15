// 15 Dec 2026 (standard P08): bring the Spa & Wellness to-do list up to date after the save. The owner asked for this ("do 4 and 6").
// Usage: npx tsx --env-file=.env.local scripts/update-spa-todos-dec15.ts [--apply]
import { eq } from 'drizzle-orm';
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client'); const { interestTodos } = await import('../src/lib/db/schema');
  const { withAdminAudit } = await import('../src/lib/admin/write'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const all = (await db.select().from(interestTodos).where(eq(interestTodos.interestKey, 'spaWellness'))) as any[];
  const byTitle = (t: string) => all.find((x) => x.title === t);
  const upd = async (row: any, set: Record<string, unknown>, what: string) => {
    if (!row) { console.log('missing:', what); return; } console.log(`${apply ? '' : 'would '}${what}`); if (!apply) return;
    await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_todo', entityId: row.id, action: 'update', before: row, after: { ...row, ...set },
      write: (tx: any) => tx.update(interestTodos).set({ ...set, updatedAt: new Date() }).where(eq(interestTodos.id, row.id)).returning() });
  };
  const add = async (values: Record<string, unknown>) => {
    if (all.some((x) => x.title === values.title)) { console.log('already there:', values.title); return; } console.log(`${apply ? '' : 'would '}add: ${values.title}`); if (!apply) return;
    const v = { interestKey: 'spaWellness', source: 'Spa save, 15 Dec 2026', ...values };
    await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_todo', entityId: 'spaWellness:new', action: 'create', before: null, after: v, write: (tx: any) => tx.insert(interestTodos).values(v).returning() });
  };
  const old = byTitle('Check the drafted Spa & Wellness columns'); const cols = byTitle('Spa & Wellness: source-check the data columns');
  await upd(cols, { detail: cols?.detail + ' Also check Thermal baths against Hot Springs so nothing is counted twice, and the Bathing customs list (which places have nude or mixed baths). (Merged from the 24 Oct 2026 to-do.)' }, 'fold the 24 Oct column check into the new column to-do');
  await upd(old, { status: 'done', doneAt: new Date(), detail: old?.detail + ' 15 Dec 2026: merged into "Spa & Wellness: source-check the data columns".' }, 'close the 24 Oct column to-do as merged');
  const q = byTitle('Quarterly review: Spas opening and closing');
  await upd(q, { status: 'idea', source: 'Review cadence', detail: q?.detail + ' 15 Dec 2026: the interest is written and saved, so this review is running again.' }, 'reopen the quarterly review (the interest is now written)');
  const fp = byTitle('Spa & Wellness: places still to add');
  await upd(fp, { detail: fp?.detail + ' The seven entries are drafts from general knowledge until source-checked (P08).' }, 'mark the future places as drafts');
  await add({ title: 'Spa & Wellness: replace "offer" in saved texts', status: 'ready_for_claude', priority: 2, detail: '81 saved Spa texts use "offer" or "offering", which the status check counts as brochure wording (W49). Replace only that word (H11), check each sentence still reads well, and save again.' });
  await add({ title: 'Spa & Wellness: fill in the rules page', status: 'ready_for_claude', priority: 2, detail: 'The interest page has only the lessons section. Add scope (spas and massage, bathing culture, healers and holistic scenes; yoga and meditation are the Yoga interest), writing rules (W60-W64, W11 exceptions) and scoring (S18, indoor interests barely swing).' });
  process.exit(0);
})();
