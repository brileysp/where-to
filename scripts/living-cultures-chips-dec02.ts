/**
 * Owner, 2 Dec 2026: Living Cultures & Crafts gets four chips, in this order: "1.Artisan workshops 2.Craft markets 3.indigenous led tours
 * 4.village stays & home stays". The chips open the questions after them, the same way as Cycling.
 *
 *   Chips: Artisan workshops (reads craftWorkshops), Craft markets (craftSettings includes markets), Indigenous-led tours (indigenousLed, kept),
 *          Village stays & homestays (communityHomestay; the old Homestays chip renamed). The draft "Living traditions and ceremonies" chip, which had
 *          no data behind it, is removed.
 *   Questions: q1 (depth of exchange) and q3 (how far) stay always asked; q2 (how basic a stay) opens with Village stays & homestays; q4 (watch or make)
 *          with Artisan workshops; q5, new here, is Traditional Arts & Crafts' "Will you buy to take home?", opened by Craft markets.
 * The craft fact columns were already copied in when the two interests merged (30 Nov 2026), so no place data changes.
 *
 * Backup first: docs/backups/living-cultures-chips-before-2026-12-02.json. Dry run by default; --apply writes. Refuses to run twice (q5 exists).
 * Usage: npx tsx --env-file=<.env.local> scripts/living-cultures-chips-dec02.ts [--apply]
 */
import { writeFileSync } from 'fs';
import { join } from 'path';
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, interestChips, interestQuestionChips, interestQuestions } from '../src/lib/db/schema';
import { QUESTION_FIT_RULES } from '../src/lib/onboarding/question-fit-rules';

const KEY = 'indigenousCultures';
const FROM = 'traditionalCrafts';
const ACTOR = '00000000-0000-0000-0000-000000000000';
const WHO = 'brileysp@gmail.com (approved in chat, 2 Dec 2026)';
const BY = 'living-cultures-chips-dec02';
const apply = process.argv.includes('--apply');

const CHIPS = [
  { chipKey: 'artisan-workshops', label: 'Artisan workshops', drivers: [{ column: 'craftWorkshops' }] },
  { chipKey: 'craft-markets', label: 'Craft markets', drivers: [{ column: 'craftSettings', option: 'markets' }] },
  { chipKey: 'indigenous-led-tours', label: 'Indigenous-led tours', drivers: [{ column: 'indigenousLed' }] },
  { chipKey: 'village-stays', label: 'Village stays & homestays', drivers: [{ column: 'communityHomestay' }] },
];
const LINKS: Record<string, string[]> = { q2: ['village-stays'], q4: ['artisan-workshops'], q5: ['craft-markets'] };

(async () => {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set: run with --env-file');
  const qs = await db.select().from(interestQuestions).where(eq(interestQuestions.interestKey, KEY));
  const chips = await db.select().from(interestChips).where(eq(interestChips.interestKey, KEY));
  const qchips = await db.select().from(interestQuestionChips).where(eq(interestQuestionChips.interestKey, KEY));
  if (qs.some((q) => q.questionKey === 'q5')) throw new Error(`${KEY}.q5 already exists: already done`);
  const [buy] = await db.select().from(interestQuestions).where(and(eq(interestQuestions.interestKey, FROM), eq(interestQuestions.questionKey, 'q3')));
  if (!buy) throw new Error(`${FROM}.q3 not found`);
  const rule = QUESTION_FIT_RULES[`${KEY}.q5`];
  if (!rule || rule.answers.length !== buy.options.length) throw new Error('q5 rule missing or does not match its answers');
  for (const q of Object.keys(LINKS)) if (q !== 'q5' && !qs.some((x) => x.questionKey === q)) throw new Error(`${KEY}.${q} not found`);

  console.log(`Chips: ${chips.map((c) => c.label).join(', ')}  ->  ${CHIPS.map((c) => c.label).join(', ')}`);
  console.log(`Questions: q5 "${buy.text}" (${buy.options.join(' / ')}) copied from ${FROM}.`);
  for (const q of ['q1', 'q2', 'q3', 'q4', 'q5']) console.log(`  ${q} ${LINKS[q] ? 'opens with ' + LINKS[q].join(', ') : 'always asked'}`);
  if (!apply) { console.log('\nDry run: nothing written. Add --apply to write.'); process.exit(0); }

  const backupPath = join(__dirname, '..', 'docs', 'backups', 'living-cultures-chips-before-2026-12-02.json');
  writeFileSync(backupPath, JSON.stringify({ note: 'Before the four Living Cultures chips (scripts/living-cultures-chips-dec02.ts).', chips, questions: qs, questionChips: qchips }, null, 1));
  console.log(`Backup written: ${backupPath}`);
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.delete(interestQuestionChips).where(eq(interestQuestionChips.interestKey, KEY));
    await tx.delete(interestChips).where(eq(interestChips.interestKey, KEY));
    for (const [i, c] of CHIPS.entries()) await tx.insert(interestChips).values({ interestKey: KEY, chipKey: c.chipKey, label: c.label, sortOrder: i + 1, status: 'live', drivers: c.drivers as never, approvedBy: WHO, approvedAt: now, updatedBy: BY, updatedAt: now });
    await tx.insert(interestQuestions).values({ interestKey: KEY, questionKey: 'q5', sortOrder: 5, text: buy.text, options: buy.options, maxPicks: buy.maxPicks, kind: buy.kind, columns: [], note: 'From Traditional Arts & Crafts, opened by Craft markets (2 Dec 2026)', missMessage: buy.missMessage, fitRule: rule, approvedBy: WHO, approvedAt: now, updatedBy: BY, updatedAt: now });
    for (const [q, cs] of Object.entries(LINKS)) for (const c of cs) await tx.insert(interestQuestionChips).values({ interestKey: KEY, questionKey: q, chipKey: c, suggested: false, createdBy: BY });
    await tx.insert(adminAuditLog).values({ actorId: ACTOR, entityType: 'interest_meta', entityId: KEY, action: 'update', beforeValue: { chips, questionChips: qchips }, afterValue: { chips: CHIPS, links: LINKS, addedQuestion: 'q5' } });
  });
  console.log('Applied.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
