// 13 Dec 2026 (place model stage 1, answer ps-code-to-db): where each place is, read from the place_countries table instead of the hand-kept
// src/lib/scoring/destinationLocations.ts it replaces. The server loads the table (locations-server.ts) and hands the map to the screens, which register it
// here once, the same way interest emoji overrides are registered (setInterestEmojiOverrides). Safe in the browser: no database imports.

/** The place's primary location: a country (ISO alpha-3), or a US state or territory (USPS code) for places in the US. `countries` lists every country it lies in. */
export type PlaceLocation = {
  type: 'country' | 'us-state';
  code: string;
  countries: string[];
  /** Only for a US place that crosses a state line (Great Smoky Mountains: TN, NC): every state, the main one first. My stamps gives each its entry stamp. */
  states?: string[];
};

/** One place_countries row: [place key, country code, state or '' , is primary]. */
export type PlaceCountryRow = readonly [string, string, string, boolean];

let registry: Record<string, PlaceLocation> = {};

/** Builds the map from place_countries rows. A US place shows as its state; a place with no primary row gets its first row. */
export function locationsFromRows(rows: readonly PlaceCountryRow[]): Record<string, PlaceLocation> {
  const by = new Map<string, PlaceCountryRow[]>();
  for (const r of rows) by.set(r[0], [...(by.get(r[0]) ?? []), r]);
  const out: Record<string, PlaceLocation> = {};
  for (const [key, rs] of by) {
    const p = rs.find((r) => r[3]) ?? rs[0];
    const countries = [...new Set([p[1], ...rs.map((r) => r[1])])];
    const states = [...new Set([p[1] === 'USA' ? p[2] : '', ...rs.filter((r) => r[1] === 'USA').map((r) => r[2])].filter(Boolean))];
    out[key] = p[1] === 'USA' && p[2] ? { type: 'us-state', code: p[2], countries, ...(states.length > 1 ? { states } : {}) } : { type: 'country', code: p[1], countries };
  }
  return out;
}

export function setPlaceLocations(map: Record<string, PlaceLocation>): void {
  registry = map;
}

export function hasPlaceLocations(): boolean {
  return Object.keys(registry).length > 0;
}

/** Where a place is. Unknown places (none today: every destination has a row) show as '???' rather than a guessed country. */
export function placeLocation(key: string): PlaceLocation {
  return registry[key] ?? { type: 'country', code: '???', countries: [] };
}

/** True when the place lies (wholly or partly) in this country. */
export function placeInCountry(key: string, countryCode: string): boolean {
  return placeLocation(key).countries.includes(countryCode);
}
