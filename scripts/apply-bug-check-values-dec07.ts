/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: npx tsx --env-file=.env.local scripts/apply-bug-check-values-dec07.ts [--apply]
// Owner, 7 Dec 2026, bug check page (decisions bug6-canyon-months, bug6-dr-wind-values, bug6-budapest-art-nouveau, bug6-maldives-source):
//  - Grand Canyon Kayaking & Rafting: commercial river trips launch only April to October (NPS 2026 Commercial Operating Requirements),
//    so Nov-Mar 2.0, Apr and Oct 9.0, May-Sep 10.
//  - Dominican Republic Wind Sports chips (none before): Cabarete; kite 9, windsurf 8, wing 7 (Dominican Republic Tourism, Windfinder, IKSURFMAG).
//  - Budapest Art Nouveau and Art Deco 5 -> 8, level with Vienna and Prague (Lechner's Museum of Applied Arts, Postal Savings Bank, Gresham Palace).
//  - Maldives Adults-only stays 6; the "from memory" evidence is replaced by the LuxAtolls count (8 fully adults-only resorts, Nov 2026).
// Facts go to place_interest_facts with an audit row each; the curve goes through applyAdminEdits. Drafts kept in step. Dry run unless --apply.
import { readFileSync, writeFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts, places } from '../src/lib/db/schema';
import { applyAdminEdits } from '../src/lib/admin/apply-edits';
import { SYSTEM_ACTOR } from '../src/lib/gemini/apply-actor';
import { parseSliderCurve } from '../src/lib/scoring/curve';
import { PLACE } from '../src/lib/places/keys.generated';

