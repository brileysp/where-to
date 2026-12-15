// 15 Dec 2026: the owner said "yes, build it and narrow thermal baths". Writes the new Natural hot springs rating (naturalSprings) for every applicable
// Spa place (0 where not listed in scripts/data/spa-natural-springs-dec15.json) and moves Thermal baths back to built bathing for places whose bathing is
// natural springs (they had been raised earlier the same day when Thermal baths briefly counted natural springs).
// Usage: npx tsx --env-file=.env.local scripts/seed-spa-natural-springs-dec15.ts [--apply]
import { readFileSync } from 'fs';
const THERMAL: Record<string, [number, string]> = {
  'Costa Rica': [5, 'Arenal springs are natural; counted in Natural hot springs.'],
  'Ecuadorian Andes': [5, 'Papallacta and Baños are natural-setting springs; counted in Natural hot springs.'],
  'Chilean Lake District': [6, 'Back to its original rating; the termas count in Natural hot springs.'],
  'Banff & Jasper National Parks': [6, 'Built hot pools at Banff Upper and Miette.'],
  'Napa & Sonoma': [6, 'Calistoga bathhouses and mud baths.'],
  'Palm Springs & Joshua Tree': [5, 'Mineral-water resort pools in Desert Hot Springs.'],
  'Denali & the Interior': [3, 'Back to its original rating; Chena counts in Natural hot springs.'],
  'Monterey & Big Sur': [3, 'Back to its original rating; Esalen counts in Natural hot springs.'],
  'Sicily': [4, 'Sciacca thermal baths are built; Vulcano counts in Natural hot springs.'],
};
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client'); const { placeInterestFacts } = await import('../src/lib/db/schema'); const { and, eq } = await import('drizzle-orm');
  const { withAdminAudit } = await import('../src/lib/admin/write'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const NS = JSON.parse(readFileSync('scripts/data/spa-natural-springs-dec15.json', 'utf8')); delete NS._note;
  const places = (JSON.parse(readFileSync('scripts/data/spa-all-results-nov30.json', 'utf8')) as any[]).filter((r) => r.gemini?.applicable);
  let n = 0, t = 0;
  for (const p of places) {
    const [row] = await db.select().from(placeInterestFacts).where(and(eq(placeInterestFacts.placeId, p.id), eq(placeInterestFacts.interestKey, 'spaWellness')));
    if (!row) { console.log('no Spa row:', p.name); continue; }
    const before = row.facts as Record<string, unknown>; const set: Record<string, number> = { naturalSprings: NS[p.name]?.[0] ?? 0 };
    if (THERMAL[p.name]) { set.thermalBaths = THERMAL[p.name][0]; t++; console.log(`thermal ${p.name}: ${before.thermalBaths} -> ${set.thermalBaths}`); }
    if (Object.entries(set).every(([k, v]) => before[k] === v)) continue;
    n++; if (!apply) continue;
    const facts = { ...before, ...set };
    await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'place_interest_facts', entityId: `${p.id}:spaWellness`, action: 'update', before, after: facts,
      write: (tx: any) => tx.update(placeInterestFacts).set({ facts }).where(and(eq(placeInterestFacts.placeId, p.id), eq(placeInterestFacts.interestKey, 'spaWellness'))).returning() });
  }
  console.log(`${apply ? 'updated' : 'would update'} ${n} rows (${t} thermal changes)`);
  process.exit(0);
})();
