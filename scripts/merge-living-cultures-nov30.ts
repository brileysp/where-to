/**
 * Owner, 30 Nov 2026: "combine the 2 indigenous/arts and crafts into 1 interest as you suggest", and "change the name of yoga to just yoga".
 *
 * Indigenous Cultures (key indigenousCultures) is kept and becomes "Living Cultures & Crafts"; Traditional Arts & Crafts (key traditionalCrafts) is retired
 * (hidden, its data left in place so the merge can be undone from the backup). Neither had written texts.
 *
 *   1. Scores: for each place, the kept interest takes Crafts' scoring fields (base, events, curve, caps, tiers, N/A status) wherever Crafts peaks higher
 *      than Indigenous Cultures, so the merged score is the higher of the two for each place.
 *   2. Facts: each place's Crafts facts are copied into its Indigenous Cultures facts row (no key overlaps), so the moved question can read them.
 *   3. Questions: Crafts' "Watch, or make?" becomes the kept interest's fourth question (same wording, options, fit rule and approval).
 *   4. Admin overrides: kept interest renamed, Crafts hidden, yoga renamed "Yoga", so the live app is consistent even before the code is merged.
 *
 * Backup first: docs/backups/living-cultures-merge-before-2026-11-30.json. Dry run by default; --apply writes.
 * Usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/merge-living-cultures-nov30.ts [--apply]
 * Applied on 30 Nov 2026 (it refuses to run twice: question 4 already exists).
 */
import { writeFileSync } from 'fs';
import { join } from 'path';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, interestChips, interestMeta, interestQuestionChips, interestQuestions, placeInterestFacts, places } from '../src/lib/db/schema';
import { scorePlace } from '../src/lib/db/queries/places';
import { getPrimaryPlaceRows } from '../src/lib/db/queries/primary-place-rows';
import { auditDiff } from '../src/lib/admin/audit-diff';

const KEEP = 'indigenousCultures';
const GONE = 'traditionalCrafts';
const KEEP_LABEL = 'Living Cultures & Crafts';
const YOGA = 'yogaRetreats';
const YOGA_LABEL = 'Yoga';
const MOVE_Q = 'q1'; // Crafts: "Watch, or make?"
const NEW_Q = 'q4';
const ACTOR = '00000000-0000-0000-0000-000000000000';
const apply = process.argv.includes('--apply');

/** Place columns keyed by interest. */
const KEYED = ['baseScores', 'sliderCaps', 'sliderEvents', 'sliderCurves', 'scoreOverrides', 'signatureTier', 'activityStyleTiers', 'naReasons'] as const;
/** Place columns that are lists of interest keys. */
const LISTS = ['naSliders', 'gatedInterests', 'authoredCurves'] as const;

const peakOf = (m: number[] | undefined) => (m && m.length ? Math.max(...m) : 0);

