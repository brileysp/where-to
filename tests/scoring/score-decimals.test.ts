import { describe, expect, it } from 'vitest';
import { chipLevelWithPlaceTenths } from '@/lib/scoring/personalMatch';
import { otherInterestCredit } from '@/lib/scoring/rank';

// S18 (owner, 15 Dec 2026): "There are still too many .5s across different interest months." Big Island 7.5, Maui 6.5, Panama 5.5 on a
// snorkeling trip: whole-number chip ratings plus a +0.5 from the other interests.
describe('S18: trip scores do not pile up on .0 and .5', () => {
  it('his case: a whole-number chip rating carries the place\'s own decimal', () => {
    expect(chipLevelWithPlaceTenths(7, 8.3)).toBeCloseTo(7.3);
    expect(chipLevelWithPlaceTenths(7, 8.6)).toBeCloseTo(6.6);
    expect(chipLevelWithPlaceTenths(6, 7.7)).toBeCloseTo(5.7);
  });
  it('a whole-number peak gets a steady, never-zero nudge from the place, the same on every visit', () => {
    const a = chipLevelWithPlaceTenths(9, 10, 'p0103:diving');
    expect(a).not.toBe(9);
    expect(Math.abs(a - 9)).toBeLessThanOrEqual(0.4 + 1e-9);
    expect(chipLevelWithPlaceTenths(9, 10, 'p0103:diving')).toBe(a);
  });
  it('0, 10 and a chip that only confirms the place\'s own level are left alone', () => {
    expect(chipLevelWithPlaceTenths(0, 8.3)).toBe(0);
    expect(chipLevelWithPlaceTenths(10, 8.3)).toBe(10);
    expect(chipLevelWithPlaceTenths(8.3, 8.3)).toBe(8.3);
  });
  it('another interest counts gradually: nothing at 6, half at 7, all of it at 8', () => {
    expect(otherInterestCredit(5.9)).toBe(0);
    expect(otherInterestCredit(7)).toBeCloseTo(0.5);
    expect(otherInterestCredit(7.4)).toBeCloseTo(0.7);
    expect(otherInterestCredit(8.2)).toBe(1);
  });
});
