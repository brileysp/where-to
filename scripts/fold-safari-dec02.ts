/**
 * Owner, 2 Dec 2026: fold Safari into Wildlife Viewing. "name stays wildlife. chips: safari, primates, predators, birds, reptiles & amphibians,
 * marine life. do a final analysis of what questions make sense given these chips, and do the merge."
 *
 * wildlifeViewing is kept (name unchanged); safari is retired (hidden, its data and texts left in place so this can be undone from the backup).
 *   1. Scores: each place keeps the higher of the two (Wildlife takes Safari's scoring fields where Safari peaks higher: Kruger & Sabi Sands,
 *      Okavango Delta). Wildlife's own texts stay; Safari's 17 sets of texts are kept on the hidden interest.
 *   2. Facts: Safari's columns are copied onto Wildlife for its 17 places (five renamed, see SAFARI_RENAMED in config.ts), and every place gets
 *      safariScore, the old Safari peak (0 where Safari was N/A), which feeds the Safari chip.
 *   3. Chips: Safari, Primates, Predators, Birds, Reptiles & amphibians, Marine life.
 *   4. Questions: q1 (ways to watch), q2 (rare or abundant), q3 (spectacle or close encounters) stay always asked; q4 (which animal), q5 (fewer
 *      vehicles) and q6 (reaching camp) come from Safari's q1, q2 and q4 and open with the Safari chip. Safari's night-drives question is not carried.
 *   5. Admin overrides: safari hidden, so the live app matches before the code is merged.
 * Backup first: docs/backups/safari-fold-before-2026-12-02.json. Dry run by default; --apply writes. Refuses to run twice (q6 exists).
 * Usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=<.env.local> scripts/fold-safari-dec02.ts [--apply]
 */
import { writeFileSync } from 'fs';
import { join } from 'path';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, interestChips, interestMeta, interestQuestionChips, interestQuestions, placeInterestFacts, places } from '../src/lib/db/schema';
import { scorePlace } from '../src/lib/db/queries/places';
import { getPrimaryPlaceRows } from '../src/lib/db/queries/primary-place-rows';
import { auditDiff } from '../src/lib/admin/audit-diff';
import { QUESTION_FIT_RULES, PROPOSED_MISS_MESSAGES } from '../src/lib/onboarding/question-fit-rules';
import { SAFARI_RENAMED } from '../src/lib/admin/interest-pages/config';

const KEEP = 'wildlifeViewing';
const GONE = 'safari';
const ACTOR = '00000000-0000-0000-0000-000000000000';
const WHO = 'owner (approved in chat, 2 Dec 2026)';
const BY = 'fold-safari-dec02';
const apply = process.argv.includes('--apply');
const KEYED = ['baseScores', 'sliderCaps', 'sliderEvents', 'sliderCurves', 'scoreOverrides', 'signatureTier', 'activityStyleTiers', 'naReasons'] as const;
const LISTS = ['naSliders', 'gatedInterests', 'authoredCurves'] as const;
const peakOf = (m: number[] | undefined) => (m && m.length ? Math.max(...m) : 0);

const CHIPS = [
  { chipKey: 'safari', label: 'Safari', drivers: [{ column: 'safariScore' }] },
  { chipKey: 'primates', label: 'Primates', drivers: [{ column: 'primates' }] },
  { chipKey: 'predators', label: 'Predators', drivers: [{ column: 'predators' }] },
  { chipKey: 'birds', label: 'Birds', drivers: [{ column: 'birds' }] },
  { chipKey: 'reptiles-and-amphibians', label: 'Reptiles & amphibians', drivers: [{ column: 'herps' }] },
  { chipKey: 'marine-life', label: 'Marine life', drivers: [{ column: 'marineLife' }] },
];
const LINKS: Record<string, string[]> = { q4: ['safari'], q5: ['safari'], q6: ['safari'] };
const FROM: Record<string, string> = { q4: 'q1', q5: 'q2', q6: 'q4' };