/** Writes a draft back in the layout it already had (one line, or indented). */
const writeLike = (file: string, obj: unknown) => { const old = readFileSync(file, 'utf8'); const ind = old.startsWith('{\n') ? (old.match(/^\{\n( +)/)?.[1].length ?? 1) : 0; writeFileSync(file, (ind ? JSON.stringify(obj, null, ind) : JSON.stringify(obj)) + (old.endsWith('\n') ? '\n' : '')); };

const APPLY = process.argv.includes('--apply');
const ACTOR = '00000000-0000-0000-0000-000000000000';
const CANYON = [2, 2, 2, 9, 10, 10, 10, 10, 10, 9, 2, 2];
const MALDIVES_EVIDENCE = 'adultsOnly: 8 fully adults-only resorts, all with an all-inclusive plan (LuxAtolls, "Adults-Only Maldives Resorts 2026 - Verified, Property-by-Property", updated Nov 2026: Hurawalhi Island, Centara Ras Fushi, Cinnamon Hakuraa Huraa, Robinson Club Maldives, You & Me by Cocoon, Mercure Maldives Kooddoo and two more) gives 6 (seven to ten). Borderline: Adaaran Prestige Water Villas, Oblu Select Lobigili and TUI BLUE Olhuveli, named by other guides, would make 11 (gives 8). Checked 7 Dec 2026.';
const DR_WIND = { kitesurfingRating: 9, windsurfingRating: 8, wingFoilingRating: 7, waterType: ['chop', 'waves'], levelsServed: ['beginner', 'intermediate', 'advanced'], windStrength: ['medium', 'strong'], gearRental: 'plentiful', drawSourceChecked: false };

const factsRow = async (p: string, k: string) => (await db.select().from(placeInterestFacts).where(and(eq(placeInterestFacts.placeId, p), eq(placeInterestFacts.interestKey, k))))[0] as any;
async function saveFacts(p: string, k: string, after: Record<string, unknown>, before: Record<string, unknown> | null, label: string) {
  console.log(`${label}: ${JSON.stringify(before ? Object.fromEntries(Object.keys(after).filter((c) => JSON.stringify(before[c]) !== JSON.stringify(after[c])).map((c) => [c, [before[c] ?? null, after[c]]])) : after).slice(0, 300)}`);
  if (!APPLY) return;
  await db.transaction(async (tx) => {
    if (before) await tx.update(placeInterestFacts).set({ facts: after as never, updatedAt: new Date() }).where(and(eq(placeInterestFacts.placeId, p), eq(placeInterestFacts.interestKey, k)));
    else await tx.insert(placeInterestFacts).values({ placeId: p, interestKey: k, facts: after as never });
    await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${p}:${k}`, action: before ? 'update' : 'create', beforeValue: before as never, afterValue: after as never });
  });
}

(async () => {
  // Grand Canyon curve
  const gc = PLACE['grand-canyon'];
  const [row] = await db.select().from(places).where(eq(places.id, gc));
  const cur = (row.sliderCurves as any).kayakingRafting;
  if (JSON.stringify(cur.anchors.map((a: any) => a.value)) !== JSON.stringify([9.1, 10, 10, 9.1])) throw new Error('Grand Canyon curve is not the one reviewed: ' + JSON.stringify(cur));
  console.log(`Grand Canyon Kayaking & Rafting -> ${CANYON.join(' ')}`);
  if (APPLY) {
    const curve = parseSliderCurve({ anchors: CANYON.map((v, i) => ({ month: i + 1, value: v })) });
    const res = await applyAdminEdits([{ entityType: 'destination', entityId: gc, field: 'sliderCurves', value: { ...(row.sliderCurves as any), kayakingRafting: curve }, loadedUpdatedAt: row.updatedAt.toISOString() }] as never, SYSTEM_ACTOR);
    if (res.errors.length || res.conflicts.length) throw new Error(JSON.stringify(res));
  }
  // Dominican Republic wind
  const dr = PLACE['dominican-republic'];
  const drRow = await factsRow(dr, 'windSports');
  await saveFacts(dr, 'windSports', { ...(drRow?.facts ?? {}), ...DR_WIND }, drRow?.facts ?? null, 'Dominican Republic Wind Sports');
  // Budapest
  const bud = await factsRow(PLACE.budapest, 'architecture');
  if (bud.facts.artNouveauDeco !== 5) throw new Error('Budapest art nouveau is not 5');
  await saveFacts(PLACE.budapest, 'architecture', { ...bud.facts, artNouveauDeco: 8 }, bud.facts, 'Budapest Architecture');
  // Maldives evidence
  const mal = await factsRow(PLACE.maldives, 'allInclusive');
  const ev = (mal.facts.evidence as string).split('\n').map((l: string) => (l.startsWith('adultsOnly:') ? MALDIVES_EVIDENCE : l)).join('\n');
  await saveFacts(PLACE.maldives, 'allInclusive', { ...mal.facts, evidence: ev }, mal.facts, 'Maldives All-inclusive');
  if (APPLY) {
    const w = JSON.parse(readFileSync('scripts/data/wind-facts-draft.json', 'utf8'));
    w[dr] = { w: 8, k: 9, f: 7, t: ['chop', 'waves'], l: ['beginner', 'intermediate', 'advanced'], s: ['medium', 'strong'], g: 'plentiful' };
    writeLike('scripts/data/wind-facts-draft.json', w);
    const a = JSON.parse(readFileSync('scripts/data/architecture-facts-draft.json', 'utf8')); a[PLACE.budapest].artNouveauDeco = 8;
    writeLike('scripts/data/architecture-facts-draft.json', a);
    const ai = JSON.parse(readFileSync('scripts/data/all-inclusive-facts-draft.json', 'utf8'));
    ai[PLACE.maldives].evidence = String(ai[PLACE.maldives].evidence).split('\n').map((l: string) => (l.startsWith('adultsOnly:') ? MALDIVES_EVIDENCE : l)).join('\n');
    writeLike('scripts/data/all-inclusive-facts-draft.json', ai);
  }
  console.log(APPLY ? 'saved' : 'dry run; pass --apply');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
