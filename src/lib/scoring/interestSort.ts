import { isSliderNA } from './destinations';
import { personalScore } from './personalMatch';
import type { DerivedScores, ScoringDestination } from './types';

/**
 * The list re-sorted by one interest (a tapped interest pill), used by both the first-time list and the returning results page so the same
 * place always shows the same number for the same interest (bug check two, 7 Dec 2026: the first-time list left out chip bonus points and
 * month-by-month chips, so the two screens disagreed).
 *
 * A place where the interest is N/A is left out: it has nothing to offer for that interest, and a leftover month score must never rank it
 * (Northern Tanzania came 9th for Beaches & Swimming from old Zanzibar scores). Ties keep the overall order.
 */
export function sortByInterest<D extends ScoringDestination & Pick<DerivedScores, 'monthly'>, T extends { d: D; s: number }>(
  list: readonly T[],
  interestKey: string,
  monthIdx: number,
  factors: Readonly<Record<string, Readonly<Record<string, number>>>> | undefined,
): Array<{ d: D; s: number }> {
  return list
    .filter((r) => !isSliderNA(r.d, interestKey))
    .map((r) => ({ d: r.d, s: personalScore(r.d.monthly[interestKey]?.[monthIdx] ?? 0, factors?.[r.d.id], interestKey, true, true, monthIdx), overall: r.s }))
    .sort((a, b) => b.s - a.s || b.overall - a.overall)
    .map(({ d, s }) => ({ d, s }));
}
