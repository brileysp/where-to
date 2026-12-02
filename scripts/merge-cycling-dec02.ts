/**
 * Owner, 2 Dec 2026: combine "Cycling - Road & Gravel Biking" and "Mountain Biking" into one Cycling tile, with five chips (Road riding, Gravel biking,
 * Mountain biking, Bike paths & easy rides, Multi-day touring) that open the questions after them. "I approve of the 5 chips and new questions, please go
 * ahead and do the merge."
 *
 * cyclingRoad is kept and becomes "Cycling"; mountainBiking is retired (hidden, its data left in place so the merge can be undone from the backup).
 * Neither had written texts.
 *   1. Scores: each place keeps the higher of the two (cyclingRoad takes Mountain Biking's scoring fields where Mountain Biking peaks higher).
 *   2. Facts: the two old peaks are saved as roadRiding and mtbRiding, and Mountain Biking's columns are copied in (bikeRental and eBikeRental renamed
 *      mtbBikeRental and mtbEBikeRental, evidence as mtbEvidence).
 *   3. Chips: the four old road chips are replaced by the five approved ones.
 *   4. Questions: q1 (challenge) opens with Road riding or Gravel biking; q3 (traffic) with Road riding; q2 (rental, now shared, four answers) with every
 *      chip; q4 (support) with Multi-day touring, its third answer now "Fully self-supported or bikepacking"; q5 (Mountain Biking's riding level) and q6
 *      ("What kind of trails?", new) with Mountain biking. Fit rules come from src/lib/onboarding/question-fit-rules.ts.
 *   5. Admin overrides: cyclingRoad labelled "Cycling", mountainBiking hidden, so the live app matches before the code is merged.
 *
 * Backup first: docs/backups/cycling-merge-before-2026-12-02.json. Dry run by default; --apply writes. Refuses to run twice (q6 exists).
 * Usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=<.env.local> scripts/merge-cycling-dec02.ts [--apply]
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

const KEEP = 'cyclingRoad';
const GONE = 'mountainBiking';
const LABEL = 'Cycling';
const ACTOR = '00000000-0000-0000-0000-000000000000';
const WHO = 'brileysp@gmail.com (approved in chat, 2 Dec 2026)';
const BY = 'merge-cycling-dec02';
const apply = process.argv.includes('--apply');

const KEYED = ['baseScores', 'sliderCaps', 'sliderEvents', 'sliderCurves', 'scoreOverrides', 'signatureTier', 'activityStyleTiers', 'naReasons'] as const;
const LISTS = ['naSliders', 'gatedInterests', 'authoredCurves'] as const;
const RENAME: Record<string, string> = { bikeRental: 'mtbBikeRental', eBikeRental: 'mtbEBikeRental', evidence: 'mtbEvidence', drawSourceChecked: 'mtbSourceChecked', dayLengths: 'mtbDayLengths' };
const peakOf = (m: number[] | undefined) => (m && m.length ? Math.max(...m) : 0);

const CHIPS = [
  { chipKey: 'road-riding', label: 'Road riding', drivers: [{ column: 'roadRiding' }] },
  { chipKey: 'gravel-biking', label: 'Gravel biking', drivers: [{ column: 'gravel' }] },
  { chipKey: 'mountain-biking', label: 'Mountain biking', drivers: [{ column: 'mtbRiding' }] },
  { chipKey: 'bike-paths', label: 'Bike paths & easy rides', drivers: [{ column: 'quietScenic' }] },
  { chipKey: 'multi-day-touring', label: 'Multi-day touring', drivers: [{ column: 'multiDayTouring' }, { column: 'bikepackingRoutes' }] },
];
const ALL = CHIPS.map((c) => c.chipKey);
// q2 was linked to every chip in the first run; on 2 Dec 2026 its links were removed so it is always asked (a question with no links), which keeps
// Cycling in the live quiz for riders who tick no chip. See scripts/cycling-q2-always-dec02.ts.
const LINKS: Record<string, string[]> = { q1: ['road-riding', 'gravel-biking'], q2: ALL, q3: ['road-riding'], q4: ['multi-day-touring'], q5: ['mountain-biking'], q6: ['mountain-biking'] };

(async () => {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set: run with --env-file');
  const rows = await getPrimaryPlaceRows();
  if (rows.length < 150) throw new Error(`only ${rows.length} places read`);
  const facts = await db.select().from(placeInterestFacts).where(inArray(placeInterestFacts.interestKey, [KEEP, GONE]));
  const qs = await db.select().from(interestQuestions).where(inArray(interestQuestions.interestKey, [KEEP, GONE]));
  const qchips = await db.select().from(interestQuestionChips).where(inArray(interestQuestionChips.interestKey, [KEEP, GONE]));
  const chips = await db.select().from(interestChips).where(inArray(interestChips.interestKey, [KEEP, GONE]));
  const meta = await db.select().from(interestMeta).where(inArray(interestMeta.key, [KEEP, GONE]));

  const withText = rows.filter((r) => [KEEP, GONE].some((k) => (r.sliderOverview as Record<string, string>)?.[k]?.trim() || ((r.sliderMonthlyWeather as Record<string, (string | null)[]>)?.[k] ?? []).some(Boolean)));
  if (withText.length) throw new Error(`written text found for ${withText.map((r) => r.id).join(', ')}: stop and ask`);
  if (qs.some((q) => q.interestKey === KEEP && q.questionKey === 'q6')) throw new Error(`${KEEP}.q6 already exists: already merged`);
  const mtbQ1 = qs.find((q) => q.interestKey === GONE && q.questionKey === 'q1');
  if (!mtbQ1) throw new Error('mountainBiking q1 not found');

  // 1. Scores, and the two old peaks for the chips.
  const peaks = new Map<string, { road: number; mtb: number }>();
  const taken: { id: string; name: string; road: number; mtb: number; patch: Record<string, unknown>; before: Record<string, unknown> }[] = [];
  for (const r of rows) {
    const s = scorePlace(r);
    const na = new Set(r.naSliders);
    const road = na.has(KEEP) ? 0 : peakOf(s.monthly[KEEP]);
    const mtb = na.has(GONE) ? 0 : peakOf(s.monthly[GONE]);
    peaks.set(r.id, { road, mtb });
    if (!(mtb > road)) continue;
    const patch: Record<string, unknown> = {}; const before: Record<string, unknown> = {};
    for (const c of KEYED) { const cur = { ...((r[c] as Record<string, unknown>) ?? {}) }; before[c] = r[c]; if (GONE in cur) cur[KEEP] = cur[GONE]; else delete cur[KEEP]; patch[c] = cur; }
    for (const c of LISTS) { const cur = new Set(r[c] as string[]); before[c] = r[c]; if (cur.has(GONE)) cur.add(KEEP); else cur.delete(KEEP); patch[c] = [...cur]; }
    taken.push({ id: r.id, name: r.name, road, mtb, patch, before });
  }
  console.log(`Places: ${rows.length}. Cycling takes Mountain Biking's scores at ${taken.length} (higher there):`);
  for (const p of taken.sort((a, b) => b.mtb - a.mtb)) console.log(`  ${p.name.padEnd(36)} road ${p.road.toFixed(1).padStart(4)}  ->  mountain ${p.mtb.toFixed(1)}`);

  // 2. Facts.
  const keepFacts = new Map(facts.filter((f) => f.interestKey === KEEP).map((f) => [f.placeId, f.facts as Record<string, unknown>]));
  const goneFacts = new Map(facts.filter((f) => f.interestKey === GONE).map((f) => [f.placeId, f.facts as Record<string, unknown>]));
  const newFacts = new Map<string, Record<string, unknown>>();
  for (const r of rows) {
    const p = peaks.get(r.id)!;
    const base = { ...(keepFacts.get(r.id) ?? {}) };
    const g = goneFacts.get(r.id) ?? {};
    for (const [k, v] of Object.entries(g)) {
      const nk = RENAME[k] ?? k;
      if (nk in base && !RENAME[k]) throw new Error(`fact key ${k} in both interests for ${r.id}`);
      base[nk] = v;
    }
    base.roadRiding = Math.round(p.road * 10) / 10;
    base.mtbRiding = Math.round(p.mtb * 10) / 10;
    newFacts.set(r.id, base);
  }
  console.log(`Facts: ${newFacts.size} places get roadRiding and mtbRiding; ${goneFacts.size} have Mountain Biking columns copied in (${[...goneFacts.keys()].filter((id) => !keepFacts.has(id)).length} without a Cycling row yet).`);

  // 3-4. Chips and questions.
  const ruleOf = (q: string) => { const r = QUESTION_FIT_RULES[`${KEEP}.${q}`]; if (!r) throw new Error(`no fit rule ${KEEP}.${q}`); return r; };
  const now = new Date();
  const qUpdates: Record<string, Partial<typeof interestQuestions.$inferInsert>> = {
    q2: { text: 'Bring your own bike or rent?', options: ['Rent a road bike', 'Rent a mountain bike', 'E-bike', 'Bring my own'], maxPicks: 1, fitRule: ruleOf('q2'), note: 'Shared by every cycling chip (merged 2 Dec 2026)' },
    q4: { options: ['Guided with a support van', 'Self-guided with luggage transfer', 'Fully self-supported or bikepacking'], fitRule: ruleOf('q4') },
  };
  const qInserts = [
    { interestKey: KEEP, questionKey: 'q5', sortOrder: 5, text: mtbQ1.text, options: mtbQ1.options, maxPicks: 1, kind: 'limit' as const, columns: [], note: 'From Mountain Biking (merged 2 Dec 2026)', missMessage: PROPOSED_MISS_MESSAGES[`${KEEP}.q5`] ?? mtbQ1.missMessage, fitRule: ruleOf('q5'), approvedBy: WHO, approvedAt: now, updatedBy: BY, updatedAt: now },
    { interestKey: KEEP, questionKey: 'q6', sortOrder: 6, text: 'What kind of trails?', options: ['Easy flow trails', 'Technical singletrack', 'Lift-served bike parks'], maxPicks: 3, kind: 'lean' as const, columns: [], note: 'New when the cycling interests merged (2 Dec 2026)', missMessage: PROPOSED_MISS_MESSAGES[`${KEEP}.q6`] ?? 'Not the trails you want', fitRule: ruleOf('q6'), approvedBy: WHO, approvedAt: now, updatedBy: BY, updatedAt: now },
  ];
  for (const [q, u] of Object.entries(qUpdates)) if (u.options && u.fitRule && u.options.length !== u.fitRule.answers.length) throw new Error(`${q}: options and rule differ`);
  for (const q of qInserts) if (q.options.length !== q.fitRule.answers.length) throw new Error(`${q.questionKey}: options and rule differ`);
  console.log(`Chips: ${chips.filter((c) => c.interestKey === KEEP).map((c) => c.label).join(', ')}  ->  ${CHIPS.map((c) => c.label).join(', ')}`);
  for (const [q, cs] of Object.entries(LINKS)) console.log(`  ${q} opens with: ${cs.join(', ')}`);
  console.log(`Overrides: ${KEEP} label "${LABEL}", ${GONE} hidden.`);

  if (!apply) { console.log('\nDry run: nothing written. Add --apply to write.'); process.exit(0); }

  const backupPath = join(__dirname, '..', 'docs', 'backups', 'cycling-merge-before-2026-12-02.json');
  writeFileSync(backupPath, JSON.stringify({ note: 'Before merging mountainBiking into cyclingRoad (scripts/merge-cycling-dec02.ts).', places: rows.map((r) => ({ id: r.id, ...Object.fromEntries([...KEYED].map((c) => [c, { [KEEP]: (r[c] as Record<string, unknown>)?.[KEEP] ?? null, [GONE]: (r[c] as Record<string, unknown>)?.[GONE] ?? null }])), ...Object.fromEntries([...LISTS].map((c) => [c, (r[c] as string[]).filter((k) => k === KEEP || k === GONE)])) })), facts, questions: qs, questionChips: qchips, chips, interestMeta: meta }, null, 1));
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
    for (const [q, u] of Object.entries(qUpdates)) await tx.update(interestQuestions).set({ ...u, updatedBy: BY, updatedAt: now }).where(and(eq(interestQuestions.interestKey, KEEP), eq(interestQuestions.questionKey, q)));
    for (const q of qInserts) await tx.insert(interestQuestions).values(q);
    for (const [q, cs] of Object.entries(LINKS)) for (const c of cs) await tx.insert(interestQuestionChips).values({ interestKey: KEEP, questionKey: q, chipKey: c, suggested: false, createdBy: BY });
    for (const [key, set] of [[KEEP, { label: LABEL }], [GONE, { hidden: true }]] as const) await tx.insert(interestMeta).values({ key, ...set }).onConflictDoUpdate({ target: interestMeta.key, set });
    await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'interest_meta', entityId: `${KEEP},${GONE}`, action: 'update', beforeValue: { meta, chips, questionChips: qchips }, afterValue: { [KEEP]: { label: LABEL, chips: CHIPS, links: LINKS }, [GONE]: { hidden: true } } });
  });
  console.log('Applied.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
