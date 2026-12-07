import { describe, it, expect } from 'vitest';
import { greenBoostProblems, postRainMonths } from '@/lib/authoring/green-after-rain';
import data from '../../scripts/data/scenic-green-after-rain.json';

const bagan = [5, 1, 3, 16, 50, 70, 127, 182, 152, 104, 26, 6];
const myanmarNow = [8.7, 8.7, 8.2, 7.4, 6.2, 5, 4.6, 4.6, 5.1, 6.5, 8, 8.7];

describe('green boost only right after the rains (S16, owner 6 Dec 2026: "def no monsoons")', () => {
  it('rejects the first proposal, which raised Myanmar in the monsoon (Aug 4.6 to 5.6) by up to 1.0', () => {
    const first = [8.7, 8.5, 7.6, 6.6, 5.6, 5.0, 5.2, 5.6, 6.4, 7.6, 8.6, 8.8];
    const p = greenBoostProblems(bagan, myanmarNow, first);
    expect(p.some((x) => x.startsWith('Aug is raised but is a rainy month'))).toBe(true);
    expect(p.some((x) => x.includes('more than 0.3'))).toBe(true);
  });
  it('the months right after the rains at Bagan are Nov, Dec and Jan', () => {
    expect([...postRainMonths(bagan)].sort((a, b) => a - b)).toEqual([0, 10, 11]);
  });
  it('a place with no rainy month (Seville) has no months to boost', () => {
    expect(postRainMonths([56, 46, 47, 52, 34, 6, 1, 2, 33, 75, 73, 77]).size).toBe(0);
  });
  it('every proposal in the data file passes', () => {
    for (const r of data) expect([r.label, greenBoostProblems(r.rainMm, r.before, r.after)]).toEqual([r.label, []]);
  });
});
