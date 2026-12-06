import { eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts, places } from '../src/lib/db/schema';
import { bandHighs } from '../src/lib/places/climate-highs';

/**
 * Copies each place's twelve afternoon highs (degrees F, from climate tables, sources in scripts/data/sunbathing-highs-sources.json) from the
 * Sunbathing data onto the place itself, where the weather band (Cold, Cool, Warm, Hot) now reads them (owner, 4 Dec 2026: "fix the hot
 * months"). Places in scripts/data/climate-highs-overrides.json get those highs instead (5 Dec 2026). One audit row per place. Dry run unless --apply.
 */
const APPLY = process.argv.includes('--apply');
const ACTOR = '00000000-0000-0000-0000-000000000000';
(async () => {
  const facts = (await db.select().from(placeInterestFacts).where(eq(placeInterestFacts.interestKey, 'sunbathing')));
  const rows = await db.select({ id: places.id, highs: places.afternoonHighsF }).from(places);
  let n = 0, bad = 0;
  for (const p of rows) {
    const raw = String((facts.find((f) => f.placeId === p.id)?.facts as Record<string, unknown> | undefined)?.afternoonHighsF ?? '');
    const parsed = raw.split(',').map((s) => Number(s.trim()));
    const highs = bandHighs(p.id, raw ? parsed : null) ?? [];
    if (highs.length !== 12 || highs.some((h) => !Number.isInteger(h) || h < -60 || h > 130)) { if (raw) { bad++; console.log('skip', p.id, raw); } continue; }
    if (JSON.stringify(p.highs) === JSON.stringify(highs)) continue;
    n++;
    if (!APPLY) continue;
    await db.transaction(async (tx) => {
      await tx.update(places).set({ afternoonHighsF: highs, updatedAt: new Date() }).where(eq(places.id, p.id));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place', entityId: p.id, action: 'update', beforeValue: { afternoonHighsF: p.highs }, afterValue: { afternoonHighsF: highs } });
    });
  }
  console.log(`${rows.length} places, ${n} to fill, ${bad} skipped as malformed. ${APPLY ? 'Saved.' : 'Dry run.'}`);
  process.exit(0);
})();
