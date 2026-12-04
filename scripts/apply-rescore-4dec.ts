import { readFileSync, writeFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, placeInterestFacts } from '../src/lib/db/schema';

/**
 * Saves the four hand-scored chip columns the owner approved on 4 Dec 2026 (review page PjK66cS45ggsUBMxCdG9q4, decisions rs-dh-1, rs-ca-1,
 * rs-ih-1, rs-cw-1). One score per place from data/rescore-4dec/<file>.tsv (place key, score, reason); only the score is saved. Where the
 * place's evidence text has a line for the column (the old map count), that line is replaced with a note that the score is now hand-judged.
 * Keeps the draft files in step. One audit row per place and column. Dry run unless --apply.
 */
const APPLY = process.argv.includes('--apply');
const ACTOR = '00000000-0000-0000-0000-000000000000';
const NOTE = 'hand-scored 4 Dec 2026 and approved by the owner (review page PjK66cS45ggsUBMxCdG9q4); the reason for each place is on that page.';
const COLS = [
  { file: 'downhill', interest: 'skiingSnowboarding', col: 'downhillResort', label: 'Downhill resort skiing', draft: 'scripts/data/skiing-facts-draft.json' },
  { file: 'castles', interest: 'architecture', col: 'castlesPalaces', label: 'Castles and palaces', draft: 'scripts/data/architecture-facts-draft.json' },
  { file: 'islands', interest: 'sailing', col: 'shelteredIslandHopping', label: 'Sheltered island hopping', draft: 'scripts/data/sailing-facts-draft.json' },
  { file: 'calm', interest: 'kayakingRafting', col: 'calmWaterPaddling', label: 'Calm-water paddling', draft: 'scripts/data/kayaking-rafting-facts-draft.json' },
];

const fixEvidence = (ev: unknown, label: string): unknown => {
  if (typeof ev !== 'string') return ev;
  return ev.split('\n').map((l) => (l.startsWith(`${label}:`) ? `${label}: ${NOTE}` : l)).join('\n');
};

async function main() {
  for (const c of COLS) {
    const want = new Map(readFileSync(`data/rescore-4dec/${c.file}.tsv`, 'utf8').trim().split('\n').map((l) => { const [k, v] = l.split('\t'); return [k, Number(v)] as const; }));
    for (const [k, v] of want) if (!Number.isInteger(v) || v < 0 || v > 10) throw new Error(`${c.file} ${k}: bad score ${v}`);
    const rows = await db.select().from(placeInterestFacts).where(eq(placeInterestFacts.interestKey, c.interest));
    const missing = [...want.keys()].filter((k) => !rows.some((r) => r.placeId === k));
    if (missing.length) throw new Error(`${c.file}: no facts row for ${missing.join(', ')}`);
    let changed = 0;
    for (const r of rows) {
      const v = want.get(r.placeId);
      if (v === undefined) continue;
      const facts = r.facts as Record<string, unknown>;
      const after = { ...facts, [c.col]: v, evidence: fixEvidence(facts.evidence, c.label) };
      if (JSON.stringify(after) === JSON.stringify(facts)) continue;
      changed++;
      if (!APPLY) continue;
      await db.transaction(async (tx) => {
        await tx.update(placeInterestFacts).set({ facts: after as never, updatedAt: new Date() }).where(and(eq(placeInterestFacts.placeId, r.placeId), eq(placeInterestFacts.interestKey, c.interest)));
        await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'place_interest_facts', entityId: `${r.placeId}:${c.interest}`, action: 'update', beforeValue: { [c.col]: facts[c.col] ?? null }, afterValue: { [c.col]: v } });
      });
    }
    const d = JSON.parse(readFileSync(c.draft, 'utf8'));
    for (const [k, v] of want) if (d[k]) { d[k][c.col] = v; if ('evidence' in d[k]) d[k].evidence = fixEvidence(d[k].evidence, c.label); }
    if (APPLY) writeFileSync(c.draft, JSON.stringify(d, null, 1));
    console.log(`${c.label}: ${want.size} places in the file, ${changed} rows to update.`);
  }
  console.log(APPLY ? 'Saved.' : 'Dry run. Pass --apply to write.');
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
