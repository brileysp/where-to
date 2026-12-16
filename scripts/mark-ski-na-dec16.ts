// 16 Dec 2026: marks Taiwan and the Atacama Desert N/A for Skiing (owner approved on the pilot rulesets page, answers ski-taiwan and ski-atacama).
// Usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/mark-ski-na-dec16.ts [--apply]
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client'); const { places } = await import('../src/lib/db/schema'); const { eq } = await import('drizzle-orm');
  const { applyAdminEdits } = await import('../src/lib/admin/apply-edits'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const { PLACE } = await import('../src/lib/places/keys.generated');
  const K = 'skiingSnowboarding';
  const todo: Array<[string, string, string]> = [
    [PLACE.taiwan, 'No ski area operates in Taiwan; the old lift on Hehuanshan closed decades ago, and its snow is for viewing, not skiing.', 'ski-taiwan'],
    [PLACE['atacama-desert'], 'No ski area or ski-touring season inside the place; the nearest resorts are near Santiago.', 'ski-atacama'],
  ];
  for (const [id, reason, answer] of todo) {
    const [p] = await db.select().from(places).where(eq(places.id, id));
    if (p.naSliders.includes(K)) { console.log('already N/A', p.name); continue; }
    const na = [...p.naSliders, K];
    const reasons = { ...((p.naReasons ?? {}) as Record<string, unknown>), [K]: { reason, source: 'manual', by: `Claude (owner approved, pilot page answer ${answer}, 16 Dec 2026)`, at: new Date().toISOString() } };
    console.log(`${apply ? 'marking' : 'would mark'} ${p.name} N/A for Skiing`); if (!apply) continue;
    const loaded = p.updatedAt.toISOString();
    const res = await applyAdminEdits([{ entityType: 'destination', entityId: p.id, field: 'naSliders', value: na, loadedUpdatedAt: loaded }, { entityType: 'destination', entityId: p.id, field: 'naReasons', value: reasons, loadedUpdatedAt: loaded }] as any, CLAUDE_ACTOR);
    console.log('  saved', res.saved.length, JSON.stringify(res.errors), JSON.stringify(res.conflicts));
  }
  process.exit(0);
})();
