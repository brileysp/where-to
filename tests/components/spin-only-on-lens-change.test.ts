import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lensChanged } from '@/lib/results/lens';
import { PLACE } from '@/lib/places/keys.generated';

// Standard P20 (owner, 13 Dec 2026): the score boards spin only when the lens changes (interest, month), never for a filter.
const scores = (pairs: [string, number][]) => new Map(pairs);

describe('score boards spin only on a lens change (P20)', () => {
  const all = scores([[PLACE.seychelles, 10], [PLACE.bahamas, 9.6], [PLACE.bali, 8.1]]);

  it('Hide visited or Show saved takes places out but changes no score: no spin', () => {
    const hidden = scores([[PLACE.seychelles, 10], [PLACE.bali, 8.1]]);
    expect(lensChanged(all, hidden)).toBe(false);
    expect(lensChanged(hidden, all)).toBe(false);
  });

  it('a new interest or month changes scores: spin', () => {
    expect(lensChanged(all, scores([[PLACE.seychelles, 7.2], [PLACE.bahamas, 9.6], [PLACE.bali, 8.1]]))).toBe(true);
  });

  it('the results list asks lensChanged before it spins', () => {
    const src = readFileSync('src/components/results/ResultsList.tsx', 'utf8');
    expect(src).toMatch(/[dD]epartures\s*&&\s*lensChanged\(/);
  });
});
