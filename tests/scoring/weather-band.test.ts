import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bandFromHighF, tripWeatherBand, WEATHER_BAND_FROM_F } from '@/lib/scoring/destinations';
import type { ScoringDestination } from '@/lib/scoring/types';

/**
 * The Basics climate picks are checked against the place's real afternoon high (owner, 4 Dec 2026: "fix the hot months"). The old rule
 * guessed from the climate type, so in December the app called 3 places Hot (real highs: 39), Bangkok (90°F) Warm and Venice (47°F) Warm.
 */
const place = (climate: string, highsF: number[] = []) => ({ climate, hot: [], cold: [], highsF }) as unknown as ScoringDestination;
const BANGKOK = [90, 92, 93, 95, 93, 92, 91, 91, 90, 89, 89, 90];
const VENICE = [43, 47, 54, 62, 71, 78, 83, 82, 75, 64, 53, 47];

describe('climate group from the afternoon high', () => {
  it('uses the Basics screen cut-offs', () => {
    expect([49, 50, 69, 70, 84, 85].map(bandFromHighF)).toEqual(['cold', 'cool', 'cool', 'warm', 'warm', 'hot']);
    const hint = readFileSync('src/components/onboarding-v2/screens/EssentialsScreen.tsx', 'utf8');
    expect(hint).toContain(`Cold under ${WEATHER_BAND_FROM_F.cool}°F · Cool ${WEATHER_BAND_FROM_F.cool} to ${WEATHER_BAND_FROM_F.warm - 1} · Warm ${WEATHER_BAND_FROM_F.warm} to ${WEATHER_BAND_FROM_F.hot - 1} · Hot ${WEATHER_BAND_FROM_F.hot} and up`);
  });
  it('Bangkok in December is Hot, Venice in December is Cold', () => {
    expect(tripWeatherBand(place('tropical', BANGKOK), 12)).toBe('hot');
    expect(tripWeatherBand(place('mediterranean', VENICE), 12)).toBe('cold');
    expect(tripWeatherBand(place('mediterranean', VENICE), 7)).toBe('warm');
  });
  it('falls back to the climate-type guess only when no highs are on file', () => {
    expect(tripWeatherBand(place('tropical'), 12)).toBe('warm');
  });
});
