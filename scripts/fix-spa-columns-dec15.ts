// 15 Dec 2026: the owner said "Both": (1) Petra & Wadi Rum's Spa columns held Dead Sea ratings (clinical 9, thermal 7) for a place whose spa scene is a few
// Wadi Musa hammams (peak 4.0); (2) Thermal baths now counts natural hot springs, lagoons, Nordic spa complexes and sauna culture (Hot Springs is hidden and
// Spa covers them), so places whose bathing is natural or sauna-based are re-rated. Ratings judged against the reviewed texts and the 15 Dec rank checks.
// Usage: npx tsx --env-file=.env.local scripts/fix-spa-columns-dec15.ts [--apply]
import { readFileSync } from 'fs';
const CHANGES: Array<{ name: string; set: Record<string, number>; why: string }> = [
  { name: 'Petra & Wadi Rum', set: { daySpas: 3, thermalBaths: 4, wellnessResorts: 2, clinicalWellness: 1 }, why: 'Dead Sea ratings replaced: Turkish baths in Wadi Musa and hotel spas only (Spa peak 4.0).' },
  { name: 'Iceland', set: { thermalBaths: 9 }, why: 'Geothermal lagoons and a hot municipal pool in every town.' },
  { name: 'Quebec City & Montreal', set: { thermalBaths: 8 }, why: 'Outdoor Nordic spa complexes are the main draw.' },
  { name: 'Banff & Jasper National Parks', set: { thermalBaths: 7 }, why: 'Banff Upper Hot Springs and Miette hot pools.' },
  { name: 'Napa & Sonoma', set: { thermalBaths: 7 }, why: 'Calistoga mud baths and mineral hot springs.' },
  { name: 'Finnish Lapland', set: { thermalBaths: 7 }, why: 'Wood-fired and smoke sauna culture with ice swimming.' },
  { name: 'Costa Rica', set: { thermalBaths: 7 }, why: 'Volcanic hot springs around Arenal.' },
  { name: 'Ecuadorian Andes', set: { thermalBaths: 7 }, why: 'Volcanic hot springs at Papallacta and Baños.' },
  { name: 'Chilean Lake District', set: { thermalBaths: 7 }, why: 'Many volcanic hot springs in native forest.' },
  { name: 'Palm Springs & Joshua Tree', set: { thermalBaths: 6 }, why: 'Mineral hot-water resorts in Desert Hot Springs.' },
  { name: 'Chamonix & the French Alps', set: { thermalBaths: 6 }, why: 'Saint-Gervais thermal baths and a large thermal complex in Chamonix.' },
  { name: 'Copenhagen', set: { thermalBaths: 6 }, why: 'Harbor sauna culture with cold-water plunges.' },
  { name: 'Denali & the Interior', set: { thermalBaths: 5 }, why: 'Outdoor geothermal pools at Chena Hot Springs.' },
  { name: 'Monterey & Big Sur', set: { thermalBaths: 5 }, why: 'Esalen\'s cliffside hot spring baths.' },
  { name: 'Sicily', set: { thermalBaths: 5 }, why: 'Thermal baths at Sciacca and mud baths on Vulcano.' },
];
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client'); const { placeInterestFacts } = await import('../src/lib/db/schema'); const { and, eq } = await import('drizzle-orm');
  const { withAdminAudit } = await import('../src/lib/admin/write'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const ids = Object.fromEntries((JSON.parse(readFileSync('scripts/data/spa-all-results-nov30.json', 'utf8')) as any[]).map((r) => [r.name, r.id]));
  for (const c of CHANGES) {
    const id = ids[c.name]; const [row] = await db.select().from(placeInterestFacts).where(and(eq(placeInterestFacts.placeId, id), eq(placeInterestFacts.interestKey, 'spaWellness')));
    if (!row) { console.log('missing', c.name); continue; }
    const before = row.facts as Record<string, unknown>; const facts = { ...before, ...c.set };
    console.log(`${apply ? '' : 'would '}set ${c.name}: ${Object.entries(c.set).map(([k, v]) => `${k} ${before[k]} -> ${v}`).join(', ')}`);
    if (!apply) continue;
    await withAdminAudit({ actor: CLAUDE_ACTOR, entityType: 'place_interest_facts', entityId: `${id}:spaWellness`, action: 'update', before, after: { ...facts, why: c.why },
      write: (tx: any) => tx.update(placeInterestFacts).set({ facts }).where(and(eq(placeInterestFacts.placeId, id), eq(placeInterestFacts.interestKey, 'spaWellness'))).returning() });
  }
  process.exit(0);
})();
