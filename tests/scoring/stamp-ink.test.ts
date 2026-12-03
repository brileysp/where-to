import { describe, expect, it } from 'vitest';
import { lightInk, stampVisualFor } from '@/lib/scoring/stampVisual';
import { PLACE } from '@/lib/places/keys.generated';

// Owner, 2 Dec 2026: "the passport stamps dont really show up at all on the dark background for dark mode". Every stamp's dark-mode ink must be
// light enough to read on the app's dark cards, and keep its hue.
const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };

describe('stamp ink in dark mode', () => {
  it('lightens a dark ink toward white', () => {
    expect(lightInk('#1a1a1a')).toBe('#bdbdbd');
    expect(lum(lightInk('#2c3968'))).toBeGreaterThan(0.55);
  });
  it('gives every stamp a light dark-mode ink', () => {
    for (const id of [PLACE['acadia-national-park'], PLACE['costa-rica'], PLACE.paris, PLACE.bangkok, PLACE.iceland, PLACE.bali, PLACE['new-york-city']]) {
      const v = stampVisualFor(id);
      expect(lum(v.colorDark)).toBeGreaterThan(0.55);
      expect(lum(v.colorDark) - lum(v.color)).toBeGreaterThan(0.3);
    }
  });
});