(async () => {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set: run with --env-file');
  const rows = await getPrimaryPlaceRows();
  if (rows.length < 150) throw new Error(`only ${rows.length} places read`);
  const facts = await db.select().from(placeInterestFacts).where(inArray(placeInterestFacts.interestKey, [KEEP, GONE]));
  const qs = await db.select().from(interestQuestions).where(inArray(interestQuestions.interestKey, [KEEP, GONE]));
  const qchips = await db.select().from(interestQuestionChips).where(inArray(interestQuestionChips.interestKey, [KEEP, GONE]));
  const chips = await db.select().from(interestChips).where(inArray(interestChips.interestKey, [KEEP, GONE]));
  const meta = await db.select().from(interestMeta).where(inArray(interestMeta.key, [KEEP, GONE]));
  if (qs.some((q) => q.interestKey === KEEP && q.questionKey === 'q6')) throw new Error(`${KEEP}.q6 already exists: already folded`);

  // 1. Scores, and the old Safari peak for the chip.
  const safariPeak = new Map<string, number>();
  const taken: { id: string; name: string; w: number; s: number; patch: Record<string, unknown>; before: Record<string, unknown> }[] = [];
  for (const r of rows) {
    const sc = scorePlace(r);
    const na = new Set(r.naSliders);
    const w = na.has(KEEP) ? 0 : peakOf(sc.monthly[KEEP]);
    const s = na.has(GONE) ? 0 : peakOf(sc.monthly[GONE]);
    safariPeak.set(r.id, Math.round(s * 10) / 10);
    if (!(s > w)) continue;
    const patch: Record<string, unknown> = {}; const before: Record<string, unknown> = {};
    for (const c of KEYED) { const cur = { ...((r[c] as Record<string, unknown>) ?? {}) }; before[c] = r[c]; if (GONE in cur) cur[KEEP] = cur[GONE]; else delete cur[KEEP]; patch[c] = cur; }
    for (const c of LISTS) { const cur = new Set(r[c] as string[]); before[c] = r[c]; if (cur.has(GONE)) cur.add(KEEP); else cur.delete(KEEP); patch[c] = [...cur]; }
    taken.push({ id: r.id, name: r.name, w, s, patch, before });
  }
  console.log(`Places: ${rows.length}. Wildlife takes Safari's scores at ${taken.length}:`);
  for (const p of taken) console.log(`  ${p.name.padEnd(30)} wildlife ${p.w.toFixed(1)} -> safari ${p.s.toFixed(1)}`);

  // 2. Facts.
  const keepFacts = new Map(facts.filter((f) => f.interestKey === KEEP).map((f) => [f.placeId, f.facts as Record<string, unknown>]));
  const goneFacts = new Map(facts.filter((f) => f.interestKey === GONE).map((f) => [f.placeId, f.facts as Record<string, unknown>]));
  const newFacts = new Map<string, Record<string, unknown>>();
  for (const r of rows) {
    const base = { ...(keepFacts.get(r.id) ?? {}) };
    for (const [k, v] of Object.entries(goneFacts.get(r.id) ?? {})) {
      const nk = SAFARI_RENAMED[k] ?? k;
      if (nk in base && !SAFARI_RENAMED[k]) throw new Error(`fact key ${k} in both interests for ${r.id}`);
      base[nk] = v;
    }
    base.safariScore = safariPeak.get(r.id) ?? 0;
    newFacts.set(r.id, base);
  }
  console.log(`Facts: ${newFacts.size} places get safariScore; ${goneFacts.size} have Safari's columns copied in.`);

  // 3-4. Chips and questions.
  const now = new Date();
  const qInserts = Object.entries(FROM).map(([to, from], i) => {
    const src = qs.find((q) => q.interestKey === GONE && q.questionKey === from);
    if (!src) throw new Error(`safari ${from} not found`);
    const rule = QUESTION_FIT_RULES[`${KEEP}.${to}`]; if (!rule) throw new Error(`no fit rule ${KEEP}.${to}`);
    if (rule.answers.length !== src.options.length) throw new Error(`${to}: options and rule differ`);
    return { interestKey: KEEP, questionKey: to, sortOrder: 4 + i, text: src.text, options: src.options, maxPicks: src.maxPicks, kind: src.kind, columns: [], note: `From Safari ${from}, opened by the Safari chip (folded 2 Dec 2026)`, missMessage: PROPOSED_MISS_MESSAGES[`${KEEP}.${to}`] ?? src.missMessage, fitRule: rule, approvedBy: WHO, approvedAt: now, updatedBy: BY, updatedAt: now };
  });
  console.log(`Chips: ${chips.filter((c) => c.interestKey === KEEP).map((c) => c.label).join(', ')}  ->  ${CHIPS.map((c) => c.label).join(', ')}`);
  for (const q of qInserts) console.log(`  ${q.questionKey} "${q.text}" opens with: Safari`);
  console.log(`Overrides: ${GONE} hidden.`);
  if (!apply) { console.log('\nDry run: nothing written. Add --apply to write.'); process.exit(0); }

  const backupPath = join(__dirname, '..', 'docs', 'backups', 'safari-fold-before-2026-12-02.json');
  writeFileSync(backupPath, JSON.stringify({ note: 'Before folding safari into wildlifeViewing (scripts/fold-safari-dec02.ts).', places: taken.map((p) => ({ id: p.id, before: p.before })), facts, questions: qs, questionChips: qchips, chips, interestMeta: meta }, null, 1));
  console.log(`Backup written: ${backupPath}`);
  await db.transaction(async (tx) => {
    for (const p of taken) {
      await tx.update(places).set({ ...(p.patch as Partial<typeof places.$inferInsert>), updatedAt: new Date() }).where(eq(places.id, p.id));
      const d = auditDiff(p.before, p.patch);
      if (d) await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'destination', entityId: p.id, action: 'update', beforeValue: d.before, afterValue: d.after });
    }
    for (const [id, f] of newFacts) {
      if (keepFacts.has(id)) await tx.update(placeInterestFacts).set({ facts: f as never, updatedAt: new Date() }).where(and(eq(placeInterestFacts.placeId, id), eq(placeInterestFacts.interestKey, KEEP)));
      else await tx.insert(placeInterestFacts).values({ placeId: id, interestKey: KEEP, facts: f as never });
    }
    await tx.delete(interestQuestionChips).where(eq(interestQuestionChips.interestKey, KEEP));
    await tx.delete(interestChips).where(eq(interestChips.interestKey, KEEP));
    for (const [i, c] of CHIPS.entries()) await tx.insert(interestChips).values({ interestKey: KEEP, chipKey: c.chipKey, label: c.label, sortOrder: i + 1, status: 'live', drivers: c.drivers as never, approvedBy: WHO, approvedAt: now, updatedBy: BY, updatedAt: now });
    for (const q of qInserts) await tx.insert(interestQuestions).values(q);
    for (const [q, cs] of Object.entries(LINKS)) for (const c of cs) await tx.insert(interestQuestionChips).values({ interestKey: KEEP, questionKey: q, chipKey: c, suggested: false, createdBy: BY });
    await tx.insert(interestMeta).values({ key: GONE, hidden: true }).onConflictDoUpdate({ target: interestMeta.key, set: { hidden: true } });
    await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'interest_meta', entityId: `${KEEP},${GONE}`, action: 'update', beforeValue: { meta, chips, questionChips: qchips }, afterValue: { [KEEP]: { chips: CHIPS, links: LINKS }, [GONE]: { hidden: true } } });
  });
  console.log('Applied.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
