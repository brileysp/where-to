/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: npx tsx --env-file=.env.local scripts/apply-region-outlines-dec07.ts [--apply] [--plan=scripts/data/region-outline-remeasure-dec07-round2.json]
// Round 2 (same day): the owner's folk-boundary answers added gateway towns and towns cut off only by a line on the map; that plan carries
// its own evidence lead.
// Owner, 7 Dec 2026: places typed region or coastal area were measured inside a circle around one centre point (60 km for most), so
// Andalucía's golf counted only courses near Seville and missed the Costa del Sol. She asked for every region and coast with an official
// boundary to be remeasured inside that boundary (outlines: scripts/data/region-outlines-spec.json, from OpenStreetMap). The recount used
// the same sources and tiers as the stored evidence, run twice: on the old circle and on the outline. A cell changes only where the two
// differ (the boundary's own effect). Where today's recount on the old circle matches the stored value, the outline value is used; where it
// is slightly different (sources change over time), the stored value is moved by the same step. Changes and held cells:
// scripts/data/region-outline-remeasure-dec07.json.
import { and, eq } from 'drizzle-orm';
import { readFileSync } from 'fs';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts } from '../src/lib/db/schema';

const ACTOR = '00000000-0000-0000-0000-000000000000';
const APPLY = process.argv.includes('--apply');
const PLAN_FILE = process.argv.find((a) => a.startsWith('--plan='))?.slice(7) ?? 'scripts/data/region-outline-remeasure-dec07.json';
const PLAN = JSON.parse(readFileSync(PLAN_FILE, 'utf8'));
const LEAD: string = PLAN.lead ?? "Remeasured inside the place's official outline on 7 Dec 2026 (owner: measure inside the boundary, not a circle around the centre).";
const EVK: Record<string, string> = { cyclingRoad: 'mtbEvidence' };

(async () => {
  const byRow = new Map<string, any[]>();
  for (const c of PLAN.changes) { const k = `${c.pid}:${c.interest}`; byRow.set(k, [...(byRow.get(k) ?? []), c]); }
  let cells = 0, stale = 0;
  const work: Array<{ pid: string; interest: string; before: any; after: any; facts: any }> = [];
  for (const [k, list] of byRow) {
    const [pid, interest] = k.split(':');
    const [row]: any[] = await db.select().from(placeInterestFacts).where(and(eq(placeInterestFacts.placeId, pid), eq(placeInterestFacts.interestKey, interest)));
    if (!row) { console.log('no row', k); continue; }
    const facts = { ...row.facts }; const before: any = {}; const after: any = {};
    const ek = EVK[interest] ?? 'evidence';
    let ev: string = facts[ek] ?? '';
    for (const c of list) {
      if (JSON.stringify(facts[c.col]) !== JSON.stringify(c.before)) { console.log('changed since the plan, skipped:', k, c.col, facts[c.col], c.before); stale++; continue; }
      before[c.col] = facts[c.col] ?? null; if (c.after === null) delete facts[c.col]; else facts[c.col] = c.after; after[c.col] = c.after; cells++;
      const step = c.how === 'shift' ? ` The stored ${c.before} was moved by the same step as the recount (earlier area ${JSON.stringify(c.old)}, outline ${JSON.stringify(c.new)}), because the stored figure was worked out slightly differently from today's recount.` : '';
      const gives = c.gives === false ? '' : ` Gives ${Array.isArray(c.after) ? c.after.join(', ') || 'none' : c.after}.`;
      const line = `${c.label}: ${LEAD} ${c.note}${step}${gives}`;
      const lines = ev ? ev.split('\n') : [];
      const i = lines.findIndex((l) => l.startsWith(`${c.label}:`));
      if (i >= 0) lines[i] = line; else lines.push(line);
      ev = lines.join('\n');
    }
    if (Object.keys(after).length) {
      before[ek] = row.facts[ek] ?? null; facts[ek] = ev.slice(0, 4000); after[ek] = facts[ek];
      work.push({ pid, interest, before, after, facts });
    }
  }
  console.log(`${cells} cells in ${work.length} rows ready; ${stale} skipped as changed since the plan`);
  if (!APPLY) { console.log('dry run; pass --apply'); process.exit(0); }
  await db.transaction(async (tx) => {
    for (const w of work) {
      await tx.update(placeInterestFacts).set({ facts: w.facts as never }).where(and(eq(placeInterestFacts.placeId, w.pid), eq(placeInterestFacts.interestKey, w.interest)));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${w.pid}:${w.interest}`, action: 'update', beforeValue: w.before, afterValue: w.after });
    }
  });
  console.log('saved');
  process.exit(0);
})();
