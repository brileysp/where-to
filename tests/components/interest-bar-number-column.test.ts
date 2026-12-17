import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

// Standard P21 (owner, 14 Dec 2026, phone screenshots of Costa Rica's For You tab in the trial Departures look): "Little glitch in showing
// the numbers" — a dashed bar end ran under "51%" and cut through the 5; "The NA bar is also a different size and shape, it should match."
// Cause: bars were measured across the whole row, under the number, and the row's outline was drawn beneath the coloured bar, so only
// the empty "Not here" row showed its box.
const ROOT = join(__dirname, '..', '..');
const read = (f: string) => readFileSync(join(ROOT, f), 'utf8');
const S = "html[data-skin='departures']";

function rules(sheet: string, selector: string): string {
  let out = '';
  for (const m of sheet.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[1].split(',').map((s) => s.trim()).includes(selector)) out += m[2] + ';';
  }
  return out;
}

/** What lets a bar run under its number, or the "Not here" row look different, as plain sentences; empty when nothing does. */
export function barNumberProblems(departures: string, forYou: string): string[] {
  const bad: string[] = [];
  const fills = [...forYou.matchAll(/className="mi-(?:fill|ghost)"[^\n]*/g)].map((m) => m[0]);
  if (!fills.length || fills.some((f) => !f.includes('var(--mi-track'))) bad.push('a bar is measured across the whole row, under the number');
  const row = rules(departures, `${S} .mi-row`);
  const track = row.match(/--mi-track:\s*calc\(100% - (\d+)px\)/);
  const pc = rules(departures, `${S} .mi-pc`).match(/flex:\s*0 0 (\d+)px/);
  if (!track) bad.push('the Departures bars have no track that stops before the number');
  if (!pc || (track && pc[1] !== track[1])) bad.push('the number has no column of its own, as wide as the space the bars leave');
  // Since 15 Dec 2026 (review A6, P40) every row is the normal look's filled row, so "Not here" matches by having no box of its own.
  if (/box-shadow:/.test(row)) bad.push("the row's outline is drawn under the bars, so only an empty row shows its box");
  const na = rules(departures, `${S} .mi-row.na`);
  if (/(?:^|;|\s)(?:height|border|border-radius|box-shadow|background|padding)\s*:/.test(na)) bad.push('the "Not here" row has its own box');
  return bad;
}

describe('Departures For You bars: number column and one box for every row (P21)', () => {
  it('his example: the old styles let a bar end cut through "51%" and boxed only the Not here row', () => {
    const oldCss = `${S} .mi-row { height: 50px; border-radius: 6px; box-shadow: inset 0 0 0 1px var(--dp-rule); } ${S} .mi-pc { font: 600 14px/18px mono; }`;
    const oldTsx = '<span className="mi-fill" style={{ width: `${r.pct}%` }} />';
    expect(barNumberProblems(oldCss, oldTsx).length).toBeGreaterThan(0);
  });
  it('the trial styles keep every bar out of the number column and give every row the same box', () => {
    // (an outline drawn under the bars is still caught above)
    expect(barNumberProblems(read('src/app/departures-screens.css'), read('src/components/results/ForYouTab.tsx'))).toEqual([]);
  });
});
