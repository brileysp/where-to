import type { InterestFactValue } from '@/lib/db/schema';
import type { FactDef } from '@/lib/admin/interest-pages/config';
import { chipFit } from '@/lib/admin/interest-pages/chips';
import { questionsToAsk } from '@/lib/onboarding/question-rules';
import { answerRuleFit, rulesUseMonth } from '@/lib/onboarding/question-fit';
import { matchInterest, questionJudgesPlace, type AnswerCheck, type TickedChip } from './personalMatch';
import { DEFAULT_MATCH_SETTINGS, type MatchSettings } from './matchSettings';
import { picksOnlyLift } from './answerLowers';
import type { InterestMatchDetail, MatchChipDef, MatchQuestionDef } from './interestMatch';

/**
 * The match, split so the traveler's browser never needs the place facts or the rules behind them. The server works out, once per place, how
 * well the place does for every chip and every answer option (`buildPlaceFits`). The browser then only combines the traveler's picks with those
 * small tables (`matchFromFits`), through the same `matchInterest` formula the rest of the app uses. A test proves both routes agree.
 */

/** Marks an answer option that asks for nothing in particular ("It does not matter"): picking it skips the whole question. */
export const ASKS_NOTHING = -1;

export interface PlaceMatchFits {
  /** Chip key to the place's 0 to 10 rating, or null when it has no data (which counts as fine). Live chips only. */
  chips: Record<string, number | null | number[]>;
  /** Only for interests with a month-by-month chip (MONTHLY_CHIP_SOURCES): the interest's own score by month, January first. Such a chip holds 12 ratings. */
  monthly?: number[];
  /** Question key to one entry per answer option: a 0 to 1 fit, null for no data, or ASKS_NOTHING. An option that reads the traveler's month (Hot Springs: cold months) holds 12 entries instead, January first. Asked-about questions only. */
  answers: Record<string, Array<number | null | Array<number | null>>>;
  /** The place's peak score for this interest (best month, 0 to 10). Chips need it to set the level or add points; missing = chips change nothing. */
  peak?: number | null;
}

/** What the browser needs to know about an interest to combine picks with the tables (no place data in here). */
export interface MatchContent {
  chips: Array<{ key: string; label: string; live: boolean; role?: 'bonus' | 'defines'; yesNo?: boolean; missLevel?: number }>;
  questions: Array<{ key: string; kind: 'lean' | 'limit'; whenChips: string[]; missMessage: string; lowerOn?: number[] }>;
}

/** Server side: how well one place does for every chip and every answer option of one interest. Questions that are not approved or not mapped are left out. */
export function buildPlaceFits(chips: MatchChipDef[], questions: MatchQuestionDef[], facts: Record<string, InterestFactValue>, defs: FactDef[], peak?: number | null): PlaceMatchFits {
  const out: PlaceMatchFits = { chips: {}, answers: {}, peak: peak ?? null };
  for (const c of chips) {
    if (!c.live) continue;
    out.chips[c.key] = c.drivers.length ? chipFit(c.drivers, defs, facts) : null;
  }
  for (const q of questions) {
    if (!q.approved || !q.fitRule) continue;
    // A match-only question (Luxury Hotels' dream stay) leaves a place that does not fully match alone: no check, no mark-down.
    const bonusOnly = !!q.fitRule.bonusOnly;
    const keep = (f: number | null) => (bonusOnly && f !== null && f < 1 ? null : f);
    out.answers[q.key] = q.fitRule.answers.map((rule) => {
      if (!rule) return ASKS_NOTHING;
      if (rulesUseMonth(rule)) return Array.from({ length: 12 }, (_, m) => keep(answerRuleFit(rule, defs, facts, m)));
      return keep(answerRuleFit(rule, defs, facts));
    });
  }
  return out;
}

