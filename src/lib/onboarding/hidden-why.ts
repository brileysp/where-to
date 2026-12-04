/** Why a place is hidden from a trip's list, in the traveler's words. Shared by the shortlist and the full results page (4 Dec 2026). */
export const HIDDEN_WHY = {
  region: 'Not in a part of the world you picked',
  kind: 'Not a kind of place you picked',
  flight: 'Longer flight than your limit',
} as const;

/** The one line under a list (owner, 4 Dec 2026: "50 places hidden based on your parameters for this trip"). */
export const hiddenLineText = (n: number) => `${n} place${n === 1 ? '' : 's'} hidden based on your parameters for this trip`;

/** Hidden places grouped by reason, biggest group first, so a long list reads as a few lines. */
export function groupHidden(items: ReadonlyArray<{ name: string; why: string }>): Array<{ why: string; names: string[] }> {
  const by = new Map<string, string[]>();
  for (const it of items) by.set(it.why, [...(by.get(it.why) ?? []), it.name]);
  return [...by.entries()].map(([why, names]) => ({ why, names })).sort((a, b) => b.names.length - a.names.length);
}
