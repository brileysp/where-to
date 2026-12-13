import { describe, expect, it } from 'vitest';
import { PLACE } from '@/lib/places/keys.generated';
import SIMILAR from '@/lib/places/similar-places.json';
import { compareSimilar, comparePrice, myInterestKeys, pricierSide, similarPlaceIds, SIMILAR_PER_ROW } from '@/lib/scoring/similar-places';
import { DEFAULT_MATCH_SETTINGS, MATCH_SETTING_FIELDS, mergeMatchSettings } from '@/lib/scoring/matchSettings';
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

describe('card rules (owner, 12 Dec 2026 mockups)', () => {
  const mine = ['streetFood', 'museumsArt', 'architecture', 'wineSpirits', 'nightlife'];
  // Real October scores from the Rioja mockup.
  const rioja = place('Rioja', { streetFood: flat(6.9), museumsArt: flat(4.6), architecture: flat(7.7), wineSpirits: flat(9.7), nightlife: flat(5.4) });
  const tuscany = place('Tuscany', { streetFood: flat(8.2), museumsArt: flat(8.8), architecture: flat(9.15), wineSpirits: flat(9.7), nightlife: flat(4.5) });
  const basque = place('Basque Country', { streetFood: flat(8.5), museumsArt: flat(8.1), architecture: flat(7.6), wineSpirits: flat(7.9), nightlife: flat(6.0) });
  const douro = place('Douro Valley & Porto', { streetFood: flat(5.9), museumsArt: flat(6.3), architecture: flat(7.7), wineSpirits: flat(9.4), nightlife: flat(6.0) });

  it('shows an interest when either place scores 5 or more: Tuscany wins Street Food even though Rioja is at 6.9', () => {
    const c = compareSimilar(rioja, tuscany, 9, KEYS, mine);
    expect(c.theirs.map((x) => x.key)).toEqual(['streetFood', 'museumsArt', 'architecture']);
    expect(c.ours.map((x) => x.key)).toEqual(['nightlife']); // 5.4 against 4.5
  });

  it('the same win rule both ways: Tuscany\'s 1.43-point Architecture lead is a win (it used to need 1.5 for the other place)', () => {
    expect(compareSimilar(rioja, tuscany, 9, KEYS, mine).theirs.map((x) => x.key)).toContain('architecture');
  });

  it('a gap of 0.7 or less is about even; anything bigger is a win ("Let\'s do .7 or less = tie")', () => {
    const d = compareSimilar(rioja, douro, 9, KEYS, mine);
    expect(d.tie.map((x) => x.key)).toEqual(['architecture', 'wineSpirits', 'nightlife']); // 0.0, 0.3, 0.6
    expect(d.theirs.map((x) => x.key)).toEqual(['museumsArt']);
    expect(d.ours.map((x) => x.key)).toEqual(['streetFood']); // 6.9 against 5.9
    const a = place('A', { hiking: flat(8.0) });
    expect(compareSimilar(a, place('B', { hiking: flat(8.7) }), 6, KEYS, ['hiking']).tie).toHaveLength(1);
    expect(compareSimilar(a, place('B', { hiking: flat(8.8) }), 6, KEYS, ['hiking']).theirs).toHaveLength(1);
  });

  it('the tie gap is the admin\'s number: at 0.5, Basque Country\'s 6.0 against 5.4 for nightlife becomes a win', () => {
    expect(compareSimilar(rioja, basque, 9, KEYS, mine).tie.map((x) => x.key)).toContain('nightlife');
    expect(compareSimilar(rioja, basque, 9, KEYS, mine, { tieGap: 0.5 }).theirs.map((x) => x.key)).toContain('nightlife');
  });

  it('the tie gap is an admin setting that starts at 0.7', () => {
    expect(DEFAULT_MATCH_SETTINGS.similarTieGap).toBe(0.7);
    expect(MATCH_SETTING_FIELDS.find((f) => f.key === 'similarTieGap')).toBeTruthy();
    expect(mergeMatchSettings({ similarTieGap: 0.9 }).similarTieGap).toBe(0.9);
    expect(mergeMatchSettings({ similarTieGap: 9 }).similarTieGap).toBe(0.7); // out of range falls back
  });

  it('shows up to 6 icons a row, so none of a traveler\'s six interests is dropped (was 3)', () => {
    expect(SIMILAR_PER_ROW).toBe(6);
    const six = ['wildlifeViewing', 'diving', 'geologyVolcanoes', 'beachesSwimming', 'hiking', 'birding'];
    const here = place('Here', Object.fromEntries(six.map((k) => [k, flat(9.5)])));
    const there = place('There', Object.fromEntries(six.map((k) => [k, flat(4.5)])));
    expect(compareSimilar(here, there, 6, KEYS, six).ours).toHaveLength(6);
  });
});

describe('price tag', () => {
  it('goes only on the place that costs more, with "much" for big gaps, and nowhere when prices are similar', () => {
    const samarkand = place('Samarkand', {}, { cost: ['$', '$$'] });
    expect(comparePrice(samarkand, place('Tbilisi', {}, { cost: ['$', '$$$$'] }))).toBe('pricier');
    expect(comparePrice(samarkand, place('Rajasthan', {}, { cost: ['$', '$$$$$'] }))).toBe('muchPricier');
    expect(comparePrice(samarkand, place('Ladakh', {}, { cost: ['$', '$$$'] }))).toBe('similar');
    expect(pricierSide('pricier')).toEqual({ side: 'there', much: false });
    expect(pricierSide('muchPricier')).toEqual({ side: 'there', much: true });
    expect(pricierSide('cheaper')).toEqual({ side: 'here', much: false });
    expect(pricierSide('muchCheaper')).toEqual({ side: 'here', much: true });
    expect(pricierSide('similar')).toBeNull();
    expect(pricierSide(null)).toBeNull();
  });
  it('shows no price tag when a place has no price range', () => {
    expect(comparePrice(place('A', {}), place('B', {}, { cost: ['$', '$$'] }))).toBeNull();
  });
});

describe('cards only offer places the traveler can open (whole-app review, 12 Dec 2026)', () => {
  it('a specialist place their interests do not unlock is left out, the same rule the list uses', async () => {
    const { isVisibleForWeights } = await import('@/lib/scoring/gating');
    const gated = { ...place('Gated', {}), gated: true, gatedInterests: ['diving'] };
    expect(isVisibleForWeights(gated, { diving: 2 })).toBe(false);
    expect(isVisibleForWeights(gated, { diving: 8 })).toBe(true);
    const src = (await import('node:fs')).readFileSync('src/components/results/SimilarPlaces.tsx', 'utf8');
    expect(src).toContain('isVisibleForWeights(p, weights ?? {})');
  });
});

describe('Off season (owner, 12 Dec 2026, answer cr-offseason)', () => {
  it('uses the card bar of 5 and only the traveler\'s interests, so a card never says Wins for and Off season at once', () => {
    const here = place('Here', { hiking: flat(5), museumsArt: flat(9) });
    const there = place('There', { hiking: flat(6.5), museumsArt: flat(9) });
    const c = compareSimilar(here, there, 6, KEYS, ['hiking']);
    expect(c.theirs.map((x) => x.key)).toEqual(['hiking']);
    expect(c.offSeason).toBe(false);
    const quiet = place('Quiet', { hiking: flat(4), museumsArt: flat(9) });
    expect(compareSimilar(here, quiet, 6, KEYS, ['hiking']).offSeason).toBe(true); // her interest is under 5 there; the old rule said no, because museums (not hers) score 9
  });
});
