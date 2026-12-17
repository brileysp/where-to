// S22 (owner, 17 Dec 2026): "Look into why TdP looks so good in May and Sept. on about tab", then "yes, fix TDP score data". Camping &
// backcountry, National parks and Landscape photography had no month shape at Torres del Paine, so they sat at a flat 10 from September to May,
// level with high summer, and lifted the About tab's best months into the shut, cold shoulder months.
/** Interests whose months follow a park's season (camps and refuges open, roads and trails passable), not just its scenery. */
export const SEASON_BOUND = ['campingBackcountry', 'nationalParks', 'landscapePhotography'] as const;

/**
 * A place with a low season, where a season-bound interest sits at its own peak in 8 or more months: the shoulder months are scored as high
 * summer. Returns one line per cell.
 */
export function flatShoulderProblems(place: { name: string; low?: number[]; monthly: Record<string, number[] | undefined> }): string[] {
  if (!place.low?.length) return [];
  const out: string[] = [];
  for (const k of SEASON_BOUND) {
    const m = place.monthly[k];
    if (!m) continue;
    const peak = Math.max(...m);
    if (peak < 6) continue;
    const atPeak = m.filter((v) => v >= peak - 0.05).length;
    if (atPeak >= 8) out.push(`${place.name} / ${k}: at its peak (${peak.toFixed(1)}) in ${atPeak} months though it has a low season`);
  }
  return out;
}