/** The fit for the picked answer positions, the same rule as `questionFit`: skipped if any pick asks for nothing, otherwise the best pick. */
export function fitFromOptions(perOption: ReadonlyArray<number | null | ReadonlyArray<number | null>> | undefined, picked: readonly number[], month?: number | null): number | null {
  if (!perOption || picked.length === 0) return null;
  const reads = picked.map((i) => {
    const e = i >= 0 && i < perOption.length ? perOption[i] : ASKS_NOTHING;
    // An option that reads the traveler's month: the entry for that month, or no check when no month is chosen.
    return Array.isArray(e) ? (month === null || month === undefined ? null : (e[month] ?? null)) : (e as number | null);
  });
  if (reads.some((r) => r === ASKS_NOTHING)) return null;
  const fits = (reads as Array<number | null>).filter((x): x is number => x !== null);
  return fits.length ? Math.max(...fits) : null;
}

export interface MatchFromFitsArgs {
  content: MatchContent;
  fits: PlaceMatchFits | undefined;
  /** Keys of the chips the traveler ticked in this interest. */
  ticked: readonly string[];
  /** Question key to the positions picked. */
  answers: Readonly<Record<string, readonly number[]>>;
  /** The month the traveler is going, 0 = January; null when none is chosen. */
  month?: number | null;
  settings?: MatchSettings;
  /** The place and interest, for the defining chip's decimal (S18). */
  seed?: string;
}

/** A chip's rating for the month being scored. A month-by-month chip gives that month's rating and the interest's own score that month; with no month chosen it counts as its best month, like a plain chip. */
export function chipRating(fits: PlaceMatchFits | undefined, key: string, month?: number | null): { rating: number | null; monthRaw?: number } {
  const v = fits?.chips[key];
  if (!Array.isArray(v)) return { rating: v ?? null };
  if (month === null || month === undefined || !fits?.monthly) return { rating: v.length ? Math.max(...v) : null };
  return { rating: v[month] ?? null, monthRaw: fits.monthly[month] ?? 0 };
}

/** Whether any of these chips is rated month by month for this place. */
export const hasMonthlyChip = (fits: PlaceMatchFits | undefined, keys: readonly string[]) => !!fits?.monthly && keys.some((k) => Array.isArray(fits.chips[k]));

/** Browser side: the same answer as `interestMatchFor`, from the tables. A place with no table (no data on file) is a pass. */
export function matchFromFits(a: MatchFromFitsArgs): InterestMatchDetail {
  const s = a.settings ?? DEFAULT_MATCH_SETTINGS;
  const live = a.content.chips.filter((c) => c.live);
  const liveKeys = live.map((c) => c.key);
  const tickedLive = live.filter((c) => a.ticked.includes(c.key));
  const ticked: TickedChip[] = tickedLive.map((c) => ({ label: c.label, ...chipRating(a.fits, c.key, a.month), role: c.role, yesNo: c.yesNo, missLevel: c.missLevel }));
  const asked = questionsToAsk(a.content.questions, tickedLive.map((c) => c.key), liveKeys);
  const answers: AnswerCheck[] = [];
  const tickedKeys = tickedLive.map((c) => c.key);
  const ratingOf = (k: string) => ({ rating: chipRating(a.fits, k).rating, yesNo: live.find((c) => c.key === k)?.yesNo });
  for (const q of asked) {
    const picked = a.answers[q.key];
    if (!picked || picked.length === 0) continue;
    // A question a chip opened only judges places that have that chip (Safari's animals are not asked of the Pantanal).
    if (!questionJudgesPlace(q.whenChips, tickedKeys, ratingOf, s)) continue;
    const perOption = a.fits?.answers[q.key];
    if (!perOption) continue;
    answers.push({ kind: q.kind, fit: fitFromOptions(perOption, picked, a.month), message: q.missMessage, lift: picksOnlyLift(q.lowerOn, picked) });
  }
  const m = matchInterest({ ticked, chipsOffered: live.length, definesOffered: live.filter((c) => c.role === 'defines').length, peak: a.fits?.peak, seed: a.seed, answers }, s);
  return { ...m, checked: answers.length };
}
