import { describe, it, expect } from 'vitest';
import { tripLineNeeded } from '@/lib/onboarding/trips';
import { REGION_KEYS } from '@/lib/onboarding/regions';

// P53 (owner, 16 Dec 2026): "What's the point of that 'Aug 2027' under the my trip row?" ... hide it when the name already says the month: "Yes".
const all = [...REGION_KEYS];
const trip = (o: Partial<{ name: string; month: number | null; year: number | null; length: null | '1w'; continents: typeof all }>) =>
  ({ name: 'My August 2027 trip', month: 7, year: 2027, length: null, continents: all, ...o }) as Parameters<typeof tripLineNeeded>[0];

/** Problems with when the line under the trip name shows. */
export function tripLineProblems(f: typeof tripLineNeeded): string[] {
  const out: string[] = [];
  if (f(trip({}), 0)) out.push('"My August 2027 trip" still shows "Aug 2027" under it');
  if (f(trip({ name: 'My September 2027 trip', month: 8 }), 0)) out.push('"My September 2027 trip" still shows "Sep 2027"');
  if (!f(trip({ name: 'Honeymoon' }), 0)) out.push('a renamed trip loses its month');
  if (!f(trip({ length: '1w' }), 1)) out.push('a trip with a length loses the line that shows it');
  if (!f(trip({ continents: [all[0]] }), 1)) out.push('a trip limited to a region loses the line that shows it');
  if (!f(trip({ name: 'My trip', month: null, year: null }), 0)) out.push('a trip with no month loses "Any time"');
  if (!f(trip({ name: 'My August 2026 trip' }), 0)) out.push('a name with the wrong year hides the real one');
  return out;
}

describe('P53: the line under the trip name shows only when it adds something', () => {
  it('his example fails: always showing it', () => {
    expect(tripLineProblems(() => true)).toContain('"My August 2027 trip" still shows "Aug 2027" under it');
  });
  it('the app passes', () => { expect(tripLineProblems(tripLineNeeded)).toEqual([]); });
});
