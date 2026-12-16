// 16 Dec 2026: writes the Skiing columns for Nice & the French Riviera, Provence and the Great Smoky Mountains (scripts/data/ski-columns-dec16.json).
// Owner approved filling them (pilot rulesets page, answer ski-gaps). Usage: npx tsx --env-file=.env.local scripts/seed-ski-columns-dec16.ts [--apply]
import { readFileSync } from 'fs';
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client'); const { places, placeInterestFacts } = await import('../src/lib/db/schema'); const { and, eq } = await import('drizzle-orm');
  const { withAdminAudit } = await import('../src/lib/admin/write'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const data = JSON.parse(readFileSync('scripts/data/ski-columns-dec16.json', 'utf8')); delete data._note;
  for (const [name, cols] of Object.entries<Record<string, unknown>>(data)) {
    const [p] = await db.select({ id: places.id }).from(places).where(eq(places.name, name)); if (!p) { console.log('no place', name); continue; }
    const [row] = await db.select().from(placeInterestFacts).where(and(eq(placeInterestFacts.placeId, p.id), eq(placeInterestFacts.interestKey, 'skiingSnowboarding')));
    const before = (row?.facts ?? null) as Record<string, unknown> | null; const facts = { ...(before ?? {}), ...cols };
    console.log(`${apply ? '' : 'would '}${row ? 'update' : 'add'} ${name}`); if (!apply) continue;
    await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'place_interest_facts', entityId: `${p.id}:skiingSnowboarding`, action: row ? 'update' : 'create', before, after: facts,
      write: (tx: any) => row ? tx.update(placeInterestFacts).set({ facts }).where(and(eq(placeInterestFacts.placeId, p.id), eq(placeInterestFacts.interestKey, 'skiingSnowboarding'))).returning()
        : tx.insert(placeInterestFacts).values({ placeId: p.id, interestKey: 'skiingSnowboarding', facts }).returning() });
  }
  process.exit(0);
})();
