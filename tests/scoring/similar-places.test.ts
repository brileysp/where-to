import { describe, expect, it } from 'vitest';
import { PLACE } from '@/lib/places/keys.generated';
import SIMILAR from '@/lib/places/similar-places.json';
import { compareSimilar, comparePrice, myInterestKeys, priceLine, shortPlaceName, similarPlaceIds } from '@/lib/scoring/similar-places';
import type { ScoredDestination } from '@/lib/scoring/types';

const flat = (v: number) => Array(12).fill(v);
function place(name: string, monthly: Record<string, number[]>, opts: { na?: string[]; cost?: [string, string] } = {}): ScoredDestination {
  return { id: name, name, monthly, naSliders: opts.na ?? [], costRange: opts.cost ? { min: opts.cost[0], max: opts.cost[1] } : null } as unknown as ScoredDestination;
}
const KEYS = ['coffeeTea', 'diving', 'museumsArt', 'whaleWatching', 'hiking', 'scenicLandscapes', 'sunbathing'];

describe('Similar places picks (owner, 11 Dec 2026)', () => {
  it('every place has three picks, none of them itself, all real places', () => {
    const real = new Set(Object.values(PLACE));
    const picks = SIMILAR as Record<string, string[]>;
    expect(Object.keys(picks).length).toBe(200);
    for (const [id, list] of Object.entries(picks)) {
      expect(real.has(id)).toBe(true);
      expect(list).toHaveLength(3);
      expect(new Set(list).size).toBe(3);
      expect(list).not.toContain(id);
      for (const p of list) expect(real.has(p)).toBe(true);
    }
  });

  it('keeps the owner picks', () => {
    expect(similarPlaceIds(PLACE['alaskas-inside-passage'])).toEqual(expect.arrayContaining([PLACE['vancouver-island'], PLACE['vancouver-and-whistler']]));
  });
});

describe('compareSimilar', () => {
  it('only compares interests both places offer: Sydney coffee is never set against the reef (owner, 11 Dec 2026)', () => {
    const sydney = place('Sydney', { coffeeTea: flat(9.3), museumsArt: flat(8.3), diving: flat(5) });
    const reef = place('Great Barrier Reef', { coffeeTea: flat(0), museumsArt: flat(4.5), diving: flat(10) }, { na: ['coffeeTea'] });
    const c = compareSimilar(sydney, reef, 6, KEYS);
    const named = [...c.theirs, ...c.ours, ...c.tie].map((x) => x.key);
    expect(named).not.toContain('coffeeTea');
    expect(c.theirs.map((x) => x.key)).toEqual(['diving']);
    expect(c.ours.map((x) => x.key)).toEqual(['museumsArt']);
  });

  it('compares the chosen month, not the best month', () => {
    const denali = place('Denali', { hiking: [2, 2, 2, 3, 6, 9, 9, 9, 6, 2, 2, 2] });
    const banff = place('Banff', { hiking: [2, 2, 2, 3, 6, 9, 9, 9, 7, 2, 2, 2] });
    expect(compareSimilar(denali, banff, 6, KEYS).tie.map((x) => x.key)).toEqual(['hiking']);
    expect(compareSimilar(denali, banff, 0, KEYS).tie).toEqual([]);
    expect(compareSimilar(denali, banff, 0, KEYS).offSeason).toBe(true);
  });

  it('a near-equal score is a tie, never "better" (owner: 10.0 vs 9.7 is not more wildlife)', () => {
    const a = place('A', { whaleWatching: flat(10) });
    const b = place('B', { whaleWatching: flat(9.7) });
    const c = compareSimilar(a, b, 6, KEYS);
    expect(c.tie.map((x) => x.key)).toEqual(['whaleWatching']);
    expect(c.ours).toEqual([]);
  });

  it('with no interests picked, leaves out Scenic Landscapes and Sunbathing (they score high almost everywhere)', () => {
    const a = place('A', { scenicLandscapes: flat(9), sunbathing: flat(9) });
    const b = place('B', { scenicLandscapes: flat(9), sunbathing: flat(5) });
    const c = compareSimilar(a, b, 6, KEYS);
    expect([...c.theirs, ...c.ours, ...c.tie]).toEqual([]);
  });

  it('compares only the traveler\'s own interests, highest weight first (owner, 12 Dec 2026)', () => {
    const weights = { hiking: 5, sunbathing: 4, diving: 3, museumsArt: 2, whaleWatching: 0 }; // 2 is neutral: museums is not one of hers
    const mine = myInterestKeys(weights, KEYS);
    expect(mine).toEqual(['hiking', 'sunbathing', 'diving']);
    const a = place('A', { hiking: flat(7), sunbathing: flat(7), diving: flat(7), museumsArt: flat(7), whaleWatching: flat(7) });
    const b = place('B', { hiking: flat(9.8), sunbathing: flat(9), diving: flat(9.9), museumsArt: flat(10), whaleWatching: flat(10) });
    const c = compareSimilar(a, b, 6, KEYS, mine);
    expect(c.theirs.map((x) => x.key)).toEqual(['hiking', 'sunbathing', 'diving']); // her order, not the size of the gap; sunbathing shows because she picked it
  });

  it('a traveler with no interests above neutral gets the general comparison', () => {
    expect(myInterestKeys({ hiking: 2 }, KEYS)).toEqual([]);
  });
});

describe('price line', () => {
  it('names the other place, with "much" for big gaps', () => {
    const samarkand = place('Samarkand', {}, { cost: ['$', '$$'] });
    expect(comparePrice(samarkand, place('Tbilisi', {}, { cost: ['$', '$$$$'] }))).toBe('pricier');
    expect(comparePrice(samarkand, place('Rajasthan', {}, { cost: ['$', '$$$$$'] }))).toBe('muchPricier');
    expect(comparePrice(samarkand, place('Ladakh', {}, { cost: ['$', '$$$'] }))).toBe('similar');
    expect(priceLine('similar', 'Ladakh')).toEqual({ lead: null, text: 'Prices are similar' });
    expect(priceLine('cheaper', 'San Miguel de Allende')).toEqual({ lead: 'San Miguel de Allende', text: 'is less expensive' });
    expect(priceLine('muchPricier', 'Rajasthan')).toEqual({ lead: 'Rajasthan', text: 'is much more expensive' });
  });
  it('shows no price line when a place has no price range', () => {
    expect(comparePrice(place('A', {}), place('B', {}, { cost: ['$', '$$'] }))).toBeNull();
  });
  it('short names drop the part after "&"', () => {
    expect(shortPlaceName('Glacier & Waterton Lakes')).toBe('Glacier');
    expect(shortPlaceName('Buenos Aires')).toBe('Buenos Aires');
  });
});
