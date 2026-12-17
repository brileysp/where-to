import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { locationsFromRows, setPlaceLocations } from '@/lib/places/locations';
import { COUNTRY_NAMES, entryLayout, entryLook, entryStampsFor } from '@/lib/places/entry-stamps';

/**
 * P57-P59 (owner, 16 Dec 2026): "My stamps: looks like you never implemented the country/state stamps at the top of each section? Also this
 * slideup should come higher, almost to the top. Every slide up actually. Make the my stamps sticky header bar substantially thinner".
 */
const rows = [
  ['p-ak', 'USA', 'AK', true], ['p-ca1', 'USA', 'CA', true], ['p-ca2', 'USA', 'CA', true],
  ['p-smoky', 'USA', 'TN', true], ['p-smoky', 'USA', 'NC', false],
  ['p-rome', 'ITA', '', true], ['p-banff', 'CAN', 'AB', true],
] as const;

/** Every way the My stamps page can be missing its entry stamps. Exported for the standards doc. */
export function entryStampProblems(sheet: string, css: string): string[] {
  const out: string[] = [];
  if (!/<EntryStamps placeIds=/.test(sheet)) out.push('the region pages draw no entry stamps');
  if (!/post && isOpen\(continent\) && \(\s*<EntryStamps/.test(sheet)) out.push('entry stamps are not limited to open Departures pages');
  if (!/\.dp-entry \{[^}]*position: absolute/.test(css)) out.push('the stamps do not float over the page title');
  if (!/\.dp-entry__stamp \{[^}]*mix-blend-mode: multiply/.test(css)) out.push('the stamps are not inked into the paper');
  return out;
}

/** Every slide-up that stops more than 16px short of the top. */
export function sheetHeightProblems(results: string, onboarding: string): string[] {
  const out: string[] = [];
  if (!/\.detail-sheet \{[^}]*height: calc\(100dvh - max\(16px/.test(results)) out.push('the place, stamps and other detail sheets stop short of the top');
  if (!/\.ob2-sheet \{[^}]*height: calc\(100dvh - max\(16px/.test(onboarding)) out.push('the onboarding slide-ups stop short of the top');
  if (/\b(88|94)vh\b/.test(onboarding)) out.push('a slide-up still uses the old 88% or 94% height');
  return out;
}

/** The My stamps band must be one thin line. */
export function stampsHeaderProblems(css: string): string[] {
  const block = (sel: string) => css.match(new RegExp(`:not\\(\\[data-dp-passport\\]\\) \\.stamps-sheet ${sel} \\{([^}]*)\\}`, 'g'))?.join(' ') ?? '';
  const out: string[] = [];
  const pad = block('\\.detail-sheet-header').match(/padding: (\d+)px/);
  if (!pad || Number(pad[1]) > 6) out.push('the band has more than 6px of padding');
  const size = block('\\.detail-sheet-name').match(/font: \d+ (\d+)px/);
  if (!size || Number(size[1]) > 20) out.push('the title is bigger than 20px');
  if (!/display: flex/.test(block('\\.detail-sheet-title-wrap'))) out.push('the title and count are not on one line');
  return out;
}

describe('P57: passport entry stamps on each My stamps page', () => {
  setPlaceLocations(locationsFromRows(rows as never));
  it('one stamp per US state, per country elsewhere; a place across a state line gives both', () => {
    expect(entryStampsFor(['p-ak', 'p-ca1', 'p-ca2']).map((s) => s.code)).toEqual(['AK', 'CA']);
    expect(entryStampsFor(['p-smoky']).map((s) => s.name).sort()).toEqual(['North Carolina', 'Tennessee']);
    // In the order they were stamped since P91 (17 Dec 2026), not by name.
    expect(entryStampsFor(['p-rome', 'p-banff']).map((s) => s.code)).toEqual(['ITA', 'CAN']);
    expect(entryStampsFor([])).toEqual([]);
  });
  it('each stamp keeps its own look, the looks vary, and they land at different spots', () => {
    const codes = Object.keys(COUNTRY_NAMES);
    expect(entryLook('CA')).toEqual(entryLook('CA'));
    expect(new Set(codes.map((c) => entryLook(c).shape)).size).toBeGreaterThanOrEqual(7); // each country its own look since 17 Dec 2026 (P77)
    expect(new Set(codes.map((c) => entryLook(c).ink)).size).toBeGreaterThanOrEqual(6);
    expect(new Set(codes.map((c) => entryLook(c).tilt)).size).toBeGreaterThan(10);
    const laid = entryLayout(codes.slice(0, 8).map((c) => ({ code: c, name: c, ...entryLook(c) })));
    expect(new Set(laid.stamps.map((s) => `${s.x},${s.y}`)).size).toBe(8);
    // Laid loosely since 17 Dec 2026 (P83): the page is as tall as its lowest stamp, plus room for the tilt.
    expect(laid.height).toBe(Math.max(...laid.stamps.map((s) => s.y + (s.design?.h ?? 50))) + 24);
  });
  it("catches the owner's case: a page with no entry stamps", () => {
    expect(entryStampProblems('<StampRow />', '')).toHaveLength(4);
  });
  it('the My stamps page draws them', () => {
    expect(entryStampProblems(readFileSync('src/components/results/StampsSheet.tsx', 'utf8'), readFileSync('src/app/departures-screens.css', 'utf8'))).toEqual([]);
  });
});

describe('P58: every slide-up comes almost to the top', () => {
  it("catches the owner's case: sheets stopping 52px short and at 88%", () => {
    expect(sheetHeightProblems('.detail-sheet {\n  height: calc(100dvh - max(52px, env(safe-area-inset-top, 0px) + 12px));\n}', '.ob2-sheet { max-height: 88vh; }')).toHaveLength(3);
  });
  it('the app stops every slide-up 16px from the top', () => {
    expect(sheetHeightProblems(readFileSync('src/components/results/results.css', 'utf8'), readFileSync('src/components/onboarding-v2/onboarding-v2.css', 'utf8'))).toEqual([]);
  });
});

describe('P59: the My stamps band is thin', () => {
  it("catches the owner's case: the old 14px padding and 26px title", () => {
    const old = "html[data-skin='departures']:not([data-dp-passport]) .stamps-sheet .detail-sheet-header {\n  padding: 14px 16px;\n}\nhtml[data-skin='departures']:not([data-dp-passport]) .stamps-sheet .detail-sheet-name {\n  font: 600 26px/30px x;\n}";
    expect(stampsHeaderProblems(old)).toHaveLength(3);
  });
  it('the Departures look draws it thin', () => {
    expect(stampsHeaderProblems(readFileSync('src/app/departures-screens.css', 'utf8'))).toEqual([]);
  });
});
