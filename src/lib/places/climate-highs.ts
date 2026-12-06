import overrides from '../../../scripts/data/climate-highs-overrides.json';

/**
 * A place's twelve afternoon highs for the weather band: the climate-table highs from Sunbathing, unless the station there is not where most
 * visitors are (scripts/data/climate-highs-overrides.json; owner, 5 Dec 2026: Petra & Wadi Rum used Aqaba, Kruger used Mbombela).
 */
export function bandHighs(placeId: string, sunbathingHighs: number[] | null): number[] | null {
  const o = (overrides as Record<string, unknown>)[placeId] as { highs?: number[] } | undefined;
  return o?.highs?.length === 12 ? o.highs : sunbathingHighs;
}
