/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: npx tsx --env-file=.env.local scripts/apply-evidence-lines-dec07.ts [--apply] [--plan=scripts/data/region-outline-evidence-lines-dec07.json]
// Owner, 7 Dec 2026: "make sure the new boundaries are correctly reflected everywhere and there are no places the old boundaries can creep in".
// After the outline recount, many evidence lines still described the old 60 km circle because the cell's value did not change (for example
// Bavaria's resort golf line named courses in Zell am See, Austria). This rewrites those lines from the outline recount ("rewrite"), and for a
// cell whose stored value was set another way it adds one sentence giving the outline count ("note"). Values are not touched.
import { and, eq } from 'drizzle-orm';
import { readFileSync } from 'fs';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts } from '../src/lib/db/schema';

const ACTOR = '00000000-0000-0000-0000-000000000000';
const APPLY = process.argv.includes('--apply');
const PLAN_FILE = process.argv.find((a) => a.startsWith('--plan='))?.slice(7) ?? 'scripts/data/region-outline-evidence-lines-dec07.json';
const PLAN: Array<{ pid: string; interest: string; evk: string; label: string; line: string }> = JSON.parse(readFileSync(PLAN_FILE, 'utf8'));

(async () => {
  const byRow = new Map<string, typeof PLAN>();
  for (const c of PLAN) { const k = `${c.pid}:${c.interest}:${c.evk}`; byRow.set(k, [...(byRow.get(k) ?? []), c]); }
  const work: Array<{ pid: string; interest: string; evk: string; before: string; after: string; facts: any }> = [];
  let n = 0;
  for (const [k, list] of byRow) {
    const [pid, interest, evk] = k.split(':');
    const [row]: any[] = await db.select().from(placeInterestFacts).where(and(eq(placeInterestFacts.placeId, pid), eq(placeInterestFacts.interestKey, interest)));
    if (!row) { console.log('no row', k); continue; }
    const before: string = row.facts[evk] ?? '';
    const lines = before ? before.split('\n') : [];
    for (const c of list) { const i = lines.findIndex((l) => l.startsWith(`${c.label}:`)); if (i >= 0) lines[i] = c.line; else lines.push(c.line); n++; }
    const after = lines.join('\n').slice(0, 4000);
    if (after !== before) work.push({ pid, interest, evk, before, after, facts: { ...row.facts, [evk]: after } });
  }
  console.log(`${n} lines in ${work.length} rows ready`);
  const long = work.filter((w) => w.after.length >= 4000); if (long.length) console.log('cut at 4000 characters:', long.map((w) => `${w.pid}:${w.interest}`).join(', '));
  if (!APPLY) { console.log('dry run; pass --apply'); process.exit(0); }
  await db.transaction(async (tx) => {
    for (const w of work) {
      await tx.update(placeInterestFacts).set({ facts: w.facts as never }).where(and(eq(placeInterestFacts.placeId, w.pid), eq(placeInterestFacts.interestKey, w.interest)));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${w.pid}:${w.interest}`, action: 'update', beforeValue: { [w.evk]: w.before }, afterValue: { [w.evk]: w.after } });
    }
  });
  console.log('saved');
  process.exit(0);
})();
