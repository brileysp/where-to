import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACE } from '@/lib/places/keys.generated';

const S: Record<string, Record<string, number>> = JSON.parse(readFileSync('data/wildlife-scores/wildlife-scores-4dec2026.json', 'utf8'));
const COLS = ['primatesScore', 'herpsScore', 'marineScore', 'predatorsScore', 'birdsScore'];

describe('Wildlife animal scores (hand-judged, owner 4 Dec 2026)', () => {
  it('has every column for all 200 places, no blanks', () => {
    expect(Object.keys(S)).toHaveLength(200);
    for (const row of Object.values(S)) for (const c of COLS) expect(typeof row[c]).toBe('number');
  });
  it('keeps the owner\'s primate anchors', () => {
    const want: Array<[string, number]> = [[PLACE.belize, 6], [PLACE.panama, 8], [PLACE['costa-rica'], 9], [PLACE['cape-town'], 3], [PLACE['northern-tanzania'], 6], [PLACE['sri-lanka'], 8], [PLACE.vietnam, 8], [PLACE['peruvian-amazon'], 10], [PLACE.ethiopia, 9]];
    for (const [id, v] of want) expect(S[id].primatesScore).toBe(v);
  });
  it('scores introduced monkeys low and far day trips at 0', () => {
    expect(S[PLACE.barbados].primatesScore).toBeLessThanOrEqual(2);
    expect(S[PLACE['marrakech-and-atlas']].primatesScore).toBe(0);
  });
  it('scores foxes-only places far below the big-cat places for predators', () => {
    expect(S[PLACE.paris].predatorsScore).toBeLessThanOrEqual(1);
    expect(S[PLACE['maasai-mara-and-amboseli']].predatorsScore).toBe(10);
  });
  it('keeps Uganda at 7 for predators so it shows a tick (owner, 7 Dec 2026: Murchison and Kazinga crocodiles, hyenas, lions; cut-off stays 7)', () => {
    expect(S[PLACE.uganda].predatorsScore).toBe(7);
  });
});
