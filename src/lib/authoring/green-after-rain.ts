/**
 * Standard S16 (owner, 6 Dec 2026): "i dont want the actual rainy season to score higher if its considered a worse time to be there.
 * def no monsoons. im really talking about right after the rainy season ... when the landscape is lush but its not very rainy ...
 * would be only a slight score boost."
 *
 * A Scenic Landscapes green boost may only raise months that are (1) not rainy (under 100 mm in the place's climate table) and
 * (2) within the three months right after the last rainy month of the wet season, and only by a little (0.3 at most).
 */
export const RAINY_MM = 100;
export const POST_RAIN_WINDOW = 3;
export const MAX_GREEN_BOOST = 0.3;
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Months (0-11) that fall within the window right after a rainy month ends a run of rainy months. */
export function postRainMonths(rainMm: number[]): Set<number> {
  const out = new Set<number>();
  for (let i = 0; i < 12; i++) {
    const wetEnds = rainMm[i] >= RAINY_MM && rainMm[(i + 1) % 12] < RAINY_MM;
    if (!wetEnds) continue;
    for (let k = 1; k <= POST_RAIN_WINDOW; k++) {
      const j = (i + k) % 12;
      if (rainMm[j] >= RAINY_MM) break;
      out.add(j);
    }
  }
  return out;
}

/** Problems with a proposed green boost: every raised month must be dry, right after the rains, and raised by 0.3 or less. */
export function greenBoostProblems(rainMm: number[], before: number[], after: number[]): string[] {
  const post = postRainMonths(rainMm);
  const out: string[] = [];
  for (let i = 0; i < 12; i++) {
    const up = Math.round((after[i] - before[i]) * 10) / 10;
    if (up <= 0) continue;
    if (rainMm[i] >= RAINY_MM) out.push(`${M[i]} is raised but is a rainy month (${rainMm[i]} mm)`);
    else if (!post.has(i)) out.push(`${M[i]} is raised but is not within ${POST_RAIN_WINDOW} months after the rains`);
    if (up > MAX_GREEN_BOOST) out.push(`${M[i]} is raised by ${up}, more than ${MAX_GREEN_BOOST}`);
  }
  return out;
}
