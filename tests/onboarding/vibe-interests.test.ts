import { describe, expect, it } from 'vitest';
import { DEFAULT_START_INTERESTS, interestsFromVibes, startingInterests, topsFromVibes } from '@/lib/onboarding/vibe-interests';
import { VIBES } from '@/lib/onboarding/vibes';

const any = () => true;

describe('interests from photo picks', () => {
  it('takes the first interest of each photo before any second ones', () => {
    expect(interestsFromVibes(['beach', 'old'], any)).toEqual(['beachesSwimming', 'historyArchaeology', 'sunbathing', 'museumsArt', 'architecture']);
  });
  it('never gives more than the maximum', () => {
    expect(interestsFromVibes(['beach', 'food', 'hotel', 'trail', 'old', 'night', 'wild'], any, 5)).toHaveLength(5);
    expect(interestsFromVibes(['beach'], any, 1)).toEqual(['beachesSwimming']);
  });
  it('skips interests that are not allowed (specialist tier, or without questions)', () => {
    expect(interestsFromVibes(['beach'], (k) => k !== 'beachesSwimming')).toEqual(['sunbathing']);
  });
  it('does not repeat an interest two photos share', () => {
    const r = interestsFromVibes(['trail', 'quiet'], any, 5);
    expect(new Set(r).size).toBe(r.length);
    expect(r.filter((k) => k === 'scenicLandscapes')).toHaveLength(1);
  });
  it('ignores photos it does not know and gives nothing for no photos', () => {
    expect(interestsFromVibes(['nope'], any)).toEqual([]);
    expect(interestsFromVibes([], any)).toEqual([]);
  });
  it('falls back to the common interests when there are no photo picks', () => {
    expect(startingInterests([], any)).toEqual(DEFAULT_START_INTERESTS);
    expect(startingInterests([], (k) => k !== 'streetFood')).toEqual(DEFAULT_START_INTERESTS.filter((k) => k !== 'streetFood'));
    expect(startingInterests(['night'], any)).toEqual(['nightlife', 'festivals']);
  });
  it('every photo but "Total quiet" points at least one interest, and its first one is its Top', () => {
    for (const v of VIBES.filter((x) => x.key !== 'quiet')) {
      expect(v.interests.length).toBeGreaterThan(0);
      expect(v.top).toBe(v.interests[0]);
    }
  });
});

import { peakAfterVibes } from '@/lib/onboarding/vibes';

describe('"Total quiet" nudges Crowds & prices (owner, 2 Dec 2026)', () => {
  it('moves a setting still at its start one step toward off peak', () => {
    expect(peakAfterVibes(2, 2, ['quiet'], false)).toEqual({ peak: 3, nudged: true });
    expect(peakAfterVibes(2, 2, ['beach'], false)).toEqual({ peak: 2, nudged: false });
  });
  it('never overrides a step the traveler chose, and takes its step back when the photo is dropped', () => {
    expect(peakAfterVibes(0, 2, ['quiet'], false)).toEqual({ peak: 0, nudged: false });
    expect(peakAfterVibes(3, 2, ['beach'], true)).toEqual({ peak: 2, nudged: false });
    expect(peakAfterVibes(3, 2, ['quiet'], true)).toEqual({ peak: 3, nudged: true });
  });
});

import { photoWeights } from '@/lib/onboarding/vibe-interests';
import { MAX_VIBES, VIBES as ALL_VIBES, vibeBandsAfterVibes } from '@/lib/onboarding/vibes';

describe('photo picks after the audit (owner, 2 Dec 2026)', () => {
  const like = (ks: string[]) => Object.fromEntries(ks.map((k) => [k, 'like']));
  const pull = (w: Record<string, number>, ks: string[]) => ks.reduce((s, k) => s + (w[k] / 5) ** 2, 0);
  it('allows up to four photos', () => expect(MAX_VIBES).toBe(4));
  it('gives every photo the same pull, whatever its list length or tap order', () => {
    // Nights (2 interests) + lunches (3 interests): before, lunches had 3 of 5 equal weights.
    const w = photoWeights(['night', 'food'], like(['nightlife', 'streetFood', 'festivals', 'fineDining', 'wineSpirits']), 5)!;
    expect(pull(w, ['nightlife', 'festivals'])).toBeCloseTo(pull(w, ['streetFood', 'fineDining', 'wineSpirits']), 2);
    expect(Math.max(...Object.values(w))).toBe(5);
    expect(Math.min(...Object.values(w))).toBeGreaterThan(3); // above the ranking's floor, so nothing is dropped
  });
  it('keeps one photo at Like for all its interests', () => {
    expect(photoWeights(['beach'], like(['beachesSwimming', 'sunbathing']), 5)).toEqual({ beachesSwimming: 5, sunbathing: 5 });
  });
  it('steps aside when the traveler set the interests themselves', () => {
    expect(photoWeights(['beach'], { beachesSwimming: 'top', sunbathing: 'like' }, 5)).toBeNull();
    expect(photoWeights(['beach'], like(['beachesSwimming', 'golf']), 5)).toBeNull();
  });
  it('"Wild animals up close" is Wildlife only, since Safari folded into it (2 Dec 2026)', () => {
    expect(ALL_VIBES.find((v) => v.key === 'wild')!.interests).toEqual(['wildlifeViewing']);
  });
  it('"Total quiet" keeps Secluded & Quiet and Easygoing & Low-Key (owner, 5 Dec 2026), unless the traveler narrowed Social Vibe', () => {
    const all = ['secluded', 'easygoing', 'lively', 'highenergy'];
    // Secluded only (2 Dec) dropped Barbados, Maui and the Bahamas (tagged easygoing + lively) to about half their score on a beach trip.
    expect(vibeBandsAfterVibes(all, all, ['quiet'], false)).toEqual({ bands: ['secluded', 'easygoing'], narrowed: true });
    expect(vibeBandsAfterVibes(['lively'], all, ['quiet'], false)).toEqual({ bands: ['lively'], narrowed: false });
    expect(vibeBandsAfterVibes(['secluded'], all, ['beach'], true)).toEqual({ bands: all, narrowed: false });
  });
});

describe('photo picks give Top interests (owner, 5 Dec 2026)', () => {
  it('the February beach case: Beaches, Street Food and Luxury Hotels are Top; "Total quiet" adds nothing', () => {
    const picks = ['beach', 'food', 'hotel', 'quiet'];
    const chosen = interestsFromVibes(picks, any);
    expect(chosen).not.toContain('scenicLandscapes');
    expect(topsFromVibes(picks, chosen)).toEqual(['beachesSwimming', 'streetFood', 'luxuryHotels']);
  });
  it('the recommended Top for each photo', () => {
    const top = Object.fromEntries(VIBES.map((v) => [v.key, v.top ?? null]));
    expect(top).toEqual({ beach: 'beachesSwimming', food: 'streetFood', hotel: 'luxuryHotels', trail: 'hiking', old: 'historyArchaeology', night: 'nightlife', wild: 'wildlifeViewing', quiet: null });
  });
  it('"Total quiet" brings in no interests; picked alone, the common starting interests stand in', () => {
    expect(VIBES.find((v) => v.key === 'quiet')!.interests).toEqual([]);
    expect(startingInterests(['quiet'], any)).toEqual(DEFAULT_START_INTERESTS);
  });
  it('a Top that was not allowed in (for example no questions yet) is not made Top', () => {
    expect(topsFromVibes(['beach'], ['sunbathing'])).toEqual([]);
  });
});
