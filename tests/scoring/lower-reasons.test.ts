import { describe, expect, it } from 'vitest';
import { lowerReasons, seasonReason } from '@/lib/scoring/matchExplainer';
import { allBandsSelected } from '@/lib/scoring/constants';
import { farForLabel } from '@/lib/onboarding/trip-length';
import type { ScoredDestination } from '@/lib/scoring/types';

// Owner, 2 Dec 2026: the place page says simply why a place scores lower — "far for a long weekend", "far for a week",
// "pricier than you want", "more crowded than you want" — and list cards say nothing.
const place = (over: Partial<ScoredDestination> = {}) =>
  ({ budgetBands: ['luxury'], vibeBands: ['easygoing'], physicalBands: ['easy'], weatherBand: new Array(12).fill('warm'), peak: [7], low: [1], peakIntensity: 'extreme', priceSwing: 'extreme', ...over }) as unknown as ScoredDestination;

describe('plain reasons a place scores lower', () => {
  it('names the trip length', () => {
    expect(farForLabel('wk')).toBe('Far for a long weekend');
    expect(farForLabel('1w')).toBe('Far for a week');
  });

  it('says more crowded for an off-peak traveler in a peak month, nothing in a quiet one', () => {
    expect(seasonReason(place(), 6, 0.25)).toBe('More crowded than you want');
    expect(seasonReason(place(), 0, 0.25)).toBeNull();
    expect(seasonReason(place(), 6, 0)).toBeNull();
  });

  it('says quieter for a peak traveler in a dead month', () => {
    expect(seasonReason(place(), 0, -0.25)).toBe('Quieter than you want');
  });

  it('lists trip, budget and crowds together without repeats', () => {
    const bands = { ...allBandsSelected(), budget: ['basic'] };
    expect(lowerReasons(place(), 6, bands, 0.25, ['Far for a week'])).toEqual(['Far for a week', 'Pricier than you want', 'More crowded than you want']);
  });
});
