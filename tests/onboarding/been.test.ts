import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';
import { BEEN_REGIONS, BEEN_SUB, cleanBeen, openPassportPages } from '@/lib/onboarding/been';
import { buildPath, emptyDoors } from '@/lib/onboarding/path';
import { REGION_DISPLAY_ORDER } from '@/lib/scoring/continents';

const root = join(__dirname, '..', '..');
const read = (f: string) => readFileSync(join(root, f), 'utf8');

/**
 * Standard P49 (owner, 15 Dec 2026, r4/r5/r6-been). What the "Where have you been?" screen must not do: show a checkmark, make a button double
 * width, or start with a region picked (the home region included: "i don't want the home stamp").
 */
export function beenScreenProblems(src: { screen: string; flow: string; css: string[] }): string[] {
  const out: string[] = [];
  if (/[✓✔]|CheckIcon|className="(tick|chk)"/.test(src.screen)) out.push('a checkmark on the screen');
  for (const c of src.css) {
    const rules = c.match(/[^{}]*\.been-[^{}]*\{[^}]*\}/g) ?? [];
    for (const r of rules) if (/grid-column\s*:\s*(span\s*2|1\s*\/\s*-1)/.test(r)) out.push(`a double-width button: ${r.trim().slice(0, 60)}`);
  }
  const starts = src.flow.match(/setBeen\(([^)]*)\)/g) ?? [];
  for (const st of starts) if (/home/i.test(st)) out.push(`a region picked from home: ${st}`);
  if (/setBeen\(\[\s*['"]/.test(src.flow)) out.push('a region picked before the traveler taps');
  return out;
}

describe('"Where have you been?" (standard P49)', () => {
  it("his example fails the check: a home stamp and a checkmark", () => {
    expect(beenScreenProblems({ screen: '<span className="tick">✓</span>', flow: 'setBeen(homeRegion ? [homeRegion] : [])', css: ['.been-tile.wide { grid-column: 1 / -1; }'] })).toHaveLength(3);
  });
  it('the screen as built passes', () => {
    expect(beenScreenProblems({
      screen: read('src/components/onboarding-v2/screens/BeenScreen.tsx'),
      flow: read('src/components/onboarding-v2/OnboardingV2Flow.tsx'),
      css: [read('src/components/onboarding-v2/onboarding-v2.css'), read('src/app/departures-screens.css')],
    })).toEqual([]);
  });
  it('lists the nine My stamps regions once each, in his grid order, with the elephant for Africa and his wording', () => {
    expect(BEEN_REGIONS).toHaveLength(9);
    expect(new Set(BEEN_REGIONS.map((r) => r.key))).toEqual(new Set(REGION_DISPLAY_ORDER));
    const at = (i: number) => BEEN_REGIONS[i].key;
    expect([at(4), at(5), at(7), at(8)]).toEqual(['Europe', 'Africa', 'Oceania', 'Antarctica']);
    expect(BEEN_REGIONS.find((r) => r.key === 'Africa')?.emoji).toBe('🐘');
    expect(BEEN_SUB).toMatch(/^Tap the parts of the world you.ve been to\.$/);
  });
  it('ends the You part on every route, before any trip question', () => {
    const d = (x: Partial<ReturnType<typeof emptyDoors>>) => ({ ...emptyDoors(), ...x });
    expect(buildPath('trip', d({ love: true, flex: true }))).toEqual(['door', 'intro', 'love', 'rank', 'been', 'when', 'essentials']);
    expect(buildPath('trip', d({ open: true, window: true }))).toEqual(['door', 'vibes', 'been', 'when', 'essentials']);
    expect(buildPath('dna', emptyDoors()).slice(0, 3)).toEqual(['love', 'rank', 'been']);
  });
  it('opens the picked pages and any page with a stamp; never asked opens every page; none picked opens only stamped pages', () => {
    expect([...openPassportPages(['Europe'], ['US'])!].sort()).toEqual(['Europe', 'US']);
    expect(openPassportPages(undefined, ['US'])).toBeNull();
    expect([...openPassportPages([], [])!]).toEqual([]);
  });
  it('keeps only known regions from a saved value', () => {
    expect(cleanBeen(['Europe', 'Mars', 'Canada', 'Europe'])).toEqual(['Canada', 'Europe']);
    expect(cleanBeen('Europe')).toEqual([]);
  });
});

describe('My stamps with "Where have you been?" picks', () => {
  it('with every place shown, opens the picked pages and folds the rest to a header', async () => {
    const { createElement } = await import('react');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { StampsSheet } = await import('@/components/results/StampsSheet');
    const { PLACE } = await import('@/lib/places/keys.generated');
    const d = (id: string, name: string) => ({ id, name, region: '' }) as never;
    const destinations = [d(PLACE.paris, 'Paris'), d(PLACE['vancouver-island'], 'Vancouver Island'), d(PLACE['monterey-and-big-sur'], 'Monterey & Big Sur')];
    const html = renderToStaticMarkup(createElement(StampsSheet, { destinations, visited: {}, been: ['Europe'], onToggleVisited: () => {}, onClose: () => {} }));
    // No stamps yet, so every place is listed. Europe picked: open. Canada and the US not picked: folded, each header a button, no rows.
    expect(html).toContain('Paris');
    expect(html).not.toContain('Monterey');
    expect(html).not.toContain('Vancouver Island');
    expect(html).toMatch(/stamps-region folded[^>]*><button[^>]*aria-expanded="false"[^>]*><span>Canada/);
  });
  it('never asked: every page open, as before', async () => {
    const { createElement } = await import('react');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { StampsSheet } = await import('@/components/results/StampsSheet');
    const { PLACE } = await import('@/lib/places/keys.generated');
    const html = renderToStaticMarkup(createElement(StampsSheet, { destinations: [{ id: PLACE['vancouver-island'], name: 'Vancouver Island', region: '' } as never], visited: {}, onToggleVisited: () => {}, onClose: () => {} }));
    expect(html).toContain('Vancouver Island');
    expect(html).not.toContain('folded');
  });
});
