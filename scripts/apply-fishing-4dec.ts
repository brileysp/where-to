import { readFileSync, writeFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts } from '../src/lib/db/schema';

/**
 * Saves the five hand-scored Fishing chip columns the owner approved on 4 Dec 2026 (review page PjK66cS45ggsUBMxCdG9q4, decision rs-fi-2):
 * one score per place and column from data/rescore-4dec/fishing.tsv (key, salmon, ocean game, flats, trout, predators, reason). The species-count
 * evidence line for each column is replaced with a note that the score is hand-judged. Methods and access are worked out again from the new
 * scores by the same rule as before (column hints). Keeps the draft file and docs/evidence/fishing-evidence.json in step. One audit row per
 * place. Dry run unless --apply.
 */
const APPLY = process.argv.includes('--apply');
const ACTOR = '00000000-0000-0000-0000-000000000000';
const KEY = 'fishing';
const NOTE = 'hand-scored 4 Dec 2026 and approved by the owner (review page PjK66cS45ggsUBMxCdG9q4); the reason for each place is on that page.';
const COLS = [
  { col: 'salmonSteelhead', label: 'Salmon and steelhead' },
  { col: 'bigGameFish', label: 'Big ocean game fish' },
  { col: 'flatsFish', label: 'Flats fish' },
  { col: 'troutChar', label: 'Trout and char' },
  { col: 'freshwaterPredators', label: 'Freshwater predators' },
] as const;

/** The rule in the column hints: fly from trout, salmon or flats; lures and bait wherever anything is rated; trolling from ocean game fish, salmon or predators (all at 3 or more). */
export function methodsAndAccess(v: Record<string, number>): { fishingMethods?: string[]; fishingAccess?: string[] } {
  const r = (k: string) => (v[k] ?? 0) >= 3;
  const any = COLS.some((c) => r(c.col));
  if (!any) return {};
  const m = [r('troutChar') || r('salmonSteelhead') || r('flatsFish') ? 'fly' : '', 'lures', 'bait', r('bigGameFish') || r('salmonSteelhead') || r('freshwaterPredators') ? 'trolling' : ''].filter(Boolean);
  const a = [r('bigGameFish') || r('flatsFish') || r('freshwaterPredators') || r('salmonSteelhead') ? 'boat' : '', r('troutChar') || r('salmonSteelhead') || r('flatsFish') ? 'wading' : '', 'shore'].filter(Boolean);
  return { fishingMethods: m, fishingAccess: a };
}

const fixEvidence = (ev: unknown): unknown => {
  if (typeof ev !== 'string') return ev;
  return ev.split('\n').map((l) => { const c = COLS.find((x) => l.startsWith(`${x.label}:`)); return c ? `${c.label}: ${NOTE}` : l; }).join('\n');
};

const METHODS_TAIL = 'Fly fishing from trout, salmon or flats fish; lures and bait wherever any group is rated; trolling from ocean game fish, salmon or freshwater predators. Boat from ocean, flats, predator or salmon fishing; wading from trout, salmon or flats; shore always. LOW CONFIDENCE: this says the kind of fishing is possible, not that it is the usual way.';
/** The methods line names the groups rated 3 or more under the new scores; none when nothing is. Placed where the old line was, or after the five column lines. */
function withMethodsLine(ev: unknown, v: Record<string, number>): unknown {
  if (typeof ev !== 'string') return ev;
  const groups = ['bigGameFish', 'flatsFish', 'troutChar', 'salmonSteelhead', 'freshwaterPredators'].filter((k) => (v[k] ?? 0) >= 3);
  const line = groups.length ? `Methods and access: worked out from the fish groups rated 3 or more here (${groups.join(', ')}). ${METHODS_TAIL}` : '';
  const lines = ev.split('\n');
  const at = lines.findIndex((l) => l.startsWith('Methods and access:'));
  if (at >= 0) { if (line) lines[at] = line; else lines.splice(at, 1); }
  else if (line) { const last = Math.max(...COLS.map((c) => lines.findIndex((l) => l.startsWith(`${c.label}:`)))); lines.splice(last + 1, 0, line); }
  return lines.join('\n');
}

function next(facts: Record<string, unknown>, v: Record<string, number>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...facts, ...v, evidence: withMethodsLine(fixEvidence(facts.evidence), v) };
  delete out.fishingMethods; delete out.fishingAccess;
  Object.assign(out, methodsAndAccess(v));
  if (out.salmonRunMonths && !(v.salmonSteelhead > 0)) delete out.salmonRunMonths;
  return out;
}

async function main() {
  const want = new Map(readFileSync('data/rescore-4dec/fishing.tsv', 'utf8').trim().split('\n').map((l) => {
    const c = l.split('\t');
    const v = Object.fromEntries(COLS.map((x, i) => [x.col, Number(c[i + 1])]));
    for (const n of Object.values(v)) if (!Number.isInteger(n) || n < 0 || n > 10) throw new Error(`${c[0]}: bad score`);
    return [c[0], v] as const;
  }));
  const rows = await db.select().from(placeInterestFacts).where(eq(placeInterestFacts.interestKey, KEY));
  const missing = [...want.keys()].filter((k) => !rows.some((r) => r.placeId === k));
  if (missing.length) throw new Error(`no fishing facts row for ${missing.join(', ')}`);
  let changed = 0;
  for (const r of rows) {
    const v = want.get(r.placeId);
    if (!v) continue;
    const facts = r.facts as Record<string, unknown>;
    const after = next(facts, v);
    if (JSON.stringify(after) === JSON.stringify(facts)) continue;
    changed++;
    if (!APPLY) continue;
    const before = Object.fromEntries([...COLS.map((c) => c.col), 'fishingMethods', 'fishingAccess'].map((k) => [k, facts[k] ?? null]));
    const afterLog = Object.fromEntries([...COLS.map((c) => c.col), 'fishingMethods', 'fishingAccess'].map((k) => [k, after[k] ?? null]));
    await db.transaction(async (tx) => {
      await tx.update(placeInterestFacts).set({ facts: after as never, updatedAt: new Date() }).where(and(eq(placeInterestFacts.placeId, r.placeId), eq(placeInterestFacts.interestKey, KEY)));
      await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${r.placeId}:${KEY}`, action: 'update', beforeValue: before, afterValue: afterLog });
    });
  }
  const draft = JSON.parse(readFileSync('scripts/data/fishing-facts-draft.json', 'utf8'));
  const ev = JSON.parse(readFileSync('docs/evidence/fishing-evidence.json', 'utf8'));
  for (const [k, v] of want) {
    if (draft[k]) draft[k] = next(draft[k], v);
    if (ev[k]?.values) ev[k].values = next(ev[k].values, v);
  }
  if (APPLY) {
    writeFileSync('scripts/data/fishing-facts-draft.json', JSON.stringify(draft, null, 1));
    writeFileSync('docs/evidence/fishing-evidence.json', JSON.stringify(ev, null, 1));
  }
  console.log(`${want.size} places in the file, ${changed} rows to update. ${APPLY ? 'Saved.' : 'Dry run. Pass --apply to write.'}`);
  process.exit(0);
}
if (process.argv[1]?.endsWith('apply-fishing-4dec.ts')) main().catch((e) => { console.error(e); process.exit(1); });
