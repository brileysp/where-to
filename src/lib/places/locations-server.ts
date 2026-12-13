// 13 Dec 2026: loads place_countries for the server and registers it (see locations.ts). Cached for a minute; an admin edit clears it.
import { sql } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { locationsFromRows, setPlaceLocations, type PlaceCountryRow, type PlaceLocation } from './locations';

let cache: { at: number; map: Record<string, PlaceLocation> } | null = null;
const TTL_MS = 60_000;

export async function loadPlaceLocations(): Promise<Record<string, PlaceLocation>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.map;
  const r = (await db.execute(sql`select place_key, country_code, subdivision, is_primary from place_countries order by place_key, is_primary desc, country_code, subdivision`)) as unknown as { rows?: Array<Record<string, unknown>> };
  const rows = (r.rows ?? (r as unknown as Array<Record<string, unknown>>)).map((x) => [String(x.place_key), String(x.country_code), String(x.subdivision ?? ''), Boolean(x.is_primary)] as PlaceCountryRow);
  const map = locationsFromRows(rows);
  cache = { at: Date.now(), map };
  setPlaceLocations(map);
  return map;
}

export function clearPlaceLocationsCache(): void {
  cache = null;
}
