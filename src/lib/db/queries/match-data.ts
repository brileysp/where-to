import { eq, inArray, isNotNull, sql } from 'drizzle-orm';
import { db } from '../client';
import { interestChips, interestQuestionChips, interestQuestions, placeInterestFacts, places } from '../schema';
import { factDefsFor } from '@/lib/admin/interest-pages/config';
import { chipIsYesNo, HARD_MISS_CHIPS, MONTHLY_CHIP_SOURCES } from '@/lib/admin/interest-pages/chips';
import { getListScoredPlaces } from './places';
import { isSliderNA } from '@/lib/scoring/destinations';
import { buildPlaceFits, type PlaceMatchFits } from '@/lib/scoring/matchTable';
import { lowerOnFor } from '@/lib/scoring/answerLowers';
import type { MatchChipDef, MatchQuestionDef } from '@/lib/scoring/interestMatch';
import type { MatchSetups } from '@/lib/onboarding/live-types';

/**
 * What the new onboarding asks and how places answer it (docs/matching-model.md). Only what the owner approved is ever read: approved chips (live, or still waiting on data) and approved questions. Proposed links are ignored.
 */

export type { OnboardingQuestion, InterestMatchSetup, MatchSetups } from '@/lib/onboarding/live-types';

async function loadRows() {
  const [chipRows, questionRows, linkRows] = await Promise.all([
    db.select().from(interestChips).where(isNotNull(interestChips.approvedAt)),
    db.select().from(interestQuestions),
    db.select().from(interestQuestionChips).where(eq(interestQuestionChips.suggested, false)),
  ]);
  return { chipRows, questionRows, linkRows };
}

/** What the match needs to know about a chip besides its label: its role, whether it is yes-or-no, and what a "no" counts as when that differs. */
function chipMeta(key: string, c: { chipKey: string; role: 'bonus' | 'defines'; drivers: Parameters<typeof chipIsYesNo>[0] }) {
  const yesNo = chipIsYesNo(c.drivers, factDefsFor(key));
  const missLevel = HARD_MISS_CHIPS[`${key}/${c.chipKey}`];
  return { role: c.role, ...(yesNo ? { yesNo } : {}), ...(missLevel !== undefined ? { missLevel } : {}) };
}

