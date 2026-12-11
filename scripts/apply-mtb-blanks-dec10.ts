/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: npx tsx --env-file=.env.local scripts/apply-mtb-blanks-dec10.ts [--apply]
// Saves the 10 Dec 2026 research of the five Cycling columns that came from Mountain Biking (decision bug7-mtb-research, Bug Check Three).
// Only cells that are still blank in the live row are written; a cell someone filled since the research is left alone and reported. Each place's
// new evidence lines are added to mtbEvidence under a dated heading. Audit rows kept. Dry run unless --apply, and run only after the owner approves
// on the review page. Draft: scripts/data/cycling-mtb-blanks-draft-dec10.json; working: docs/evidence/cycling-mtb-blanks-evidence-dec10.json.
import { readFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts } from '../src/lib/db/schema';

const ACTOR = '00000000-0000-0000-0000-000000000000';
const KEY = 'cyclingRoad';
const LABEL: Record<string, string> = { easyFlowTrails: 'Easy flow trails', liftServedParks: 'Lift-served bike parks', bikepackingRoutes: 'Bikepacking routes', mtbBikeRental: 'Mountain bike rental', mtbEBikeRental: 'E-bike rental businesses' };
const APPLY = process.argv.includes('--apply');
const blank = (v: unknown) => v === undefined || v === null || v === '';

(async () => {
  const draft: Record<string, Record<string, number>> = JSON.parse(readFileSync('scripts/data/cycling-mtb-blanks-draft-dec10.json', 'utf8'));
  const ev: Record<string, { place: string; evidence: Record<string, string> }> = JSON.parse(readFileSync('docs/evidence/cycling-mtb-blanks-evidence-dec10.json', 'utf8'));
  const rows = new Map((await db.select().from(placeInterestFacts).where(eq(placeInterestFacts.interestKey, KEY))).map((r: any) => [r.placeId, r]));
  const todo: { id: string; r: any; add: Record<string, unknown> }[] = [];
  let skipped = 0;
  for (const [id, vals] of Object.entries(draft)) {
    const r = rows.get(id);
    if (!r) throw new Error(`${ev[id].place}: no Cycling row`);
    const add: Record<string, unknown> = {};
    for (const [c, v] of Object.entries(vals)) { if (blank(r.facts[c])) add[c] = v; else { skipped++; console.log(`  kept ${ev[id].place} ${LABEL[c]}: already ${r.facts[c]}`); } }
    const lines = Object.entries(ev[id].evidence).filter(([c]) => c in add || !(c in vals)).map(([c, s]) => `${LABEL[c]}: ${s}`);
    if (!Object.keys(add).length && !lines.length) continue;
    const old = String(r.facts.mtbEvidence ?? '').trim();
    add.mtbEvidence = (old ? `${old}\n` : '') + `Researched 10 Dec 2026 (blank cells):\n${lines.join('\n')}`;
    todo.push({ id, r, add });
  }
  const cells = todo.reduce((n, x) => n + Object.keys(x.add).filter((k) => k !== 'mtbEvidence').length, 0);
  console.log(`${todo.length} places, ${cells} cells to fill; ${skipped} cells kept because they were filled since.`);
  if (!APPLY) { console.log('dry run; pass --apply after the owner approves'); process.exit(0); }
  await db.transaction(async (tx) => {
    for (const { id, r, add } of todo) {
      await tx.update(placeInterestFacts).set({ facts: { ...r.facts, ...add } as never, updatedAt: new Date() }).where(and(eq(placeInterestFacts.placeId, id), eq(placeInterestFacts.interestKey, KEY)));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${id}:${KEY}`, action: 'update', beforeValue: Object.fromEntries(Object.keys(add).map((k) => [k, r.facts[k] ?? null])), afterValue: add });
    }
  });
  console.log('saved');
  process.exit(0);
})();
