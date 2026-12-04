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
 *   - Kinds of place leave out places that have none of the kinds still on (`leftOut`, `leftOutKinds`).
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
  /** Ids of places in regions that are turned off, or that are none of the kinds left on. */
  leftOut: Set<string>;
  /** Just the ones left out by kind. */
  leftOutKinds: Set<string>;
  /** Places whose flight is over the limit for the trip length (docked, still shown). */
  overLimit: Set<string>;
}

export function tripAdjust(a: TripAdjustInput): TripAdjust {
  const s = a.settings ?? DEFAULT_MATCH_SETTINGS;
  const days = daysFor(a.length);
  const out: TripAdjust = { factors: {}, tiers: {}, hours: {}, leftOut: new Set(), leftOutKinds: new Set(), overLimit: new Set() };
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
  if (a.settingTags) for (const [id, tags] of Object.entries(a.settingTags)) if (!placeTypeAllows(a.placeTypes, tags)) { out.leftOut.add(id); out.leftOutKinds.add(id); }
  return out;
}

/**
 * The line under the list that says how many places Where in the world and What kind of place left out, or null when they left out none.
 * `ids` are the places that could be on the list; `leftOut` holds both kinds of miss and `leftOutKinds` only the kind-of-place ones.
 */
export function leftOutText(ids: readonly string[], leftOut: ReadonlySet<string>, leftOutKinds: ReadonlySet<string>): string | null {
  const out = ids.filter((id) => leftOut.has(id));
  if (!out.length) return null;
  const byKind = out.some((id) => leftOutKinds.has(id));
  const byWhere = out.some((id) => !leftOutKinds.has(id));
  const what = byKind && byWhere ? 'Where in the world and What kind of place' : byKind ? 'What kind of place' : 'Where in the world';
  return `${out.length} place${out.length === 1 ? '' : 's'} left out by ${what}`;
}
