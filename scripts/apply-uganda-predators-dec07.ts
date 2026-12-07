// usage: npx tsx --env-file=.env.local scripts/apply-uganda-predators-dec07.ts [--apply]
// Owner, 7 Dec 2026: "Let's change Uganda." Wildlife Predators 6 -> 7. The 6 counted the lions (Ishasha, Queen Elizabeth, Murchison Falls)
// and occasional leopards but left out what the chip also counts: big reptiles that hunt. Murchison Falls and the Kazinga Channel have some of
// the densest Nile crocodile populations in Africa, seen on nearly every boat trip, and hyenas are common. Level with Namibia (7). At 7 the app
// shows "✓ Predators" (the full-match cut-off stays at 7; the owner chose not to move it or add a middle level). Saves the facts row with an
// audit row and keeps data/wildlife-scores/wildlife-scores-4dec2026.json in step. Dry run unless --apply.
import { readFileSync, writeFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts } from '../src/lib/db/schema';
import { PLACE } from '../src/lib/places/keys.generated';

const APPLY = process.argv.includes('--apply');
const FILE = 'data/wildlife-scores/wildlife-scores-4dec2026.json';
const ACTOR = '00000000-0000-0000-0000-000000000000';

(async () => {
  const id = PLACE.uganda;
  const [row] = await db.select().from(placeInterestFacts).where(and(eq(placeInterestFacts.placeId, id), eq(placeInterestFacts.interestKey, 'wildlifeViewing')));
  const facts = row.facts as Record<string, unknown>;
  if (facts.predatorsScore !== 6) throw new Error(`Uganda predatorsScore is ${facts.predatorsScore}, not the 6 reviewed`);
  console.log('Uganda Predators 6 -> 7');
  if (!APPLY) { console.log('dry run; pass --apply'); process.exit(0); }
  await db.transaction(async (tx) => {
    await tx.update(placeInterestFacts).set({ facts: { ...facts, predatorsScore: 7 } as never, updatedAt: new Date() }).where(and(eq(placeInterestFacts.placeId, id), eq(placeInterestFacts.interestKey, 'wildlifeViewing')));
    await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${id}:wildlifeViewing`, action: 'update', beforeValue: { predatorsScore: 6 }, afterValue: { predatorsScore: 7 } });
  });
  const old = readFileSync(FILE, 'utf8'); const d = JSON.parse(old); d[id].predatorsScore = 7;
  writeFileSync(FILE, old.startsWith('{\n') ? JSON.stringify(d, null, (old.match(/^\{\n( +)/)?.[1].length ?? 1)) + (old.endsWith('\n') ? '\n' : '') : JSON.stringify(d));
  console.log('saved');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
