/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Owner, 17 Dec 2026: "uganda's place identifier should not be uganda, maybe east africa? and argentina lake district emoji seems to be
 * yosemite, need to fix." The region line under a place's name says where it is; when it only repeats the name it says nothing (D07). The
 * same holds for eight more places, fixed alike, each to the region line its neighbours already use (Rwanda and Madagascar: East Africa;
 * Vietnam: Southeast Asia; Jamaica, Puerto Rico: Caribbean; Fiji: South Pacific; Edinburgh: Scotland, so Wales and Northern Ireland: United
 * Kingdom). The Argentine Lake District's 🏞️ is the national-park picture, drawn as a granite valley much like Yosemite; Bariloche, at its
 * heart, is known as Argentina's chocolate capital, and no other place uses 🍫.
 * usage: npx tsx --env-file=.env.local scripts/fix-region-lines-dec17.ts [--apply]
 */
import { PLACE } from '../src/lib/places/keys.generated';

export const REGION_FIXES: Array<{ place: keyof typeof PLACE; region?: string; emoji?: string }> = [
  { place: 'uganda', region: 'East Africa' },
  { place: 'ethiopia', region: 'East Africa' },
  { place: 'cambodia', region: 'Southeast Asia' },
  { place: 'laos', region: 'Southeast Asia' },
  { place: 'myanmar', region: 'Southeast Asia' },
  { place: 'cuba', region: 'Caribbean' },
  { place: 'french-polynesia', region: 'South Pacific' },
  { place: 'wales', region: 'United Kingdom' },
  { place: 'northern-ireland', region: 'United Kingdom' },
  { place: 'argentine-lake-district', emoji: '🍫' },
];

if (require.main === module) (async () => {
  const { db } = await import('../src/lib/db/client');
  const { places } = await import('../src/lib/db/schema');
  const { eq } = await import('drizzle-orm');
  const apply = process.argv.includes('--apply');
  for (const f of REGION_FIXES) {
    const id = PLACE[f.place];
    const [row] = (await db.select({ name: places.name, region: places.region, emoji: places.emoji }).from(places).where(eq(places.id, id))) as any[];
    console.log(`${row.name}: region "${row.region}" -> "${f.region ?? row.region}", emoji ${row.emoji} -> ${f.emoji ?? row.emoji}`);
    if (apply) await db.update(places).set({ ...(f.region ? { region: f.region } : {}), ...(f.emoji ? { emoji: f.emoji } : {}), updatedAt: new Date() }).where(eq(places.id, id));
  }
  console.log(apply ? 'saved' : 'dry run; pass --apply');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
