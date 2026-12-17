/**
 * Whether the lens the list is judged by has changed between two renders of the results list: a different interest or month changes
 * places' scores, while a filter (Hide visited, Show saved, a part of the world) only takes places in or out and changes no score.
 * The Departures score boards spin only on a lens change (owner, 13 Dec 2026: "when a user clicks "hide visited" or "show saved" the
 * numbers should never spin. those are just filters"). Both maps are place id -> score, over every ranked place, not just the shown ones.
 */
export function lensChanged(before: ReadonlyMap<string, number>, now: ReadonlyMap<string, number>): boolean {
  for (const [id, score] of now) {
    const was = before.get(id);
    if (was != null && Math.abs(was - score) > 1e-9) return true;
  }
  return false;
}
