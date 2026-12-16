// 16 Dec 2026: the owner ruled Churchill a true N/A for Spa & Wellness (review note, scripts/data/finish/spaWellness/review.json), but the save only writes
// applicable cells, so the app still had Churchill applicable with no text. Marks it N/A with the authored reason. Usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/mark-spa-churchill-na-dec16.ts [--apply]
import { readFileSync } from 'fs';
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client'); const { places } = await import('../src/lib/db/schema'); const { eq } = await import('drizzle-orm');
  const { applyAdminEdits } = await import('../src/lib/admin/apply-edits'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const { PLACE } = await import('../src/lib/places/keys.generated');
  const r = (JSON.parse(readFileSync('scripts/data/spa-all-results-nov30.json', 'utf8')) as any[]).find((x) => x.id === PLACE.churchill);
  const reason = r?.gemini?.na_reason as string; if (!reason) throw new Error('no reason');
  const [p] = await db.select().from(places).where(eq(places.id, PLACE.churchill));
  const na = [...p.naSliders]; if (na.includes('spaWellness')) { console.log('already N/A'); process.exit(0); }
  na.push('spaWellness');
  const reasons = { ...((p.naReasons ?? {}) as Record<string, unknown>), spaWellness: { reason, source: 'manual', by: 'Claude (owner ruled Churchill a true N/A, Spa review Dec 2026)', at: new Date().toISOString() } };
  console.log(`${apply ? 'marking' : 'would mark'} Churchill N/A for Spa: ${reason}`);
  if (!apply) process.exit(0);
  const loaded = p.updatedAt.toISOString();
  const res = await applyAdminEdits([{ entityType: 'destination', entityId: p.id, field: 'naSliders', value: na, loadedUpdatedAt: loaded }, { entityType: 'destination', entityId: p.id, field: 'naReasons', value: reasons, loadedUpdatedAt: loaded }] as any, CLAUDE_ACTOR);
  console.log('saved', res.saved.length, 'errors', JSON.stringify(res.errors), JSON.stringify(res.conflicts)); process.exit(0);
})();
