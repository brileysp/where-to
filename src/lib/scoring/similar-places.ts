// Similar places on a place's About tab (owner, 11 Dec 2026). Each place has three hand-checked picks (src/lib/places/similar-places.json,
// region first, then likeness; built and reviewed on the "Similar places: three for each place" sheet). This file decides what each card
// says, for the month the traveler is looking at. Rules the owner set while reviewing the mockups:
//  - Compared within the chosen month, never each place's best month.
//  - An interest is compared only when both places offer it (not N/A, 4 or more at their best): Sydney's coffee is never set against the
//    Great Barrier Reef.
//  - The card (owner, 12 Dec 2026 mockups): the other place's name, 📍 line and "Wins for" row, then this place's, then "About even".
//    An interest shows when either place scores 5 or more that month; a gap of the admin's tie gap or less (0.7 to start) is about even;
//    anything bigger is a win for whichever place is higher, the same rule both ways (it used to take 1.5 points for the other place to
//    win but only 1 for this one). Up to 6 icons a row. Only the place that costs more gets a price tag; similar prices show nothing.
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

/** Most interests shown in one row (owner, 12 Dec 2026: was 3, which dropped some of the traveler's interests). */
export const SIMILAR_PER_ROW = 6;
/** An interest is named on the card when either place scores at least this much that month (owner, 12 Dec 2026: was 7). */
export const SIMILAR_SHOW_AT = 5;
/** Starting tie gap: a difference this small or smaller is about even. The live value is the admin's (Matching tab, similarTieGap). */
export const DEFAULT_SIMILAR_TIE_GAP = 0.7;

export interface SimilarItem { key: string; here: number; there: number }
export type PriceWord = 'similar' | 'cheaper' | 'muchCheaper' | 'pricier' | 'muchPricier';
export interface SimilarComparison {
  /** Interests where the other place is better by more than the tie gap (either place at 5+ that month). */
  theirs: SimilarItem[];
  /** Interests where this place is better by more than the tie gap (either place at 5+ that month). */
  ours: SimilarItem[];
  /** Interests within the tie gap (either place at 5+ that month). */
  tie: SimilarItem[];
  /** How the other place's prices compare with this place's, or null when either has no price range. */
  price: PriceWord | null;
  /** True when none of the traveler's interests reaches 5 at the other place that month (see isOffSeason). */
  offSeason: boolean;
}

/** The three picks for a place, by key, in the order the owner approved. */
export function similarPlaceIds(id: string): string[] {
  return (SIMILAR as Record<string, string[]>)[id] ?? [];
}

function offers(d: ScoredDestination, key: string): boolean {
  const m = d.monthly[key];
  return !d.naSliders?.includes(key) && !!m && Math.max(...m) >= 4;
}

/**
 * True when the other place has nothing for this traveler that month: none of their own interests (or, with none picked, no interest but
 * the never-named ones) reaches the card's bar of 5. Owner, 12 Dec 2026 (answer cr-offseason): it used 7 and every interest, so a card
 * could say "Wins for hiking" at 6.5 and "Off season" at once.
 */
export function isOffSeason(d: ScoredDestination, monthIdx: number, keys: string[], mine: string[] = []): boolean {
  const consider = mine.length > 0 ? mine : keys.filter((k) => !SIMILAR_NEVER_NAMED.has(k));
  return !consider.some((k) => !d.naSliders?.includes(k) && (d.monthly[k]?.[monthIdx] ?? 0) >= SIMILAR_SHOW_AT);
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
export function compareSimilar(here: ScoredDestination, there: ScoredDestination, monthIdx: number, keys: string[], mine: string[] = [], opts: { tieGap?: number } = {}): SimilarComparison {
  const tieGap = opts.tieGap ?? DEFAULT_SIMILAR_TIE_GAP;
  // The traveler's own interests in their order; nobody else's. With none picked, every interest but the two that crowd every card.
  const own = mine.length > 0;
  const rank = new Map(mine.map((k, i) => [k, i]));
  const byOrder = (x: { key: string }, y: { key: string }) => (rank.get(x.key) ?? 0) - (rank.get(y.key) ?? 0);
  const theirs: (SimilarItem & { gap: number })[] = [];
  const ours: (SimilarItem & { gap: number })[] = [];
  const tie: SimilarItem[] = [];
  // Compared at one decimal, the way the card shows them, so 9.3 against 8.6 is the 0.7 the traveler sees.
  const r1 = (v: number) => Math.round(v * 10) / 10;
  for (const key of own ? mine : keys) {
    if ((!own && SIMILAR_NEVER_NAMED.has(key)) || !offers(here, key) || !offers(there, key)) continue;
    const a = r1(here.monthly[key]?.[monthIdx] ?? 0);
    const b = r1(there.monthly[key]?.[monthIdx] ?? 0);
    if (Math.max(a, b) < SIMILAR_SHOW_AT) continue;
    const gap = r1(b - a);
    if (Math.abs(gap) <= tieGap) tie.push({ key, here: a, there: b });
    else if (gap < 0) ours.push({ key, here: a, there: b, gap });
    else theirs.push({ key, here: a, there: b, gap });
  }
  if (own) { tie.sort(byOrder); ours.sort(byOrder); theirs.sort(byOrder); }
  else { tie.sort((x, y) => y.here - x.here); ours.sort((x, y) => x.gap - y.gap); theirs.sort((x, y) => y.gap - x.gap); }
  const strip = (l: (SimilarItem & { gap?: number })[]) => l.slice(0, SIMILAR_PER_ROW).map(({ key, here: h, there: t }) => ({ key, here: h, there: t }));
  return { theirs: strip(theirs), ours: strip(ours), tie: strip(tie), price: comparePrice(here, there), offSeason: isOffSeason(there, monthIdx, keys, mine) };
}

/** Which place gets the price tag: only the one that costs more, "much" for a big gap; null when prices are similar or unknown (owner, 12 Dec 2026). */
export function pricierSide(word: PriceWord | null): { side: 'here' | 'there'; much: boolean } | null {
  switch (word) {
    case 'pricier': return { side: 'there', much: false };
    case 'muchPricier': return { side: 'there', much: true };
    case 'cheaper': return { side: 'here', much: false };
    case 'muchCheaper': return { side: 'here', much: true };
    default: return null;
  }
}
