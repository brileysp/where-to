/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: npx tsx --env-file=.env.local scripts/check-region-lines.ts   (D08; reads only name and region from the live places)
import { regionLineProblems } from '../src/lib/places/region-line';
(async () => {
  const { db } = await import('../src/lib/db/client');
  const { places } = await import('../src/lib/db/schema');
  const { eq } = await import('drizzle-orm');
  const rows = (await db.select({ name: places.name, region: places.region }).from(places).where(eq(places.isPrimaryDestination, true))) as any[];
  const bad = regionLineProblems(rows);
  bad.forEach((l) => console.log(l));
  console.log(`${bad.length} of ${rows.length} places`);
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
