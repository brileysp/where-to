import { describe, expect, it } from 'vitest';
import { sortByInterest } from '@/lib/scoring/interestSort';
import { bonusKey, monthKey } from '@/lib/scoring/personalMatch';
import type { ScoredDestination } from '@/lib/scoring/types';

// Bug check two (7 Dec 2026): tapping the Beaches pill ranked Northern Tanzania 9th for August at 9.0 from old Zanzibar scores, though Beaches
// is N/A there; and the first-time list and the results page worked the sorted number out differently.
const place = (id: string, beach: number, na: string[] = []) =>
  ({ id, name: id, naSliders: na, monthly: { beachesSwimming: new Array(12).fill(beach) } }) as unknown as ScoredDestination;

describe('Sorting the list by one interest', () => {
  it('leaves out a place where the interest is N/A, however high its leftover score', () => {
    const list = [{ d: place('tanzania', 9, ['beachesSwimming']), s: 8 }, { d: place('maui', 8), s: 7 }];
    const out = sortByInterest(list, 'beachesSwimming', 7, undefined);
    expect(out.map((r) => r.d.id)).toEqual(['maui']);
  });
  it('sorts by the interest score and keeps the overall order on ties', () => {
    const list = [{ d: place('a', 6), s: 9 }, { d: place('b', 8), s: 5 }, { d: place('c', 6), s: 7 }];
    expect(sortByInterest(list, 'beachesSwimming', 0, undefined).map((r) => r.d.id)).toEqual(['b', 'a', 'c']);
  });
  it('counts chip bonus points and month-by-month chips, as the results page does', () => {
    const list = [{ d: place('a', 6), s: 5 }];
    expect(sortByInterest(list, 'beachesSwimming', 3, { a: { [bonusKey('beachesSwimming')]: 0.5 } })[0].s).toBeCloseTo(6.5);
    expect(sortByInterest(list, 'beachesSwimming', 3, { a: { [monthKey('beachesSwimming', 3)]: 0.5, beachesSwimming: 1 } })[0].s).toBeCloseTo(3);
  });
});

describe('Both lists use the one shared sort', () => {
  it('the first-time list and the results page call sortByInterest and never read the month score directly', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of ['src/components/onboarding-v2/screens/ShortlistScreen.tsx', 'src/components/results/ResultsApp.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).toContain('sortByInterest(list, pinnedChip');
      expect(src, f).not.toMatch(/monthly\[pinnedChip\]/);
    }
  });
});
