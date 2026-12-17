import { placeLocation } from '@/lib/places/locations';

/**
 * The nine parts of the world a traveler can leave in or out ("Where in the world" in the trip settings): the same nine as "Where have you
 * been?" and My stamps (owner, 16 Dec 2026, basics mockups: "let's do b"; "I like Australia & the pacific better than oceania"). Each place
 * belongs to exactly one, worked out from its country (or US state) and, for the two countries that span continents, from where it actually is.
 * A part turned off hides its places (owner, same day: "I think continent SHOULD turn off, just not place type").
 */
export type RegionKey = 'can' | 'us' | 'mca' | 'sa' | 'eu' | 'af' | 'as' | 'oc' | 'an';

export const REGION_KEYS: RegionKey[] = ['can', 'us', 'mca', 'sa', 'eu', 'af', 'as', 'oc', 'an'];

export const REGION_LABELS: Record<RegionKey, string> = {
  can: 'Canada',
  us: 'US',
  mca: 'Mexico, Central America & Caribbean',
  sa: 'South America',
  eu: 'Europe',
  af: 'Africa',
  as: 'Asia',
  oc: 'Australia & the Pacific',
  an: 'Antarctica',
};

/** One line under each part on the continents control. */
export const REGION_SUB: Record<RegionKey, string> = {
  can: 'Canada',
  us: 'incl. Alaska and Hawaii',
  mca: 'Mexico, Central America, the Caribbean',
  sa: 'South America',
  eu: 'incl. Turkey (Istanbul), Georgia, western Russia',
  af: 'incl. Egypt',
  as: 'incl. the Middle East',
  oc: 'Australia, New Zealand, Pacific islands',
  an: 'Antarctica',
};

/** "How we draw the lines": shown under the map (HTML-free text with the bold words in **). */
export const REGION_RULES: string[] = [
  '**Mexico, Central America and the Caribbean** are one part; **Puerto Rico** goes with the Caribbean.',
  '**Hawaii and Alaska** count as the US.',
  "**Russia** and **Turkey** are split: Russia west of the Urals and Turkey's Thrace (Istanbul) count as Europe; Siberia, the Far East and Anatolia count as Asia. A place counts by where it really is.",
  '**Armenia, Azerbaijan, Georgia and Cyprus** count as Europe. The **Middle East** counts as Asia, and **Egypt** as Africa.',
  '**Pacific islands** (Fiji, Palau, Papua New Guinea, French Polynesia) go with Australia & the Pacific.',
];

const CODES: Record<RegionKey, string[]> = {
  can: ['CAN'],
  us: [],
  mca: ['MEX', 'CRI', 'GTM', 'NIC', 'PAN', 'BLZ', 'CUB', 'JAM', 'BHS', 'BRB', 'DOM', 'ABW', 'TCA'],
  sa: ['ARG', 'CHL', 'ECU', 'BRA', 'PER', 'COL', 'BOL', 'FLK'],
  eu: ['PRT', 'ITA', 'NLD', 'ESP', 'DEU', 'GBR', 'FRA', 'GRC', 'HRV', 'HUN', 'DNK', 'ISL', 'IRL', 'CZE', 'FIN', 'NOR', 'CHE', 'AUT', 'GEO'],
  af: ['BWA', 'ETH', 'GHA', 'KEN', 'MDG', 'MAR', 'NAM', 'RWA', 'SYC', 'TZA', 'UGA', 'ZAF', 'ZMB', 'ZWE', 'MUS', 'EGY'],
  as: ['BTN', 'KHM', 'CHN', 'IND', 'IDN', 'JPN', 'KGZ', 'LAO', 'MDV', 'MYS', 'MNG', 'MMR', 'NPL', 'PAK', 'PHL', 'SGP', 'KOR', 'LKA', 'TWN', 'VNM', 'UZB', 'JOR', 'ARE', 'THA'],
  oc: ['AUS', 'NZL', 'FJI', 'PLW', 'PNG', 'PYF'],
  an: ['ATA'],
};

/** The six parts saved before 16 Dec 2026, as the nine they became (a saved choice keeps every place it used to allow). */
const OLD_KEYS: Record<string, RegionKey[]> = { na: ['can', 'us', 'mca'], csa: ['mca', 'sa'] };

/** A saved list of parts, old or new, as today's keys in order. Anything unknown is dropped. */
export function cleanContinents(raw: unknown): RegionKey[] {
  if (!Array.isArray(raw)) return [];
  const want = new Set<string>();
  for (const k of raw) if (typeof k === 'string') for (const n of OLD_KEYS[k] ?? [k]) want.add(n);
  // Six old parts all on meant "everywhere"; Antarctica had no part then, so it comes along.
  if (['na', 'csa', 'eu', 'af', 'as', 'oc'].every((k) => (raw as unknown[]).includes(k))) want.add('an');
  return REGION_KEYS.filter((k) => want.has(k));
}

const BY_CODE = new Map<string, RegionKey>(REGION_KEYS.flatMap((k) => CODES[k].map((c) => [c, k] as [string, RegionKey])));

/** The part of the world of a place from its country code (ISO alpha-3) or US state, and where it is. Null = a code not listed. */
export function regionOfPlace(loc: { type: 'country' | 'us-state'; code: string }, at: { lat: number; lon: number }): RegionKey | null {
  if (loc.type === 'us-state') return loc.code === 'PR' ? 'mca' : 'us';
  if (loc.code === 'TUR') return at.lon <= 29.05 && at.lat >= 40.6 ? 'eu' : 'as';
  if (loc.code === 'RUS') return at.lon > -100 && at.lon < 60 ? 'eu' : 'as';
  return BY_CODE.get(loc.code) ?? null;
}

/** Place id to region, for every place that has coordinates. Built on the server and sent to the screens. */
export function regionsForPlaces(coords: Record<string, { lat: number; lon: number }>): Record<string, RegionKey | null> {
  const out: Record<string, RegionKey | null> = {};
  for (const [id, at] of Object.entries(coords)) out[id] = regionOfPlace(placeLocation(id), at);
  return out;
}

/** True when every region is on, which means "no preference". */
export const allRegions = (on: readonly RegionKey[]): boolean => on.length === 0 || REGION_KEYS.every((k) => on.includes(k));

/** Whether a place stays when only these parts are on. With all on, everything stays (even a place with no part). */
export function regionAllows(on: readonly RegionKey[], region: RegionKey | null | undefined): boolean {
  if (allRegions(on)) return true;
  return !!region && on.includes(region);
}
