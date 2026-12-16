// Standard S21 (16 Dec 2026). The owner, on counting skiing a trip away from the place (pilot page answer ski-daytrips, recommendation was to cap side-trip
// skiing at 5.9 and score Mendoza lower unless Las Leñas counted): "5 hours away is too far, otherwise I agree". Skiing counts for a place only within a day
// trip, about 2 hours each way (the same line as the earlier day-trip rule for wildlife); side-trip skiing tops out at 5.9.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
export const MAX_SKI_HOURS = 2; // about 2 hours each way
export const countsForPlace = (hours: number) => hours <= MAX_SKI_HOURS;
const file = JSON.parse(readFileSync(join(__dirname, '..', '..', 'scripts', 'data', 'ski-season-months-dec16.json'), 'utf8')) as Record<string, any>;
describe('ski distance (S21)', () => {
  it("his example: Las Leñas, 5 to 6 hours from Mendoza, does not count", () => { expect(countsForPlace(5.5)).toBe(false); });
  it('every counted resort is within a day trip, every excluded one is not', () => {
    const bad: string[] = [];
    for (const [k, v] of Object.entries(file)) { if (k.startsWith('_')) continue;
      for (const [n, h] of v.counted ?? []) if (!countsForPlace(h)) bad.push(`${k}: ${n} ${h}h counted`);
      for (const [n, h] of v.excluded ?? []) if (countsForPlace(h)) bad.push(`${k}: ${n} ${h}h excluded but close`); }
    expect(bad).toEqual([]);
  });
});