(async () => {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set: run with --env-file=.env.local');
  // The cached rows (re-checked against the database), not a full read of the table.
  const rows = await getPrimaryPlaceRows();
  if (rows.length < 150) throw new Error(`only ${rows.length} places read`);
  const facts = await db.select().from(placeInterestFacts).where(inArray(placeInterestFacts.interestKey, [KEEP, GONE]));
  const qs = await db.select().from(interestQuestions).where(inArray(interestQuestions.interestKey, [KEEP, GONE]));
  const qchips = await db.select().from(interestQuestionChips).where(inArray(interestQuestionChips.interestKey, [KEEP, GONE]));
  const chips = await db.select().from(interestChips).where(inArray(interestChips.interestKey, [KEEP, GONE]));
  const meta = await db.select().from(interestMeta).where(inArray(interestMeta.key, [KEEP, GONE, YOGA]));

  // Texts would need rewriting, not copying: stop if either interest has any.
  const withText = rows.filter((r) => [KEEP, GONE].some((k) => (r.sliderOverview as Record<string, string>)?.[k]?.trim() || ((r.sliderMonthlyWeather as Record<string, (string | null)[]>)?.[k] ?? []).some(Boolean)));
  if (withText.length) throw new Error(`written text found for ${withText.map((r) => r.id).join(', ')}: stop and ask`);
  if (qchips.some((c) => c.interestKey === GONE && c.questionKey === MOVE_Q)) throw new Error('the moved question is opened by chips: handle them first');
  if (qs.some((q) => q.interestKey === KEEP && q.questionKey === NEW_Q)) throw new Error(`${KEEP}.${NEW_Q} already exists`);

  const backupPath = join(__dirname, '..', 'docs', 'backups', 'living-cultures-merge-before-2026-11-30.json');
  const backup = {
    note: 'Before merging traditionalCrafts into indigenousCultures and renaming yoga (scripts/merge-living-cultures-nov30.ts).',
    places: rows.map((r) => ({ id: r.id, ...Object.fromEntries([...KEYED].map((c) => [c, { [KEEP]: (r[c] as Record<string, unknown>)?.[KEEP] ?? null, [GONE]: (r[c] as Record<string, unknown>)?.[GONE] ?? null }])), ...Object.fromEntries([...LISTS].map((c) => [c, (r[c] as string[]).filter((k) => k === KEEP || k === GONE)])) })),
    facts, questions: qs, questionChips: qchips, chips, interestMeta: meta,
  };

  // 1. Scores.
  const plan: { id: string; name: string; keep: number; gone: number; take: boolean; patch: Record<string, unknown>; before: Record<string, unknown> }[] = [];
  for (const r of rows) {
    const s = scorePlace(r);
    const na = new Set(r.naSliders);
    const keepPeak = na.has(KEEP) ? 0 : peakOf(s.monthly[KEEP]);
    const gonePeak = na.has(GONE) ? 0 : peakOf(s.monthly[GONE]);
    const take = gonePeak > keepPeak;
    if (!take) { plan.push({ id: r.id, name: r.name, keep: keepPeak, gone: gonePeak, take, patch: {}, before: {} }); continue; }
    const patch: Record<string, unknown> = {};
    const before: Record<string, unknown> = {};
    for (const c of KEYED) {
      const cur = { ...((r[c] as Record<string, unknown>) ?? {}) };
      before[c] = r[c];
      if (GONE in cur) cur[KEEP] = cur[GONE];
      else delete cur[KEEP];
      patch[c] = cur;
    }
    for (const c of LISTS) {
      const cur = new Set(r[c] as string[]);
      before[c] = r[c];
      if (cur.has(GONE)) cur.add(KEEP);
      else cur.delete(KEEP);
      patch[c] = [...cur];
    }
    plan.push({ id: r.id, name: r.name, keep: keepPeak, gone: gonePeak, take, patch, before });
  }
  const taken = plan.filter((p) => p.take);
  console.log(`Places: ${rows.length}. The merged interest takes Crafts' scores at ${taken.length}:`);
  for (const p of taken.sort((a, b) => b.gone - a.gone)) console.log(`  ${p.name.padEnd(34)} Indigenous ${p.keep.toFixed(1).padStart(4)}  ->  Crafts ${p.gone.toFixed(1)}`);

  // 2. Facts.
  const goneFacts = facts.filter((f) => f.interestKey === GONE);
  const keepFacts = new Map(facts.filter((f) => f.interestKey === KEEP).map((f) => [f.placeId, f]));
  for (const f of goneFacts) {
    const k = keepFacts.get(f.placeId);
    const clash = k ? Object.keys(f.facts).filter((x) => x in k.facts) : [];
    if (clash.length) throw new Error(`fact keys in both interests for ${f.placeId}: ${clash.join(', ')}`);
  }
  console.log(`Facts: ${goneFacts.length} places have Crafts facts to copy (${goneFacts.filter((f) => keepFacts.has(f.placeId)).length} into an existing row).`);

  // 3. Question.
  const moved = qs.find((q) => q.interestKey === GONE && q.questionKey === MOVE_Q);
  if (!moved) throw new Error('Crafts q1 not found');
  const keepMaxSort = Math.max(0, ...qs.filter((q) => q.interestKey === KEEP).map((q) => q.sortOrder));
  console.log(`Question: "${moved.text}" becomes ${KEEP}.${NEW_Q} (sort ${keepMaxSort + 1}).`);
  console.log(`Overrides: ${KEEP} label "${KEEP_LABEL}", ${GONE} hidden, ${YOGA} label "${YOGA_LABEL}".`);

  if (!apply) { console.log('\nDry run: nothing written. Add --apply to write.'); process.exit(0); }

  writeFileSync(backupPath, JSON.stringify(backup, null, 1));
  console.log(`Backup written: ${backupPath}`);
  await db.transaction(async (tx) => {
    for (const p of taken) {
      await tx.update(places).set({ ...(p.patch as Partial<typeof places.$inferInsert>), updatedAt: new Date() }).where(eq(places.id, p.id));
      const d = auditDiff(p.before, p.patch);
      if (d) await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'destination', entityId: p.id, action: 'update', beforeValue: d.before, afterValue: d.after });
    }
    for (const f of goneFacts) {
      const k = keepFacts.get(f.placeId);
      if (k) await tx.update(placeInterestFacts).set({ facts: { ...k.facts, ...f.facts }, updatedAt: new Date() }).where(and(eq(placeInterestFacts.placeId, f.placeId), eq(placeInterestFacts.interestKey, KEEP)));
      else await tx.insert(placeInterestFacts).values({ placeId: f.placeId, interestKey: KEEP, facts: f.facts });
    }
    const { interestKey: _k, questionKey: _q, sortOrder: _s, updatedAt: _u, ...rest } = moved;
    await tx.insert(interestQuestions).values({ ...rest, interestKey: KEEP, questionKey: NEW_Q, sortOrder: keepMaxSort + 1, updatedBy: 'merge-living-cultures-nov30', updatedAt: new Date() });
    for (const [key, set] of [[KEEP, { label: KEEP_LABEL }], [GONE, { hidden: true }], [YOGA, { label: YOGA_LABEL }]] as const) {
      await tx.insert(interestMeta).values({ key, ...set }).onConflictDoUpdate({ target: interestMeta.key, set });
    }
    await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'interest_meta', entityId: `${KEEP},${GONE},${YOGA}`, action: 'update', beforeValue: meta, afterValue: { [KEEP]: { label: KEEP_LABEL }, [GONE]: { hidden: true }, [YOGA]: { label: YOGA_LABEL } } });
  });
  console.log('Applied.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
