import { describe, expect, it } from 'vitest';
import { tripAdjust } from '@/lib/onboarding/trip-adjust';
import { flightLimitFor, travelHours } from '@/lib/onboarding/trip-length';
import { DEFAULT_MATCH_SETTINGS, matchSettingsProblem } from '@/lib/scoring/matchSettings';

// Owner, 30 Nov 2026: "I said I had a long weekend from SFO and it said vietnam." A flight over the limit for the trip length docks the place hard,
// but it still shows lower down.
const SFO = { lat: 37.62, lon: -122.38, label: 'SFO' };
const coords = {
  cabo: { lat: 23.0, lon: -109.7 },
  maui: { lat: 20.8, lon: -156.3 },
  tokyo: { lat: 35.7, lon: 139.7 },
  lisbon: { lat: 38.7, lon: -9.1 },
  vietnam: { lat: 10.8, lon: 106.7 },
};
const run = (length: 'wk' | '1w' | '2w') => tripAdjust({ coords, regions: {}, origin: SFO, length, continents: [] });

describe('flight limit by trip length', () => {
  it('docks Asia and Europe hard on a long weekend from SFO, and leaves Mexico and Hawaii alone', () => {
    const a = run('wk');
    expect(a.factors.vietnam).toBeLessThanOrEqual(DEFAULT_MATCH_SETTINGS.keepIfOverTripLimit);
    expect(a.factors.tokyo).toBeLessThanOrEqual(DEFAULT_MATCH_SETTINGS.keepIfOverTripLimit);
    expect(a.factors.lisbon).toBeLessThanOrEqual(DEFAULT_MATCH_SETTINGS.keepIfOverTripLimit);
    expect(a.factors.cabo).toBeUndefined();
    expect(a.factors.maui).toBeUndefined();
    expect([...a.overLimit].sort()).toEqual(['lisbon', 'tokyo', 'vietnam']);
    expect(a.leftOut.size).toBe(0); // docked, never hidden
  });
  it('on a week, only places past 14 hours (with the stop) are docked by the limit', () => {
    const a = run('1w');
    expect(a.overLimit.has('vietnam')).toBe(true);
    expect(a.overLimit.has('tokyo')).toBe(false);
    expect(a.overLimit.has('lisbon')).toBe(false);
  });
  it('has no limit for two weeks or more', () => {
    expect(run('2w').overLimit.size).toBe(0);
    expect(flightLimitFor('2w')).toBe(0);
    expect(flightLimitFor(null)).toBe(0);
  });
  it('adds a stop to long flights only', () => {
    expect(travelHours(9)).toBe(9);
    expect(travelHours(16)).toBe(18);
  });
  it('the default numbers pass the settings check', () => {
    expect(matchSettingsProblem(DEFAULT_MATCH_SETTINGS)).toBeNull();
  });
});
