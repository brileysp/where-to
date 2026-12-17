import { DEFAULT_MATCH_SETTINGS, type MatchSettings } from '@/lib/scoring/matchSettings';
import { estimateFlightHours, milesBetween } from './airports';
import type { Origin } from './origin';
import { daysFor, flightLimitFor, lengthFactor, lengthTier, travelHours, type LengthTier, type TripLength } from './trip-length';
import { allRegions, regionAllows, type RegionKey } from './regions';
import { placeTypeAllows } from './place-types';

/**
 * What the trip settings do to the places, in one place so the shortlist, the full results page and the settings sheet agree:
 *   - Trip length ranks a place lower when the flights would eat the trip, and much lower when the flight is over the limit for that length
 *     (a long weekend or a week; `factors`, never hides a place). Long flights count a stop.
 *   - Continents leave out places in regions the traveler turned off (`leftOut`).
 *   - Kinds of place mark down places that have none of the kinds still on (`kindFactors`, `kindsOff`): they sink but still show (owner, 16 Dec 2026:
 *     "I think continent SHOULD turn off, just not place type. for place type, let's do 20% and use B.").
 * The flight-hour limit is separate (applyFlightLimit in shortlist.ts) because it also says why a place was set aside.
 */

export interface TripAdjustInput {
  coords: Record<string, { lat: number; lon: number }>;
  regions: Record<string, RegionKey | null>;
  origin: Origin | null;
  length: TripLength | null;
  continents: readonly RegionKey[];
  /** Place id to its setting tags, and the kinds of place left on (empty or missing = all). */
  settingTags?: Record<string, readonly string[]>;
  placeTypes?: readonly string[];
  settings?: MatchSettings;
}

export interface TripAdjust {
  /** Place id to what the place keeps of its score for the trip length (only places below 1). */
  factors: Record<string, number>;
  /** Place id to how the flights fit the trip length, for the "How long" card. Empty without a home or a length. */
  tiers: Record<string, LengthTier>;
  /** Place id to flying hours one way from home. */
  hours: Record<string, number>;
  /** Ids of places in regions that are turned off. */
  leftOut: Set<string>;
  /** Place id to what it keeps because none of its kinds is still on (only those places). */
  kindFactors: Record<string, number>;
  /** Place id to its kinds that are turned off (every kind it has), for the place page's explanation. */
  kindsOff: Record<string, string[]>;
  /** Places whose flight is over the limit for the trip length (docked, still shown). */
  overLimit: Set<string>;
}

export function tripAdjust(a: TripAdjustInput): TripAdjust {
  const s = a.settings ?? DEFAULT_MATCH_SETTINGS;
  const days = daysFor(a.length);
  const out: TripAdjust = { factors: {}, tiers: {}, hours: {}, leftOut: new Set(), kindFactors: {}, kindsOff: {}, overLimit: new Set() };
  const limit = flightLimitFor(a.length, s);
  const filtering = !allRegions(a.continents);
  for (const [id, at] of Object.entries(a.coords)) {
    if (a.origin) {
      const h = travelHours(estimateFlightHours(milesBetween(a.origin, at)), s);
      out.hours[id] = h;
      if (days) {
        out.tiers[id] = lengthTier(days, h, s);
        let f = lengthFactor(days, h, s);
        if (limit && h > limit) {
          f = Math.min(f, s.keepIfOverTripLimit);
          out.tiers[id] = 'far';
          out.overLimit.add(id);
        }
        if (f < 1) out.factors[id] = f;
      }
    }
  }
  // A place with no coordinates still has a region (it comes from its country), so the continents filter reads the region map, not the coordinates.
  for (const id of Object.keys(a.regions)) if (filtering && !regionAllows(a.continents, a.regions[id])) out.leftOut.add(id);
  if (a.settingTags) for (const [id, tags] of Object.entries(a.settingTags)) if (!placeTypeAllows(a.placeTypes, tags)) { out.kindFactors[id] = s.keepIfKindOff; out.kindsOff[id] = [...tags]; }
  return out;
}

