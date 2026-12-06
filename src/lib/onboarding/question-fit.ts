import type { InterestFactValue } from '@/lib/db/schema';
import { driverFit } from '@/lib/admin/interest-pages/chips';
import { LIKELIHOODS, type FactDef } from '@/lib/admin/interest-pages/config';

/**
 * How a place's data answers an onboarding question (docs/matching-model.md, "A fit for each question from its columns").
 * For one question there is a rule with one entry per answer option. The entry says what the place has to look like for a traveler who
 * picked that answer. null = that answer asks for nothing in particular ("It does not matter", "Either", "I can handle anything"), so the
 * whole question is skipped.
 *
 * Every check returns a fit from 0 (the place is the opposite of what was asked) to 1 (it matches), or null when the place has nothing
 * recorded for it. No data is a pass: the caller leaves that check out. A fit feeds `matchInterest` as `AnswerCheck.fit`.
 *
 *   within    an ordered column, with the highest level the traveler accepts. One step over loses half, two steps lose all of it.
 *   has       the column (choice, multi or tick) includes one of the listed options.
 *   atLeast   the best 0 to 10 reading among the listed columns (a rating, or the odds written in an animal cell) reaches a number.
 *   atMost    a 0 to 10 rating stays at or under a number; above it, it falls away to nothing at 10.
 *   count     a multi column has at most this many options ticked (for the crowding evidence).
 *   warmest   the lowest water temperature written in a text column such as "54-79 F, 3/2 mm" (or one number of degrees F) stays at or above a number of degrees F.
 *   month     the month the traveler is going (0 = January) is on, or off, a list of months in a multi column (Hot Springs: the cold or snowy months). With no month chosen it asks for nothing.
 *   range     a number (a rating, a count, or the traveler's month in a 12-number series such as the afternoon highs) that is a full fit between `fullFrom` and `fullTo` and fades in a straight line to nothing at `zeroBelow` and `zeroAbove`. With `monthly`, the column holds 12 comma-separated numbers, January first, and no month chosen asks for nothing.
 *   named     a named animal in an "Animal (likelihood, months)" cell, scored by its odds (guaranteed 10, likely 8, possible 5, unlikely 2).
 */
export type FitCheck =
  | { type: 'within'; column: string; order: string[]; allowed: string }
  | { type: 'has'; column: string; options: string[] }
  | { type: 'atLeast'; columns: string[]; value: number }
  | { type: 'atMost'; column: string; value: number }
  | { type: 'count'; column: string; atMost: number }
  | { type: 'warmest'; column: string; minF: number }
  | { type: 'month'; column: string; on: boolean }
  | { type: 'named'; column: string; names: string[] }
  | { type: 'range'; column: string; zeroBelow?: number; fullFrom?: number; fullTo?: number; zeroAbove?: number; monthly?: boolean };

export interface AnswerRule {
  /** all = every check must hold (the weakest counts); any = one is enough (the best counts). Default all. */
  mode?: 'all' | 'any';
  checks: FitCheck[];
}

export interface QuestionFitRule {
  /** One entry per answer option, in the order of the question's options. null = this answer asks for nothing. */
  answers: Array<AnswerRule | null>;
  /** The answer only ever adds a match: a place that does not fully match is left alone, never marked down (Luxury Hotels' dream stay). */
  bonusOnly?: boolean;
}

/** What one step over an accepted level costs. */
export const STEP_OVER_COST = 0.5;
/** How far (in degrees F) below the traveler's limit the water can be before the fit falls to nothing. */
export const TEMP_SLACK_F = 10;

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const hasFacts = (facts: Record<string, InterestFactValue>) => Object.keys(facts).length > 0;

