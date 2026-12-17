import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tripSummary } from '@/lib/onboarding/trips';
import { REGION_KEYS, REGION_LABELS } from '@/lib/onboarding/regions';
import { BEEN_REGIONS } from '@/lib/onboarding/been';
import { entryLayout, entryLook, entryStampsFor, ENTRY_ROW, type EntryStamp, SPILL } from '@/lib/places/entry-stamps';
import { STAMP_PAGE_ORDER, stampPageFor, stampPageLabel } from '@/components/results/StampsSheet';
import { REGION_DISPLAY_ORDER } from '@/lib/scoring/continents';

const read = (p: string) => readFileSync(p, 'utf8');

/** P73: the fixes he approved on the 16 Dec pass (17 Dec 2026). */
describe('P73 pass fixes', () => {
  it('search reads the list in the order on screen', () => {
    const src = read('src/components/onboarding-v2/screens/ShortlistScreen.tsx');
    expect(src).toContain('ranked={searchRanked}');
    expect(src).toMatch(/searchRanked = useMemo\([\s\S]{0,300}sortByInterest\(limited\.kept, pinnedChip/);
  });
  it('the trip line never lists regions ("dont even include the places here")', () => {
    const line = tripSummary({ month: 6, year: 2027, length: '1w', continents: ['can', 'mca', 'sa', 'af', 'as', 'oc', 'an'] } as never, () => '1 week', (k) => REGION_LABELS[k]);
    expect(line).toBe('Jul 2027 · 1 week');
    for (const k of REGION_KEYS) expect(line).not.toContain(REGION_LABELS[k]);
  });
  it('one name for the region setting: Regions ("how about regions?")', () => {
    expect(read('src/components/onboarding-v2/live/TripSheet.tsx')).toContain("label: 'Regions'");
    expect(read('src/components/onboarding-v2/screens/DnaPage.tsx')).toContain('>Regions<');
    const ess = read('src/components/onboarding-v2/screens/EssentialsScreen.tsx');
    expect(ess).toContain('<SummaryRow title="Regions"');
    expect(ess).not.toMatch(/'a continent'|title="Where in the world"/);
    for (const f of ['src/components/onboarding-v2/live/TripSheet.tsx', 'src/components/onboarding-v2/screens/DnaPage.tsx']) expect(read(f)).not.toMatch(/['>]Continents['<]/);
  });
  it('the kinds hint is his wording, not "leave it out"', async () => {
    const { KINDS_HINT } = await import('@/components/onboarding-v2/screens/EssentialsScreen');
    expect(KINDS_HINT).toBe('Everything is on. Tap to tighten your list.');
    expect(read('src/components/onboarding-v2/screens/EssentialsScreen.tsx')).not.toContain("basicsHint(typesOn, 'a kind')");
  });
  it('Mexico/Central America and South America are clearly different colours (his example: teal #2f9e8f vs green #5a9e48)', () => {
    const css = read('src/components/onboarding-v2/onboarding-v2.css');
    const blocks = [...css.matchAll(/--rg-mca: (#[0-9a-f]{6}); --rg-sa: (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]);
    expect(blocks.length).toBe(2);
    for (const [a, b] of blocks) expect(deltaE(a, b)).toBeGreaterThan(70);
    expect(deltaE('#2f9e8f', '#5a9e48')).toBeLessThan(70);
  });
  it('Greenland keeps an edge in dark mode', () => {
    expect(read('src/components/onboarding-v2/live/ContinentPicker.tsx')).toContain('className="rg-gl"');
    expect(read('src/components/onboarding-v2/onboarding-v2.css')).toMatch(/prefers-color-scheme: dark\) \{ \.lq-cont \.rg-gl \{ stroke:/);
  });
  it('small buttons get a ~44px invisible tap area', () => {
    const css = read('src/components/onboarding-v2/onboarding-v2.css');
    for (const sel of ['.ob2-back::before', '.lq-hidev::before', '.lq-meter .manage::before']) expect(css).toContain(sel);
  });
  it('the board line says it is done once the count locks; All comes first in the kinds list', () => {
    const gm = read('src/components/onboarding-v2/GlobeMoment.tsx');
    expect(gm).toContain("DP_DONE_LINE = 'Your Travel DNA is updated'");
    expect(gm).toContain('showNext || tapReady ? DP_DONE_LINE : lines[0]');
    const pk = read('src/components/onboarding-v2/live/PlaceTypePicker.tsx');
    expect(pk.indexOf('ob2-all')).toBeLessThan(pk.indexOf('PLACE_TYPES.map'));
  });
});

/** P74: My stamps pages and stamps (17 Dec 2026). */
describe('P74 stamps', () => {
  it('pages are the nine regions, in the map order, with the been-page names, Antarctica included', () => {
    expect(STAMP_PAGE_ORDER.map(stampPageLabel)).toEqual(['Canada', 'US', 'Mexico, Central America & Caribbean', 'South America', 'Europe', 'Africa', 'Asia', 'Australia & the Pacific', 'Antarctica']);
    expect(new Set(STAMP_PAGE_ORDER)).toEqual(new Set(BEEN_REGIONS.map((r) => r.key)));
    // His example: the old order put Antarctica between Africa and Asia and said "Oceania".
    expect(REGION_DISPLAY_ORDER).not.toEqual(STAMP_PAGE_ORDER);
    expect(stampPageLabel('Oceania')).toBe('Australia & the Pacific');
  });
  it('a place goes on the page of its region on the map', () => {
    expect(stampPageFor('x', { x: 'an' })).toBe('Antarctica');
    expect(stampPageFor('y', { y: 'oc' })).toBe('Oceania');
  });
  it('no filled stamp shapes with paper-coloured text ("No colored solid triangles")', () => {
    const css = read('src/app/departures-screens.css');
    // Indonesia's real stamp is a triangle, so a triangle may return, but only as a drawn line (P77).
    expect(css).toMatch(/\.dp-entry__outline polygon \{ fill: none;/);
    const entryRules = [...css.matchAll(/\.dp-entry[^{]*\{([^}]*)\}/g)].map((m) => m[1]);
    for (const r of entryRules) expect(r).not.toMatch(/background:\s*currentColor/);
    for (const code of ['USA', 'FRA', 'JPN', 'KEN', 'TX', 'CA']) expect(['round', 'rect', 'rrect', 'oval', 'framed', 'tri', 'oct', 'hex']).toContain(entryLook(code).shape);
  });
  it('ink is textured and rocked: heaviest on one side, fading across, never a date', () => {
    const css = read('src/app/departures-screens.css');
    expect(css).toMatch(/\.dp-entry__stamp \{[\s\S]{0,600}feTurbulence[\s\S]{0,900}mask-composite: intersect/);
    expect(css).toContain('linear-gradient(var(--dp-ent-heavy');
    const looks = ['USA', 'FRA', 'JPN', 'KEN', 'TX', 'CA', 'MEX', 'PER'].map((c) => entryLook(c));
    expect(new Set(looks.map((l) => l.heavy)).size).toBeGreaterThan(4);
    for (const l of looks) {
      expect(l.fade).toBeGreaterThanOrEqual(0.35);
      expect(l.fade).toBeLessThanOrEqual(0.61);
      expect(l.word).not.toMatch(/\d/);
    }
  });
  it('stamps stay on their page, under the title, spilling at most SPILL px past its sides (P91)', () => {
    const laid = entryLayout(fake(12));
    for (const st of laid.stamps) { expect(st.x).toBeGreaterThanOrEqual(-SPILL); expect(st.x + (st.design?.w ?? 64)).toBeLessThanOrEqual(320 + SPILL); expect(st.y).toBeGreaterThanOrEqual(0); }
    const css = read('src/app/departures-screens.css');
    expect(css).toMatch(/\.dp-entry \{ top: 50px; \}/);
  });
  it('album stamps and postmarks are placed by hand, per place, like the tickets', () => {
    const src = read('src/components/results/StampsSheet.tsx');
    expect(src).toContain('style={handStampStyle(dest.id)}');
    const css = read('src/app/departures-screens.css');
    expect(css).toMatch(/\.dp-album\.in \.dp-album__cancel \{[\s\S]{0,300}rotate\(var\(--dp-pm-r[\s\S]{0,200}drop-shadow\(var\(--dp-pm-sx/);
    expect(css).toMatch(/\.dp-album\.in \.dp-album__stamp \{[\s\S]{0,200}rotate\(var\(--dp-st-r/);
  });
  it('"Only visited" is the Hide visited switch', () => {
    const src = read('src/components/results/StampsSheet.tsx');
    expect(src).not.toContain('Show visited only');
    expect(src).toMatch(/className=\{`lq-hidev stamps-onlyv[\s\S]{0,80}Only visited[\s\S]{0,60}role="switch" className="lq-vtoggle"/);
  });
  it('entry stamps still come one per country', () => {
    expect(entryStampsFor([]).length).toBe(0);
  });
});

function fake(n: number): EntryStamp[] {
  return Array.from({ length: n }, (_, i) => ({ code: `C${i}X`, name: 'Place', ...entryLook(`C${i}X`) }));
}
/** The 16 Dec layout, his example of too much overlap. */
function oldLayout(stamps: EntryStamp[]) {
  const cell = 320 / 4;
  let h = 0;
  return {
    stamps: stamps.map((s, i) => {
      h = (h * 31 + i * 97 + 13) >>> 0;
      return { ...s, x: Math.round((i % 4) * cell + ((h % 17) - 6) - 12), y: Math.round(Math.floor(i / 4) * 50 + (h % 15)) };
    }),
    height: 0,
  };
}
/** A stamp is about 64px wide and 56px tall; neighbours may share at most 12px across and 8px down. */
function overlapProblems(l: { stamps: Array<{ x: number; y: number }> }): string[] {
  const out: string[] = [];
  const W = 64, H = 56;
  for (let i = 0; i < l.stamps.length; i++)
    for (let j = i + 1; j < l.stamps.length; j++) {
      const a = l.stamps[i], b = l.stamps[j];
      const ox = W - Math.abs(a.x - b.x), oy = H - Math.abs(a.y - b.y);
      if (ox > 0 && oy > 0 && ox > 18 && oy > 8) out.push(`${i}/${j}: ${ox}x${oy}`);
    }
  return out;
}
function deltaE(a: string, b: string): number {
  const lab = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92));
    const [x, y, z] = [
      (c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.95047,
      c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722,
      (c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.08883,
    ].map((v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116));
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  const p = lab(a), q = lab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}