/** Interests that have at least one approved question or approved chip, each with its live chips and those questions. A question not yet tied to place data is still asked; it just changes nothing (`mapped` says which). */
export async function getMatchSetups(): Promise<MatchSetups> {
  const { chipRows, questionRows, linkRows } = await loadRows();
  const out: MatchSetups = {};
  const askable = questionRows.filter((q) => !!q.approvedAt && q.options.length > 0);
  for (const key of [...new Set([...askable.map((q) => q.interestKey), ...chipRows.map((c) => c.interestKey)])]) {
    const chips = chipRows.filter((c) => c.interestKey === key).sort((a, b) => a.sortOrder - b.sortOrder);
    const questions = askable
      .filter((q) => q.interestKey === key)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((q) => ({
        key: q.questionKey,
        text: q.text,
        options: q.options,
        maxPicks: q.maxPicks,
        kind: q.kind,
        whenChips: linkRows.filter((l) => l.interestKey === key && l.questionKey === q.questionKey).map((l) => l.chipKey).sort(),
        order: q.sortOrder,
        mapped: !!q.fitRule,
        missMessage: q.missMessage,
      }));
    out[key] = {
      content: { chips: chips.map((c) => ({ key: c.chipKey, label: c.label, live: true, ...chipMeta(key, c) })), questions: questions.map((q) => ({ key: q.key, kind: q.kind, whenChips: q.whenChips, missMessage: q.missMessage, lowerOn: lowerOnFor(key, q.key) })) },
      questions: questions.map(({ missMessage: _m, ...rest }) => rest),
    };
  }
  return out;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export type MatchFits = Record<string, Record<string, PlaceMatchFits>>;

/**
 * 13 Dec 2026 (Supabase egress over quota): this used to download all 6,468 interest facts (about 4-10 MB) whenever a traveler picked an interest, and threw
 * the copy away after a minute, so it was one of the biggest database reads. Now it reads only the interests asked for, and keeps each one until something it
 * depends on changes: once a minute at most it asks the database for a fingerprint per interest (see matchStamps), a few KB, and rebuilds only the
 * interests whose fingerprint moved.
 */
const cache = new Map<string, { stamp: string; value: Record<string, PlaceMatchFits> }>();
let stamps: { at: number; byKey: Map<string, string> } | null = null;
const STAMP_CHECK_MS = 60_000;

/**
 * One short string per interest that changes whenever anything its fits are built from changes: a fingerprint (md5) of every row of that
 * interest's facts, chips, questions and question links, worked out inside the database so only the fingerprints travel (a few KB). It
 * reads contents, not "last changed" times, because many scripts write facts without touching updated_at. Plus the latest place change.
 */
export async function matchStamps(): Promise<Map<string, string>> {
  const r = (await db.execute(sql`
    with k as (
      select interest_key, md5(string_agg(t::text, '|' order by t::text)) as h from place_interest_facts t group by 1
      union all select interest_key, md5(string_agg(t::text, '|' order by t::text)) from interest_chips t group by 1
      union all select interest_key, md5(string_agg(t::text, '|' order by t::text)) from interest_questions t group by 1
      union all select interest_key, md5(string_agg(t::text, '|' order by t::text)) from interest_question_chips t group by 1
    )
    select interest_key, string_agg(h, ',' order by h) || '|' || (select coalesce(max(updated_at)::text, '') from places) as stamp from k group by 1`)) as unknown as { rows?: Array<{ interest_key: string; stamp: string }> };
  const rows = r.rows ?? (r as unknown as Array<{ interest_key: string; stamp: string }>);
  return new Map(rows.map((x) => [x.interest_key, x.stamp]));
}

async function currentStamps(): Promise<Map<string, string>> {
  if (!stamps || Date.now() - stamps.at > STAMP_CHECK_MS) stamps = { at: Date.now(), byKey: await matchStamps() };
  return stamps.byKey;
}

/** For tests and admin writes: forget everything so the next call rebuilds. */
export function clearMatchFitsCache(): void {
  cache.clear();
  stamps = null;
}

/** For each asked interest, place id to how the place does for every chip and answer option. A place with no facts on file has no entry (a pass). */
export async function getMatchFits(interestKeys: string[]): Promise<MatchFits> {
  const wanted = [...new Set(interestKeys)];
  const now = await currentStamps();
  const stampOf = (k: string) => now.get(k) ?? '';
  const missing = wanted.filter((k) => cache.get(k)?.stamp !== stampOf(k));
  if (missing.length) {
    const { chipRows, questionRows, linkRows } = await loadRows();
    const [factRows, scored] = await Promise.all([db.select().from(placeInterestFacts).where(inArray(placeInterestFacts.interestKey, missing)), getListScoredPlaces()]);
    const byId = new Map(scored.map((d) => [d.id, d]));
    // The place's best month for the interest: a defining chip scales the curve so this peak lands on the chip's rating. N/A = 0 (chips change nothing).
    const peakOf = (placeId: string, key: string) => { const d = byId.get(placeId); const m = d?.monthly[key]; return !d || !m || isSliderNA(d, key) ? null : Math.max(...m); };
    const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    const toKeys = (xs: number[]) => xs.filter((m) => m >= 1 && m <= 12).map((m) => MONTH_KEYS[m - 1]);
    const placeMonths = wanted.includes('sunbathing') ? new Map((await db.select({ id: places.id, dry: places.dryMonths, wet: places.wetMonths }).from(places)).map((p) => [p.id, { dryMonths: toKeys(p.dry), wetMonths: toKeys(p.wet) }])) : new Map<string, { dryMonths: string[]; wetMonths: string[] }>();
    for (const key of missing) {
      const defs = factDefsFor(key);
      const chips: MatchChipDef[] = chipRows.filter((c) => c.interestKey === key).map((c) => ({ key: c.chipKey, label: c.label, live: true, drivers: c.drivers, ...chipMeta(key, c) }));
      const questions: MatchQuestionDef[] = questionRows
        .filter((q) => q.interestKey === key)
        .map((q) => ({ key: q.questionKey, kind: q.kind, whenChips: linkRows.filter((l) => l.interestKey === key && l.questionKey === q.questionKey).map((l) => l.chipKey), fitRule: q.fitRule ?? null, missMessage: q.missMessage, approved: !!q.approvedAt, lowerOn: lowerOnFor(key, q.questionKey) }));
      const perPlace: Record<string, PlaceMatchFits> = {};
      for (const f of factRows) {
        if (f.interestKey !== key) continue;
        // Dry and wet months come from the place itself (Sunbathing's sun-certainty question), as month keys like the multi columns use.
        const monthLists = key === 'sunbathing' ? placeMonths.get(f.placeId) : undefined;
        const fit = buildPlaceFits(chips, questions, monthLists ? { ...f.facts, ...monthLists } : f.facts, defs, peakOf(f.placeId, key));
        // Month-by-month chips (the Birds chip follows Birding): 12 ratings plus this interest's own months, so the browser can score each month.
        const d = byId.get(f.placeId);
        for (const c of chips) {
          const src = MONTHLY_CHIP_SOURCES[`${key}/${c.key}`];
          const own = d?.monthly[key];
          const from = d?.monthly[src];
          if (!src || !d || !own || !from || isSliderNA(d, src) || isSliderNA(d, key)) continue;
          fit.chips[c.key] = from.map(round1);
          fit.monthly = own.map(round1);
        }
        perPlace[f.placeId] = fit;
      }
      cache.set(key, { stamp: stampOf(key), value: perPlace });
    }
  }
  return Object.fromEntries(wanted.map((k) => [k, cache.get(k)?.value ?? {}]));
}
