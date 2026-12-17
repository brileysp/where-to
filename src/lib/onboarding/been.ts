import type { StampsRegion } from '@/lib/scoring/continents';

/**
 * "Where have you been?" (owner, 15 Dec 2026, round 6 note r6-been: "build this in to the onboarding flow! Build it into both styles"). One
 * optional screen in the "You" part: nine buttons, the same nine pages as My stamps. The picks decide which passport pages open the first time
 * My stamps is opened; the rest fold to one line. Nothing is pre-picked ("i don't want the home stamp") and no score changes.
 *
 * Grid order (owner, round 5 note r5-been): Europe in the middle, Africa middle right, Oceania bottom middle, Antarctica bottom right; the other
 * five placed to read roughly like a map (the Americas down the left, the US top middle, Asia top right).
 */
export const BEEN_REGIONS: { key: StampsRegion; label: string; emoji: string }[] = [
  { key: 'Canada', label: 'Canada', emoji: '🍁' },
  { key: 'US', label: 'US', emoji: '🗽' },
  { key: 'Asia', label: 'Asia', emoji: '🏯' },
  { key: 'Mexico, Central America and Caribbean', label: 'Mexico, Central America & Caribbean', emoji: '🌴' },
  { key: 'Europe', label: 'Europe', emoji: '🏰' },
  // "pick a new emoji for africa (elephant?)" (r5-been)
  { key: 'Africa', label: 'Africa', emoji: '🐘' },
  { key: 'South America', label: 'South America', emoji: '🦙' },
  // "I like Australia & the pacific better than oceania" (owner, 16 Dec 2026).
  { key: 'Oceania', label: 'Australia & the Pacific', emoji: '🦘' },
  { key: 'Antarctica', label: 'Antarctica', emoji: '🐧' },
];

export const BEEN_TITLE = 'Where have you been?';
/** Owner's wording (r5-been): "tap the parts of the world you've been to". */
export const BEEN_SUB = 'Tap the parts of the world you’ve been to.';

/** Only the nine known regions, each once, in grid order. Anything else (an old or tampered saved value) is dropped. */
export function cleanBeen(v: unknown): StampsRegion[] {
  if (!Array.isArray(v)) return [];
  return BEEN_REGIONS.map((r) => r.key).filter((k) => v.includes(k));
}

/**
 * Which passport pages open when My stamps opens. A page opens when its region was picked on "Where have you been?" or it already holds a stamp;
 * every other page folds to one line. `picked` is undefined when the question was never asked (a trip started before it existed): then every
 * page opens, as before.
 */
export function openPassportPages(picked: readonly string[] | undefined, stampedRegions: Iterable<string>): Set<string> | null {
  if (picked === undefined) return null;
  const open = new Set<string>(picked);
  for (const r of stampedRegions) open.add(r);
  return open;
}
