import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COUNTRY_NAMES, entryDesign, entryLayout, entryLook, SPILL, stampsTouch, textClear } from '@/lib/places/entry-stamps';

const read = (p: string) => readFileSync(p, 'utf8');

/** P75 (owner, 17 Dec 2026): "Tickets should never show up as half transparent." */
export function ticketFadeProblems(list: string, css: string): string[] {
  const out: string[] = [];
  if (!/const solid = isDepartures;/.test(list)) out.push('the trial look still fades tickets in and out');
  if (!/el\.style\.opacity = solid \? '1' : '0';/.test(list)) out.push('a newcomer starts see-through');
  if (!/if \(solid\) \{[\s\S]{0,700}visibility = 'hidden'/.test(list)) out.push('a ticket leaving fades instead of hiding behind another');
  if (!/\.card-reveal \{ opacity: 1; transform: none; \}/.test(css)) out.push('the first rise fades the tickets in');
  if (!/@keyframes dp-card-rise \{\s*from \{ transform: translateY\(36px\); \}/.test(css) || /dp-card-rise[^}]*opacity/.test(css)) out.push('the rise changes opacity');
  if (!/\.results-list\.settled \.card-reveal\.in \{ animation: none; \}/.test(css)) out.push('a ticket joining later plays the rise again');
  return out;
}

/** P113 (owner, 18 Dec 2026), replacing P78's tuck under: the original ride (rise from below, drop off the list), full ink, behind the others. */
export function rideProblems(list: string): string[] {
  const out: string[] = [];
  if (/pitch \|\| 120/.test(list)) out.push('the tuck-under (one ticket pitch) is still used');
  if (!/const offset = Math\.max\(160, Math\.min\(TRAVEL_CAP, listHeight - to \+ 60\)\);/.test(list)) out.push('a newcomer does not rise from below the list');
  if (!/The original drop, at full ink and behind the tickets that stay/.test(list)) out.push('a ticket leaving does not drop off the list');
  if (!/el\.style\.zIndex = solid \? '-1' : '5';/.test(list) || !/if \(solid\) el\.style\.zIndex = '-1';/.test(list)) out.push('arriving or leaving tickets travel over the others');
  return out;
}

describe('P113 the original ride, never see-through', () => {
  it('passes now', () => expect(rideProblems(read('src/components/results/ResultsList.tsx'))).toEqual([]));
  it('catches the tuck under he did not like', () => expect(rideProblems("const offset = solid ? -Math.round((pitch || 120) * 0.9) : 0; // Tucks under the ticket just below it")).toHaveLength(4));
});

describe('P75 tickets never see-through', () => {
  it('passes now', () => expect(ticketFadeProblems(read('src/components/results/ResultsList.tsx'), read('src/app/departures.css'))).toEqual([]));
  it("catches his example: the 13 Dec fade-in and fade-out", () => {
    const old = "el.style.opacity = '0'; el.style.transition = 'transform 450ms, opacity 450ms ease-in';";
    expect(ticketFadeProblems(old, '.card-reveal { opacity: 0; } @keyframes cardRise { 0% { opacity: 0; } }').length).toBe(6);
  });
});

/** P76 (owner, 17 Dec 2026): the red pushpin before every place line in the trial look. */
export function pinProblems(css: string): string[] {
  const out: string[] = [];
  const rule = css.match(/([^{}]*)::before \{\s*content: '📍';/g)?.join(' ') ?? '';
  for (const cls of ['.dp-ticket__region', '.dp-pstamp__region', '.stamps-row-region', '.detail-sheet-region']) if (!rule.includes(cls)) out.push(`${cls} has no pin`);
  if (!/:not\(\.stamps-sheet\) > \.detail-sheet-header \.detail-sheet-region::before/.test(css)) out.push('the pin would land on the My stamps count');
  return out;
}

describe('P76 the red pin', () => {
  it('passes now', () => expect(pinProblems(read('src/app/departures.css'))).toEqual([]));
  it('the album and Compare cards print it', () => {
    expect(read('src/components/results/StampsSheet.tsx')).toContain('📍 {dest.region}');
    expect(read('src/components/results/SimilarPlaces.tsx')).toContain('📍 {there.region}');
  });
  it('catches his example: the ticket with no pin', () => expect(pinProblems('.dp-ticket__region { overflow: hidden; }').length).toBe(5));
});

/** P77 (owner, 17 Dec 2026): each country's stamp looks like its real ones; Schengen ones look alike; fonts, sizes and placements vary. */
export function stampVarietyProblems(): string[] {
  const out: string[] = [];
  const codes = Object.keys(COUNTRY_NAMES);
  const designs = codes.map((c) => entryDesign(c, COUNTRY_NAMES[c]));
  const schengen = ['AUT', 'CHE', 'CZE', 'DEU', 'DNK', 'ESP', 'FIN', 'FRA', 'GRC', 'HRV', 'HUN', 'ISL', 'ITA', 'NLD', 'NOR', 'PRT'].map((c) => entryDesign(c, COUNTRY_NAMES[c]));
  if (new Set(schengen.map((d) => `${d.shape}/${d.font}/${d.deco}/${d.w}x${d.h}`)).size !== 1) out.push('Schengen stamps do not share one look');
  if (schengen.some((d) => !d.ring)) out.push('a Schengen stamp has no ring of stars with its letters');
  const fonts = new Set(designs.map((d) => d.font));
  if (fonts.size < 5) out.push(`only ${fonts.size} type faces`);
  // Plus a hand script for Peru's "Perú" and an italic for the Spanish-speaking countries' names, set in the stylesheet.
  const css = read('src/app/departures-screens.css');
  if (!/dp-fam--ownper \.dp-entry__top[\s\S]{0,120}Snell Roundhand/.test(css)) out.push('Peru has no script');
  if (new Set(designs.map((d) => d.shape)).size < 7) out.push('too few outlines');
  if (new Set(designs.map((d) => d.mainPx)).size < 6) out.push('the big line is nearly always one size');
  if (!designs.some((d) => d.align === 'left') || !designs.some((d) => d.side)) out.push('everything is centred the same way');
  // Real looks checked against photos: Japan round, Indonesia a triangle, Australia an oval, Canada its own band, Tanzania clipped corners.
  const want: Record<string, string> = { JPN: 'round', IDN: 'tri', AUS: 'oval', CAN: 'rect', TZA: 'oct', THA: 'framed' };
  for (const [c, shape] of Object.entries(want)) if (entryDesign(c, COUNTRY_NAMES[c]).shape !== shape) out.push(`${c} is not ${shape}`);
  // Outside Schengen, no two countries' stamps are the same design.
  const others = designs.filter((d) => d.family !== 'schengen' && !d.family.startsWith('latin'));
  const keys = others.map((d) => `${d.shape}|${d.font}|${d.top}|${d.main}|${d.foot}`);
  const dup = keys.filter((k, i) => keys.indexOf(k) !== i);
  if (dup.length) out.push(`same stamp twice: ${dup[0]}`);
  for (const d of designs) if ([d.top, d.main, d.foot].some((t) => t && /\d{1,2}[ ./-](JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC|\d{1,2})/i.test(t))) out.push(`${d.main} prints a date`);
  return out;
}

describe('P77 country stamps', () => {
  it('passes now', () => expect(stampVarietyProblems()).toEqual([]));
  it('US states mix four kinds, neighbours differ', () => {
    const fam = ['AZ', 'CA', 'CO', 'FL', 'GA', 'HI'].map((s) => entryLook(s).design.family);
    expect(new Set(fam).size).toBeGreaterThanOrEqual(3);
  });
  it('no filled shapes: every outline is drawn as a line', () => {
    const src = read('src/app/departures-screens.css');
    expect(src).toMatch(/\.dp-entry__outline polygon \{ fill: none;/);
    expect(src).not.toMatch(/\.dp-entry[^{]*\{[^}]*background:\s*(currentColor|var\(--dp-entry-ink)/);
  });
});

/** P83 (owner, 17 Dec 2026): "Passport stamps still look too tidy ... more organic spacing and more overlap within the stamps themselves ... and more rotation." */
export function tidyStampProblems(laid: { stamps: Array<{ x: number; y: number; tilt: number; design?: { w: number; h: number } }> }, width = 320): string[] {
  const out: string[] = [];
  const st = laid.stamps;
  const ys = new Set(st.map((s) => s.y));
  if (ys.size < st.length * 0.6) out.push(`stamps sit on even rows (${ys.size} heights for ${st.length})`);
  // Since P91 (17 Dec 2026: "boxes should not hide text") stamps overlap only at their borders, never over each other's words.
  let pairs = 0;
  for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) {
    if (stampsTouch(st[i], st[j])) pairs++;
    if (!textClear(st[i], { x: st[j].x, y: st[j].y, w: st[j].design?.w ?? 64, h: st[j].design?.h ?? 50, tilt: st[j].tilt })) out.push(`stamp ${j} covers words on stamp ${i}`);
  }
  if (pairs < st.length * 0.5) out.push(`only ${pairs} stamps press over another`);
  if (st.reduce((a, s) => a + Math.abs(s.tilt), 0) / st.length < 6.5) out.push('too little rotation');
  for (const s of st) if (s.x < -SPILL || s.x + (s.design?.w ?? 64) > width + SPILL || s.y < 0) out.push('a stamp runs off its page');
  return out;
}

describe('P83 loose, overlapping stamps', () => {
  const page = (codes: string[]) => entryLayout(codes.map((c) => ({ code: c, name: COUNTRY_NAMES[c] ?? c, ...entryLook(c) })));
  it('passes now, for Europe, Asia and a US page', () => {
    expect(tidyStampProblems(page(['FRA', 'DEU', 'ITA', 'GRC', 'NLD', 'PRT', 'HUN', 'ESP']))).toEqual([]);
    expect(tidyStampProblems(page(['JPN', 'THA', 'IDN', 'IND', 'CHN', 'KHM', 'VNM', 'MYS', 'ARE', 'KGZ', 'KOR']))).toEqual([]);
    expect(tidyStampProblems(page(['AZ', 'CA', 'CO', 'FL', 'GA', 'HI', 'NY', 'TX', 'UT', 'WA']))).toEqual([]);
  });
  it('tilts reach 19 degrees either way across all countries (16 before P129, 18 Dec 2026)', () => {
    const t = Object.keys(COUNTRY_NAMES).map((c) => entryLook(c).tilt);
    expect(Math.min(...t)).toBe(-19);
    expect(Math.max(...t)).toBe(19);
  });
  it('catches his example: the tidy grid, four to a row, rows 66px apart, tilt at most 10', () => {
    const grid = { stamps: Array.from({ length: 8 }, (_, i) => ({ x: (i % 4) * 80 + 8, y: Math.floor(i / 4) * 66 + 3, tilt: (i % 3) * 4 - 4, design: { w: 64, h: 50 } })) };
    expect(tidyStampProblems(grid)).toEqual(expect.arrayContaining([expect.stringMatching(/even rows/), expect.stringMatching(/press over/), 'too little rotation']));
  });
});
