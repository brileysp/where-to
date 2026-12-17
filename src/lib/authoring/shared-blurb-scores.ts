/**
 * S23 (owner, 17 Dec 2026, on the Skiing pilot: "the blurbs are good but the scores are really bad"): months that share one text state
 * one condition (W29), so they score alike. Vermont had January to March under one "peak" text at 7.9, 7.8 and 7.2; Seoul had January and
 * February under one text at 3.8 and 3.1. A gap over MAX_SHARED_SPREAD means the text or the scores are wrong: split the text, or level them.
 */
export const MAX_SHARED_SPREAD = 0.3;

/** months: twelve scores, January first. groups: the month texts, each with its months as 1 to 12. */
export function sharedBlurbSpreadProblems(months: readonly number[], groups: readonly { months: readonly number[] }[], max = MAX_SHARED_SPREAD): string[] {
  const out: string[] = [];
  for (const g of groups) {
    if (g.months.length < 2) continue;
    const v = g.months.map((m) => months[m - 1]);
    const spread = Math.round((Math.max(...v) - Math.min(...v)) * 10) / 10;
    if (spread > max) out.push(`months ${g.months.join(', ')} share one text but score ${v.map((x) => x.toFixed(1)).join(', ')} (a ${spread.toFixed(1)} gap; at most ${max})`);
  }
  return out;
}
