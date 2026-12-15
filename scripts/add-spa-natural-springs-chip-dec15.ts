// 15 Dec 2026: adds the Natural hot springs chip to Spa & Wellness, read from the new naturalSprings rating. The owner approved it in chat:
// "yes, build it and narrow thermal baths" (after "natural hot springs as a chip under spa & wellness?"). Role 'defines', like the other three Spa chips.
// Usage: npx tsx --env-file=.env.local scripts/add-spa-natural-springs-chip-dec15.ts [--apply]
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client'); const { interestChips } = await import('../src/lib/db/schema'); const { and, eq } = await import('drizzle-orm');
  const { withAdminAudit } = await import('../src/lib/admin/write'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const [have] = await db.select().from(interestChips).where(and(eq(interestChips.interestKey, 'spaWellness'), eq(interestChips.chipKey, 'natural-hot-springs')));
  if (have) { console.log('already there'); process.exit(0); }
  const now = new Date();
  const values = { interestKey: 'spaWellness', chipKey: 'natural-hot-springs', label: 'Natural hot springs', sortOrder: 4, status: 'live' as const, role: 'defines' as const,
    drivers: [{ column: 'naturalSprings' }] as never, needsColumn: '', approvedBy: 'brileysp@gmail.com (in chat, 15 Dec 2026: "yes, build it and narrow thermal baths"; recorded by Claude)', approvedAt: now, updatedBy: CLAUDE_ACTOR.email, updatedAt: now };
  console.log(`${apply ? 'adding' : 'would add'} Natural hot springs`);
  if (apply) await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_chip', entityId: 'spaWellness:natural-hot-springs', action: 'create', before: null, after: values, write: (tx: any) => tx.insert(interestChips).values(values).returning() });
  process.exit(0);
})();
