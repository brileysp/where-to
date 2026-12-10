import { describe, expect, it } from 'vitest';
import { rankInversions } from '@/lib/authoring/rank-inversions';

// S11 (owner, 28 Nov 2026): "seems like the rank check was incomplete. isnt the problem joshua tree is too low? rank based on each place type
// (cities vs cities, tropical islands vs tropical islands etc) and see if anything else needs to move." My first pass moved Dubai and the Azores
// down past Joshua Tree instead of seeing that Joshua Tree sat below five weaker regions. Real figures from the 28 Nov Stargazing results.
const regions = [
  { name: 'Palm Springs & Joshua Tree', kind: 'region', peak: 8.0, expected: 8.7 },
  { name: 'Texas Hill Country', kind: 'region', peak: 9.5, expected: 8.7 },
  { name: 'Badlands & Black Hills', kind: 'region', peak: 9.2, expected: 8.5 },
  { name: 'Quebec City & Montreal', kind: 'region', peak: 8.4, expected: 7.3 },
  { name: 'Upper Peninsula', kind: 'region', peak: 8.4, expected: 7.6 },
  { name: 'Red Sea & Nile', kind: 'region', peak: 8.1, expected: 8.8 },
  { name: 'Andalucía', kind: 'region', peak: 7.9, expected: 8.4 },
];
// A made-up city that would invert with Joshua Tree if kinds were mixed.
const cities = [{ name: 'Bright City', kind: 'city', peak: 8.5, expected: 6.0 }];

describe('rank inversions within a kind of place', () => {
  it('finds Joshua Tree too low among the regions, not the places above it too high', () => {
    const r = rankInversions([...regions, ...cities]);
    const jt = r.find((x) => x.name === 'Palm Springs & Joshua Tree');
    expect(jt?.direction).toBe('low');
    expect(jt?.against).toEqual(expect.arrayContaining(['Quebec City & Montreal', 'Upper Peninsula']));
    expect(r.find((x) => x.name === 'Quebec City & Montreal')?.direction).toBe('high');
  });
  it('compares a place only with places of its own kind', () => {
    const r = rankInversions([...regions, ...cities]);
    expect(r.find((x) => x.name === 'Palm Springs & Joshua Tree')?.against).not.toContain('Bright City');
    expect(r.find((x) => x.name === 'Bright City')).toBeUndefined();
  });
  it('ignores small differences in evidence', () => {
    expect(rankInversions([{ name: 'A', kind: 'k', peak: 7, expected: 7.4 }, { name: 'B', kind: 'k', peak: 7.2, expected: 7.0 }])).toEqual([]);
  });
});
