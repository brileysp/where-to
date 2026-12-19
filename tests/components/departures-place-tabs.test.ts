import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/app/departures-screens.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const baseCss = readFileSync('src/components/results/results.css', 'utf8');
const costsTab = readFileSync('src/components/results/CostsTab.tsx', 'utf8');

/** Every declaration block whose selector list contains `sel`, light and dark alike. */
function blocks(sel: string): string[] {
  const out: string[] = [];
  // "x {" means a selector that ends in x; otherwise any selector that contains it.
  const exact = sel.endsWith(' {') ? sel.slice(0, -2) : null;
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sels = m[1].split(',').map((x) => x.trim());
    if (exact ? sels.some((x) => x.endsWith(exact)) : m[1].includes(sel)) out.push(m[2]);
  }
  return out;
}
const num = (block: string, prop: string) => Number(block.match(new RegExp(`${prop}:\\s*([\\d.]+)`))?.[1]);

/** What is wrong with the chosen-month mark in the Departures look (P23). Empty means it follows his pick. */
export function monthMarkProblems(): string[] {
  const bad: string[] = [];
  for (const b of blocks('.months-chart-bar-wrap-selected')) {
    if (/outline:\s*\d/.test(b) && !/outline:\s*none/.test(b)) bad.push('the chosen month has a box around it');
    if (/background:\s*var\(--dp-paper/.test(b)) bad.push('the chosen month sits on a grey track');
  }
  for (const b of blocks('.months-chart-bar-wrap {')) if (/background:\s*var\(--dp-paper/.test(b)) bad.push('months sit on grey tracks');
  const widths = blocks('.months-chart-bar').map((b) => b.match(/width:\s*([\d.]+%)/)?.[1]).filter(Boolean);
  if (new Set(widths).size > 1) bad.push(`the chosen bar is a different width (${widths.join(' vs ')})`);
  for (const b of blocks(':not(.months-chart-bar-wrap-selected) .months-chart-bar')) {
    // Faded by mixing the colour toward see-through (P100), not opacity.
    const o = Number(b.match(/color-mix\(in srgb, var\(--bar\) ([\d.]+)%/)?.[1]) / 100;
    if (!b.includes(':hover') && !(o <= 0.5)) bad.push(`other months are not faded back (${o})`);
  }
  for (const b of blocks('.months-chart-label-active')) if (/background:\s*var\(--dp-board\)/.test(b)) bad.push('the chosen letter sits on a black block');
  return bad;
}

describe('P23: the chosen month keeps its colour, the rest fade back, one mark', () => {
  // Owner, 14 Dec 2026, on Panama's month bars: "the highlighted month design looks bad", then picked "Keep the colours".
  it('his example (the old box, tracks, narrower bar and black label) fails', () => {
    const old = `html[data-skin='departures'] .months-chart-bar-wrap-selected { background: var(--dp-paper-300); outline: 2px solid var(--dp-clipper); }`;
    expect(/outline:\s*\d/.test(old) && /background:\s*var\(--dp-paper/.test(old)).toBe(true);
  });
  it('the trial now has no box, no tracks, equal widths, faded other months and no black label', () => {
    expect(monthMarkProblems()).toEqual([]);
  });
});

describe('P24: For You is the same design, a little quieter', () => {
  // Owner, 14 Dec 2026: "Neither of those. How about keep the same design but make it 10% quieter in subtle ways".
  // The script verdict and the light row fills were replaced on 15 Dec 2026 (review A2 and A6, standard P40): plain coloured verdict, full bars.
  it('thinner chip outline, softer chosen yellow, smaller score bubbles', () => {
    const chip = blocks(".ichip {").join('');
    expect(chip).toMatch(/border:\s*1px solid/);
    expect(blocks('.ichip.active').join('')).toMatch(/color-mix\(in srgb, var\(--dp-mustard\) \d+%/);
    expect(num(blocks('.ichip-bubble {').join(''), 'font-size')).toBeLessThan(12.5);
  });
});

describe('P25: Costs as a receipt under the blurb', () => {
  // Owner, 14 Dec 2026: "I still want the overall blurb at the top. Try doing that above the receipt. So receipt is the cost items +
  // hotel costs, and make the hotel costs look a bit more like a bar code. But still clearly a month chart."
  it('the range and cost note stay above; the receipt holds the prices and the hotel chart', () => {
    const receipt = costsTab.indexOf('className="cost-receipt"');
    expect(receipt).toBeGreaterThan(costsTab.indexOf('cost-overview-text'));
    expect(costsTab.indexOf('price-list')).toBeGreaterThan(receipt);
    expect(costsTab.indexOf('<CostSeasonalityCard')).toBeGreaterThan(receipt);
  });
  it('the normal look draws no box for it', () => {
    expect(baseCss).toMatch(/\.cost-receipt\s*\{\s*display:\s*contents;/);
  });
  it('hotel weeks are square black barcode bars, with the month letters kept', () => {
    const bars = blocks('.cost-receipt .cost-season-bars i {').join('');
    expect(bars).toMatch(/border-radius:\s*0/);
    expect(bars).toMatch(/background:\s*#1b2433/);
    expect(css).not.toMatch(/\.cost-receipt \.cost-season-axis\s*\{[^}]*display:\s*none/);
  });
});

const tokensCss = readFileSync('src/app/departures.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** What makes the Departures tips loud (P26). Empty means they sit in the page. */
export function loudTipProblems(src = tokensCss): string[] {
  const bad: string[] = [];
  for (const m of src.matchAll(/([^{}]*\.ping-(?:label|ring)[^{}]*)\{([^{}]*)\}/g)) {
    const body = m[2];
    if (/background:\s*var\(--dp-livery\)/.test(body)) bad.push('a tip card is solid red');
    if (/--dp-livery/.test(body)) bad.push('a tip uses Livery Red');
    const ring = body.match(/0 0 0 ([\d.]+)px/);
    if (ring && Number(ring[1]) > 1.5) bad.push(`the ring is ${ring[1]}px`);
  }
  return bad;
}

describe('P26: tips are small paper cards that fit the page', () => {
  // Owner, 14 Dec 2026: "The helper tips are loud and jarring. Redesign those to be a little less loud and fit in with the page a
  // little better".
  it('his example (the solid red card and 2px red ring) fails', () => {
    const old = `html[data-skin='departures'] .ping-ring { box-shadow: 0 0 0 2px var(--dp-livery); }
html[data-skin='departures'] .ping-label { background: var(--dp-livery); color: var(--dp-on-livery); }`;
    expect(loudTipProblems(old).length).toBeGreaterThan(0);
  });
  it('the trial tips have no red and a thin ring', () => {
    expect(loudTipProblems()).toEqual([]);
    expect(tokensCss).toMatch(/\.ping-label\s*\{[^}]*background:\s*var\(--dp-paper-200\)/);
  });
});

describe('P33: tips stand out in dark and mark their target with a running light', () => {
  // Owner, 14 Dec 2026: "too subtle, at least on dark mode" and "the circles radiating out of it, looks cheap and basic".
  const raw = readFileSync('src/app/departures.css', 'utf8');
  it('his case: the radiating rings are hidden and replaced by a sweep round the outline', () => {
    expect(raw).toMatch(/\.ping-ring i \{ display: none; \}/);
    expect(raw).toMatch(/\.ping-ring::before \{[^}]*conic-gradient\(from var\(--dp-sweep\)/);
    expect(raw).toMatch(/\.ping-ring\.calm::before \{ animation: none/);
  });
  it('in dark the card is lifted off the page with a blue outline', () => {
    expect(raw).toMatch(/\.ping-label \{\n  background: #2d3139;\n  border-color: color-mix\(in srgb, var\(--dp-clipper\) 70%/);
  });
});

describe('P36: postcards have a frame, the month in script, and an envelope for details', () => {
  // Owner, 14 Dec 2026: "put a little postcardish border around them, just inside the edge ... show the month in the cursive font at the
  // top" and "postcards don't expand. Maybe that shows up from underneath, like an envelope of a different color".
  const raw = readFileSync('src/app/departures-screens.css', 'utf8');
  const sim = readFileSync('src/components/results/SimilarPlaces.tsx', 'utf8');
  it('frame inside the edge and the month in script', () => {
    expect(raw).toMatch(/\.sim-card::before \{[^}]*inset: 5px/);
    expect(raw).toMatch(/\.sim-month \{[^}]*var\(--dp-font-script\)/);
    expect(sim).toMatch(/className="sim-month"[^>]*>\{MONTH_NAMES\[monthIdx\]\}/);
  });
  it('his case: details no longer grow the card; they sit under it as an envelope with room kept below', () => {
    expect(raw).toMatch(/\.sim-card \.sim-detail \{\n  position: absolute;\n  z-index: -1;/);
    expect(raw).toMatch(/\.sim-track \{\n  position: relative;\n  z-index: 1;\n  padding-bottom: \d+px;/);
  });
  it('the normal look hides the script month on the card (the "in May" on the detail line shows in both looks since 15 Dec 2026, P41)', () => {
    expect(readFileSync('src/components/results/results.css', 'utf8')).toMatch(/\.sim-month \{\n  display: none;/);
  });
});