/** The lowest temperature (degrees F) written in a text such as "54-79 F, 3/2 mm in winter". Null when there is no number to read. */
export function lowestTempF(text: unknown): number | null {
  // A column that holds one number of degrees F (Beaches' sea temperature) reads as that number.
  if (typeof text === 'number') return Number.isFinite(text) && text >= 20 && text <= 100 ? text : null;
  if (typeof text !== 'string') return null;
  const m = text.match(/-?\d+(?:\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  // A leading wetsuit size such as "3/2 mm" is not a temperature: temperatures sit well above freezing for the places we cover.
  return n >= 20 && n <= 100 ? n : null;
}

/** Best odds (0 to 10) among the entries of an "Animal (likelihood, ...)" cell whose name contains one of the words. Null when the cell is blank. */
export function namedAnimalFit(text: unknown, names: string[]): number | null {
  if (typeof text !== 'string' || text.trim() === '') return null;
  const wanted = names.map((n) => n.toLowerCase());
  const odds: Record<string, number> = { guaranteed: 10, likely: 8, possible: 5, unlikely: 2 };
  let best = 0;
  for (const m of text.matchAll(/([^,();]+?)\s*\((guaranteed|likely|possible|unlikely)/gi)) {
    const name = m[1].toLowerCase();
    if (wanted.some((w) => name.includes(w))) best = Math.max(best, odds[m[2].toLowerCase()]);
  }
  return best;
}

/** The month names a multi column of months stores, January first. */
export const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** `month` is the traveler's month, 0 = January; null or undefined when none is chosen (a month check then asks for nothing). */
export function checkFit(c: FitCheck, defs: FactDef[], facts: Record<string, InterestFactValue>, month?: number | null): number | null {
  if (!hasFacts(facts)) return null;
  switch (c.type) {
    case 'within': {
      const v = facts[c.column];
      if (typeof v !== 'string') return null;
      const at = c.order.indexOf(v);
      const ok = c.order.indexOf(c.allowed);
      if (at < 0 || ok < 0) return null;
      return clamp01(1 - STEP_OVER_COST * Math.max(0, at - ok));
    }
    case 'has': {
      const v = facts[c.column];
      if (typeof v === 'boolean') return v === c.options.includes('true') ? 1 : 0;
      // Only a tick is ever stored for the whale ticks, so a tick column that is missing reads as not ticked.
      if (v === undefined && defs.find((d) => d.key === c.column)?.type === 'bool') return 0;
      if (typeof v === 'string') return v === '' ? null : c.options.includes(v) ? 1 : 0;
      if (Array.isArray(v)) return v.length === 0 ? null : v.some((x) => c.options.includes(x)) ? 1 : 0;
      return null;
    }
    case 'atLeast': {
      const reads = c.columns.map((col) => driverFit({ column: col, fullAt: undefined }, defs, facts)).filter((x): x is number => x !== null);
      if (!reads.length) return null;
      return clamp01(Math.max(...reads) / c.value);
    }
    case 'atMost': {
      const v = facts[c.column];
      if (typeof v !== 'number') return null;
      return v <= c.value ? 1 : clamp01(1 - (v - c.value) / (10 - c.value));
    }
    case 'count': {
      const v = facts[c.column];
      // Crowding evidence lists what is documented; a place with the column unticked has no documented crowding.
      const n = Array.isArray(v) ? v.length : 0;
      return clamp01(1 - STEP_OVER_COST * Math.max(0, n - c.atMost));
    }
    case 'warmest': {
      const low = lowestTempF(facts[c.column]);
      if (low === null) return null;
      return low >= c.minF ? 1 : clamp01(1 - (c.minF - low) / TEMP_SLACK_F);
    }
    case 'named': {
      const v = namedAnimalFit(facts[c.column], c.names);
      return v === null ? null : v / 10;
    }
    case 'range': {
      let v: number | null = null;
      if (c.monthly) {
        if (month === null || month === undefined || month < 0 || month > 11) return null;
        v = monthlySeries(facts[c.column])?.[month] ?? null;
      } else {
        const raw = facts[c.column];
        v = typeof raw === 'number' ? raw : null;
      }
      if (v === null) return null;
      const low = c.fullFrom !== undefined && v < c.fullFrom ? (c.zeroBelow !== undefined && c.fullFrom > c.zeroBelow ? clamp01((v - c.zeroBelow) / (c.fullFrom - c.zeroBelow)) : 0) : 1;
      const high = c.fullTo !== undefined && v > c.fullTo ? (c.zeroAbove !== undefined && c.zeroAbove > c.fullTo ? clamp01((c.zeroAbove - v) / (c.zeroAbove - c.fullTo)) : 0) : 1;
      return Math.min(low, high);
    }
    case 'month': {
      if (month === null || month === undefined || month < 0 || month > 11) return null;
      // A place with data on file but nothing ticked in the list has no such months (Costa Rica has no cold months).
      const v = facts[c.column];
      return (Array.isArray(v) ? v : []).includes(MONTH_KEYS[month]) === c.on ? 1 : 0;
    }
  }
}

/** True when a rule reads the traveler's month, so its fit has to be worked out for each month. */
export const rulesUseMonth = (a: AnswerRule | null): boolean => !!a && a.checks.some((c) => c.type === 'month' || (c.type === 'range' && !!c.monthly));

/** Twelve numbers written as "78,79,81,...", January first; null when the cell does not hold exactly twelve numbers. */
export function monthlySeries(text: unknown): number[] | null {
  if (typeof text !== 'string') return null;
  const parts = text.split(',').map((x) => Number(x.trim()));
  return parts.length === 12 && parts.every((n) => Number.isFinite(n)) ? parts : null;
}

/** The fit of a place for one answer: every check (weakest) or any check (best); null when none of them has data. */
export function answerRuleFit(a: AnswerRule, defs: FactDef[], facts: Record<string, InterestFactValue>, month?: number | null): number | null {
  // A rule that reads the trip month asks for nothing when no month is chosen, the same as the stored match table (matchTable.ts).
  if ((month === null || month === undefined) && rulesUseMonth(a)) return null;
  const fits = a.checks.map((c) => checkFit(c, defs, facts, month)).filter((x): x is number => x !== null);
  if (!fits.length) return null;
  return (a.mode ?? 'all') === 'any' ? Math.max(...fits) : Math.min(...fits);
}

/**
 * The fit of a place for a traveler's answer to one question. `picked` are the chosen option positions (a question can allow two).
 * Picking an answer that asks for nothing, or no answer at all, gives null (no check). Several picks: the best one counts, because each is a
 * wish for something different.
 */
export function questionFit(rule: QuestionFitRule, picked: readonly number[], defs: FactDef[], facts: Record<string, InterestFactValue>, month?: number | null): number | null {
  if (picked.length === 0) return null;
  const rules = picked.map((i) => rule.answers[i] ?? null);
  if (rules.some((r) => r === null)) return null;
  const fits = (rules as AnswerRule[]).map((r) => answerRuleFit(r, defs, facts, month)).filter((x): x is number => x !== null);
  const best = fits.length ? Math.max(...fits) : null;
  return rule.bonusOnly && best !== null && best < 1 ? null : best;
}

// ---- Plain-language description, for the admin and the review page ----

const labelOf = (defs: FactDef[], col: string) => defs.find((d) => d.key === col)?.label ?? col;
const optionLabel = (defs: FactDef[], col: string, value: string) => {
  const d = defs.find((x) => x.key === col);
  if (d?.type === 'likelihood') return LIKELIHOODS.find((o) => o.value === value)?.label ?? value;
  return d?.options?.find((o) => o.value === value)?.label ?? value;
};
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);

const ODDS_WORDS: Record<number, string> = { 10: 'Guaranteed', 8: 'Likely', 5: 'Possible', 2: 'Unlikely' };
const isOddsColumn = (defs: FactDef[], col: string) => { const d = defs.find((x) => x.key === col); return d?.type === 'likelihood' || !!d?.animals; };

export function describeCheck(c: FitCheck, defs: FactDef[]): string {
  switch (c.type) {
    case 'within': {
      const at = c.order.indexOf(c.allowed);
      const passing = c.order.slice(0, at + 1).map((v) => optionLabel(defs, c.column, v));
      const next = c.order[at + 1];
      return `${labelOf(defs, c.column)} is ${list(passing)}${next ? `; "${optionLabel(defs, c.column, next)}" counts half` : ''}`;
    }
    case 'has': {
      const d = defs.find((x) => x.key === c.column);
      if (d?.type === 'bool') return `${labelOf(defs, c.column)} is ticked`;
      return `${labelOf(defs, c.column)} includes ${list(c.options.map((o) => optionLabel(defs, c.column, o)))}`;
    }
    case 'atLeast': {
      if (c.columns.every((x) => isOddsColumn(defs, x))) {
        const word = ODDS_WORDS[c.value];
        const subject = c.columns.length > 3 ? 'The best odds among all the species entries' : `${list(c.columns.map((x) => labelOf(defs, x)))} odds`;
        return `${subject} are ${word ? `${word}${c.value < 10 ? ' or better' : ''}` : `${c.value} of 10 or more`}`;
      }
      return `${list(c.columns.map((x) => labelOf(defs, x)))} is ${c.value} of 10 or more`;
    }
    case 'atMost':
      return `${labelOf(defs, c.column)} is ${c.value} of 10 or lower`;
    case 'count':
      return `${labelOf(defs, c.column)} shows ${c.atMost === 0 ? 'no signs' : c.atMost === 1 ? 'at most 1 sign' : `at most ${c.atMost} signs`} of crowding`;
    case 'warmest':
      return `The coldest water written in "${labelOf(defs, c.column)}" is ${c.minF} F or warmer`;
    case 'month': {
      const d = defs.find((x) => x.key === c.column);
      return `The month you are going ${c.on ? 'is' : 'is not'} one of the months in "${d?.label ?? c.column}" (no month chosen asks for nothing)`;
    }
    case 'range': {
      const name = labelOf(defs, c.column) + (c.monthly ? ' in the month chosen' : '');
      const bits: string[] = [];
      if (c.fullFrom !== undefined) bits.push(`${c.fullFrom} or more${c.zeroBelow !== undefined ? ` (fading to nothing at ${c.zeroBelow})` : ''}`);
      if (c.fullTo !== undefined) bits.push(`${c.fullTo} or less${c.zeroAbove !== undefined ? ` (fading to nothing at ${c.zeroAbove})` : ''}`);
      return `${name} is ${bits.join(' and ')}`;
    }
    case 'named':
      return `${labelOf(defs, c.column)} lists ${list(c.names)} with good odds (a place that lists animals but not this one counts as a miss)`;
  }
}

export function describeAnswerRule(a: AnswerRule | null, defs: FactDef[]): string {
  if (!a) return 'Asks for nothing, so no check';
  const parts = a.checks.map((c) => describeCheck(c, defs));
  return parts.length === 1 ? parts[0] : `${a.mode === 'any' ? 'Either' : 'Both'}: ${parts.join(a.mode === 'any' ? ' / ' : ' and ')}`;
}

/** One line per answer for the admin: "Stay low: Altitude is Low ...". Empty when the question is not mapped to columns yet. */
export function describeQuestionRule(rule: QuestionFitRule | null, options: string[], defs: FactDef[]): string[] {
  if (!rule) return [];
  return options.map((o, i) => `${o}: ${describeAnswerRule(rule.answers[i] ?? null, defs)}`);
}
