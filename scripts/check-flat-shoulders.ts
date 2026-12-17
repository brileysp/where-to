/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: npx tsx --env-file=.env.local scripts/check-flat-shoulders.ts   (S22; reads the live places)
import { flatShoulderProblems } from '../src/lib/authoring/flat-shoulders';
(async () => {
  const { db } = await import('../src/lib/db/client');
  const { places } = await import('../src/lib/db/schema');
  const { eq } = await import('drizzle-orm');
  const { scorePlace } = await import('../src/lib/db/queries/places');
  const rows = (await db.select().from(places).where(eq(places.isPrimaryDestination, true))) as any[];
  const found = rows.flatMap((r) => { const d = scorePlace(r) as any; return flatShoulderProblems({ name: r.name, low: d.low, monthly: d.monthly }); });
  found.forEach((l) => console.log(l));
  console.log(`${found.length} cells`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
