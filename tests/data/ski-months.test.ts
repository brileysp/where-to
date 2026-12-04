import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACE } from '@/lib/places/keys.generated';

/**
 * Standard S12 (owner, 4 Dec 2026: "what about cross country skiing? that doesnt feel like a zero!"). A skiing month is 0 only when no skiing
 * of any kind can be done. The months in data/rescore-4dec/ski-months.tsv are saved as overrides; these are the cases that were wrong.
 */
const rows = new Map(readFileSync('data/rescore-4dec/ski-months.tsv', 'utf8').trim().split('\n').map((l) => { const c = l.split('\t'); return [c[0], c.slice(1, 13).map(Number)] as const; }));
const at = (p: string, m: number) => rows.get(p)![m];
const APR = 3, MAY = 4, JUL = 6, OCT = 9;

describe('skiing months follow every kind of skiing (S12)', () => {
  it('every row has 12 months between 0 and 10 and a reason', () => {
    for (const l of readFileSync('data/rescore-4dec/ski-months.tsv', 'utf8').trim().split('\n')) {
      const c = l.split('\t');
      expect(c.length, c[0]).toBe(14);
      expect(c.slice(1, 13).every((v) => Number(v) >= 0 && Number(v) <= 10), c[0]).toBe(true);
    }
  });
  it('cross-country and spring skiing are not 0: Finnish Lapland in April, Banff and Aspen in April, Churchill in April', () => {
    expect(at(PLACE['finnish-lapland'], APR)).toBeGreaterThanOrEqual(4);
    expect(at(PLACE['banff-and-jasper'], APR)).toBeGreaterThanOrEqual(5);
    expect(at(PLACE['banff-and-jasper'], MAY)).toBeGreaterThan(0);
    expect(at(PLACE['aspen-snowmass'], APR)).toBeGreaterThan(0);
    expect(at(PLACE.churchill, APR)).toBeGreaterThan(0);
  });
  it('summer glacier skiing is not 0: Zermatt in July, Norwegian Fjords (Stryn) in July', () => {
    expect(at(PLACE['zermatt-and-the-swiss-alps'], JUL)).toBeGreaterThan(0);
    expect(at(PLACE['norwegian-fjords'], JUL)).toBeGreaterThan(0);
  });
  it('and a month with no skiing of any kind is 0: Queenstown in April, Hokkaido in October, Taiwan all year', () => {
    expect(at(PLACE.queenstown, APR)).toBe(0);
    expect(at(PLACE.hokkaido, OCT)).toBe(0);
    expect(rows.get(PLACE.taiwan)!.every((v) => v === 0)).toBe(true);
  });
});
