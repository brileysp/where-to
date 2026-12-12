// Similar places on a place's About tab (owner, 11 Dec 2026). Each place has three hand-checked picks (src/lib/places/similar-places.json,
// region first, then likeness; built and reviewed on the "Similar places: three for each place" sheet). This file decides what each card
// says, for the month the traveler is looking at. Rules the owner set while reviewing the mockups:
//  - Compared within the chosen month, never each place's best month.
//  - An interest is compared only when both places offer it (not N/A, 4 or more at their best): Sydney's coffee is never set against the
//    Great Barrier Reef.
//  - Rows, in this order: "<other place> wins for", "<this place> wins for", "Tie for", then the price line.
//  - Only the traveler's own interests (weight above neutral), in their order, highest weight first (owner, 12 Dec 2026).
//    Someone with no interests picked gets every interest except Scenic Landscapes and Sunbathing, which score high almost everywhere.
//  - Never shown in the results list: only inside a place's own page.
import SIMILAR from '@/lib/places/similar-places.json';
import type { ScoredDestination } from './types';
import { NEUTRAL_WEIGHT } from './constants';

/** Left out only when the traveler has picked no interests: they score high almost everywhere, so they would crowd every card. */
export const SIMILAR_NEVER_NAMED = new Set(['scenicLandscapes', 'sunbathing']);

/** The traveler's own interests, highest weight first (weights above neutral). Empty when they picked none. */
export function myInterestKeys(weights: Record<string, number>, keys: string[]): string[] {
  return keys.filter((k) => (weights[k] ?? 0) > NEUTRAL_WEIGHT).sort((a, b) => (weights[b] ?? 0) - (weights[a] ?? 0));
}

/** Most interests shown in one row. */
const PER_ROW = 3;

export interface SimilarItem { key: string; here: number; there: number }
export type PriceWord = 'similar' | 'cheaper' | 'muchCheaper' | 'pricier' | 'muchPricier';
export interface SimilarComparison {
  /** Interests where the other place is better: it scores 7+ that month and beats this place by 1.5 or more. */
  theirs: SimilarItem[];
  /** Interests where this place is better: it scores 7+ that month and the other place is 1 or more lower. */
  ours: SimilarItem[];
  /** Interests where this place scores 7+ that month and the other place is within 1 point. */
  tie: SimilarItem[];
  /** How the other place's prices compare with this place's, or null when either has no price range. */
  price: PriceWord | null;
  /** True when the other place has nothing at 7 or more that month. */
  offSeason: boolean;
}

/** The three picks for a place, by key, in the order the owner approved. */
export function similarPlaceIds(id: string): string[] {
  return (SIMILAR as Record<string, string[]>)[id] ?? [];
}

/** The part of a place's name used inside card rows: "Glacier & Waterton Lakes" reads "Glacier", "Denali & the Interior" reads "Denali". */
export function shortPlaceName(name: string): string {
  return name.split(' & ')[0].split(' (')[0];
}

function offers(d: ScoredDestination, key: string): boolean {
  const m = d.monthly[key];
  return !d.naSliders?.includes(key) && !!m && Math.max(...m) >= 4;
}

/** True when no interest (other than the never-named ones) scores 7 or more in this month (0-11). */
export function isOffSeason(d: ScoredDestination, monthIdx: number, keys: string[]): boolean {
  return !keys.some((k) => !SIMILAR_NEVER_NAMED.has(k) && !d.naSliders?.includes(k) && (d.monthly[k]?.[monthIdx] ?? 0) >= 7);
}

const BANDS = (s: string) => s.length;

/** Price word from the two $-$$$$$ ranges' midpoints: 1.5 bands or more is "much", 0.75 or more is cheaper or pricier. */
export function comparePrice(here: ScoredDestination, there: ScoredDestination): PriceWord | null {
  if (!here.costRange || !there.costRange) return null;
  const mid = (r: { min: string; max: string }) => (BANDS(r.min) + BANDS(r.max)) / 2;
  const d = mid(there.costRange) - mid(here.costRange);
  if (d <= -1.5) return 'muchCheaper';
  if (d <= -0.75) return 'cheaper';
  if (d >= 1.5) return 'muchPricier';
  if (d >= 0.75) return 'pricier';
  return 'similar';
}

/**
 * Compares the other place against this one for one month (0-11). `keys` is the list of active interests to consider (the app's visible
 * interests); never-named ones and ones either place doesn't offer are dropped.
 */
export function compareSimilar(here: ScoredDestination, there: ScoredDestination, monthIdx: number, keys: string[], mine: string[] = []): SimilarComparison {
  // The traveler's own interests in their order; nobody else's. With none picked, every interest but the two that crowd every card.
  const own = mine.length > 0;
  const rank = new Map(mine.map((k, i) => [k, i]));
  const byOrder = (x: { key: string }, y: { key: string }) => (rank.get(x.key) ?? 0) - (rank.get(y.key) ?? 0);
  const theirs: (SimilarItem & { gap: number })[] = [];
  const ours: (SimilarItem & { gap: number })[] = [];
  const tie: SimilarItem[] = [];
  for (const key of own ? mine : keys) {
    if ((!own && SIMILAR_NEVER_NAMED.has(key)) || !offers(here, key) || !offers(there, key)) continue;
    const a = here.monthly[key]?.[monthIdx] ?? 0;
    const b = there.monthly[key]?.[monthIdx] ?? 0;
    const gap = b - a;
    if (a >= 7 && Math.abs(gap) < 1) tie.push({ key, here: a, there: b });
    else if (a >= 7 && gap <= -1) ours.push({ key, here: a, there: b, gap });
    else if (b >= 7 && gap >= 1.5) theirs.push({ key, here: a, there: b, gap });
  }
  if (own) { tie.sort(byOrder); ours.sort(byOrder); theirs.sort(byOrder); }
  else { tie.sort((x, y) => y.here - x.here); ours.sort((x, y) => x.gap - y.gap); theirs.sort((x, y) => y.gap - x.gap); }
  const strip = (l: (SimilarItem & { gap?: number })[]) => l.slice(0, PER_ROW).map(({ key, here: h, there: t }) => ({ key, here: h, there: t }));
  return { theirs: strip(theirs), ours: strip(ours), tie: strip(tie), price: comparePrice(here, there), offSeason: isOffSeason(there, monthIdx, keys) };
}

/** The price line, naming the other place when prices differ. */
export function priceLine(word: PriceWord, there: string): { lead: string | null; text: string } {
  switch (word) {
    case 'similar': return { lead: null, text: 'Prices are similar' };
    case 'cheaper': return { lead: there, text: 'is less expensive' };
    case 'muchCheaper': return { lead: there, text: 'is much less expensive' };
    case 'pricier': return { lead: there, text: 'is more expensive' };
    case 'muchPricier': return { lead: there, text: 'is much more expensive' };
  }
}
