/**
 * The months booking ahead matters for hiking (owner, 5 Dec 2026: "do your rec": Glacier showed "Needs booking ahead" in December). They are
 * the busy months: the months whose Hiking score is at least BUSY_SHARE of the place's best month. Stored as the hiking column bookingMonths
 * (month keys, January first) for places whose booking is 'weeks' or 'months'; question hiking.q4 reads it with the traveler's month.
 */
export const BUSY_SHARE = 0.7;
const KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

export function bookingMonths(monthly: readonly number[]): string[] {
  const peak = Math.max(...monthly);
  if (!(peak > 0)) return [];
  return KEYS.filter((_, i) => monthly[i] >= BUSY_SHARE * peak);
}
