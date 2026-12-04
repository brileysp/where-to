import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACE } from '@/lib/places/keys.generated';
import { factDefsFor } from '@/lib/admin/interest-pages/config';

/** Owner, 4 Dec 2026: the Dolphins and porpoises chip reads a hand-judged 0-10 score, not the chance-of-seeing text ("likely" was 8). */
const rows = readFileSync('data/rescore-4dec/dolphins.tsv', 'utf8').trim().split('\n').map((l) => l.split('\t'));
const score = new Map(rows.map(([k, v]) => [k, Number(v)]));

describe('Dolphins score', () => {
  it('every row has a 0-10 whole number and a reason', () => {
    expect(rows.length).toBe(124);
    for (const [k, v, why] of rows) {
      expect(Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 10, k).toBe(true);
      expect((why ?? '').length, k).toBeGreaterThan(10);
    }
  });
  it('anchors: the Azores 10; famous dolphin trips 8-9; dolphins merely seen stay low', () => {
    expect(score.get(PLACE.azores)).toBe(10);
    for (const p of [PLACE.madeira, PLACE['canary-islands'], PLACE['north-island'], PLACE['big-island'], PLACE['sri-lanka']]) expect(score.get(p)).toBeGreaterThanOrEqual(8);
    for (const p of [PLACE.wales, PLACE['scottish-highlands-and-isle-of-skye']]) expect(score.get(p)).toBeGreaterThanOrEqual(8);
    // The cases that jumped on the old "likely = 8" reading.
    for (const p of [PLACE.cuba, PLACE.seychelles]) expect(score.get(p)).toBeLessThanOrEqual(3);
    for (const p of [PLACE['lake-district'], PLACE.amsterdam, PLACE.venice, PLACE.london]) expect(score.get(p)).toBeLessThanOrEqual(1);
  });
  it('river dolphins do not count here (Cambodia\'s Kratie dolphins belong to Wildlife Viewing)', () => {
    expect(score.get(PLACE.cambodia)).toBeLessThanOrEqual(1);
  });
  it('the column exists on the Whale Watching page', () => {
    expect(factDefsFor('whaleWatching').some((d) => d.key === 'dolphinsScore' && d.type === 'rating')).toBe(true);
  });
});
