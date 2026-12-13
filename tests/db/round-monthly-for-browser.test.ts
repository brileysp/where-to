import { describe, it, expect } from 'vitest';
import { roundMonthlyForBrowser } from '@/lib/db/queries/places';

// Owner's note on answer app-round (13 Dec 2026): "maybe we shorten it to 4 decimal places but we only show 2?"
describe('scores sent to the browser are cut to 4 decimals', () => {
  it('cuts float noise to 4 decimals', () => {
    const out = roundMonthlyForBrowser({ beaches: [4.4399999999999995, 7, 0.123456] });
    expect(out.beaches).toEqual([4.44, 7, 0.1235]);
    expect(JSON.stringify(out)).toBe('{"beaches":[4.44,7,0.1235]}');
  });

  it('a live value like 9.049999999999999 now shows as 9.1, as 9.05 should', () => {
    const v = 9.049999999999999; // seen in the live catalog on 13 Dec 2026
    expect(v.toFixed(1)).toBe('9.0');
    expect(roundMonthlyForBrowser({ k: [v] }).k[0].toFixed(1)).toBe('9.1');
  });

  it('leaves blanks and the other interests alone', () => {
    const blanks = [null, 5] as unknown as number[];
    expect(roundMonthlyForBrowser({ a: blanks, b: [] })).toEqual({ a: [null, 5], b: [] });
  });
});
