/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/apply-festivals-bhutan-ladakh-dec10.ts [--apply]
// Bug Check Three (owner yes bug8-festivals-na, 10 Dec 2026): Bhutan and Ladakh read "Not known for festivals", but both have official festival
// calendars full of monastery festivals. This takes Festivals off N/A and saves the month scores and ratings in
// scripts/data/festivals-bhutan-ladakh-dec10.json (sources there). Run with --apply only after the owner approves the review page.
import { readFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts, places } from '../src/lib/db/schema';
import { applyAdminEdits } from '../src/lib/admin/apply-edits';
import { SYSTEM_ACTOR } from '../src/lib/gemini/apply-actor';
import { parseSliderCurve } from '../src/lib/scoring/curve';
import { PLACE } from '../src/lib/places/keys.generated';

const K = 'festivals';
const APPLY = process.argv.includes('--apply');
const DATA = JSON.parse(readFileSync('scripts/data/festivals-bhutan-ladakh-dec10.json', 'utf8'));
const ACTOR = '00000000-0000-0000-0000-000000000000';

(async () => {
  for (const slug of ['bhutan', 'ladakh'] as const) {
    const id = PLACE[slug]; const d = DATA[id];
    const [p]: any[] = await db.select().from(places).where(eq(places.id, id));
    const [f]: any[] = await db.select().from(placeInterestFacts).where(and(eq(placeInterestFacts.placeId, id), eq(placeInterestFacts.interestKey, K)));
    console.log(`${p.name}: N/A=${(p.naSliders ?? []).includes(K)} reason=${JSON.stringify(p.naReasons?.[K]?.reason ?? null)}`);
    console.log(`  facts now ${JSON.stringify(f?.facts ?? null)}`);
    console.log(`  facts new ${JSON.stringify(d.facts)}`);
    console.log(`  months new ${d.months.join(' ')}`);
    if (!APPLY) continue;
    const { [K]: _r, ...reasons } = (p.naReasons ?? {}) as Record<string, unknown>;
    const res = await applyAdminEdits([
      { field: 'naSliders', value: (p.naSliders ?? []).filter((k: string) => k !== K) },
      { field: 'naReasons', value: reasons },
      { field: 'sliderCurves', value: { ...(p.sliderCurves ?? {}), [K]: parseSliderCurve({ anchors: d.months.map((v: number, i: number) => ({ month: i + 1, value: v })) }) } },
    ].map((x) => ({ entityType: 'destination', entityId: id, loadedUpdatedAt: p.updatedAt.toISOString(), ...x })) as never, SYSTEM_ACTOR);
    if (res.errors.length || res.conflicts.length) throw new Error(JSON.stringify(res));
    const next = { ...(f?.facts ?? {}), ...d.facts };
    if (f) await db.update(placeInterestFacts).set({ facts: next as never }).where(and(eq(placeInterestFacts.placeId, id), eq(placeInterestFacts.interestKey, K)));
    else await db.insert(placeInterestFacts).values({ placeId: id, interestKey: K, facts: next as never } as never);
    await db.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${id}:${K}`, action: 'update', beforeValue: f?.facts ?? null, afterValue: next });
  }
  console.log(APPLY ? 'saved' : 'dry run; pass --apply after the owner approves');
  process.exit(0);
})();
