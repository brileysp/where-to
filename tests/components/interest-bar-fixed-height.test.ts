import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

// Standard P19 (owner, 13 Dec 2026): "make sure the interest bar charts on the "for you" tab are always all the same fixed height." In the trial
// Departures look, a bar with a line of matches under its name (.mi-row.two) grew taller than a plain bar, and taller again when the matches wrapped.
// Every bar has one height: the name and the line under it each stay on one line, cut with an ellipsis.
const ROOT = join(__dirname, '..', '..');
const css = (f: string) => readFileSync(join(ROOT, f), 'utf8');

/** All declarations of every rule whose selector list contains `selector` exactly, joined. */
function rules(sheet: string, selector: string): string {
  let out = '';
  for (const m of sheet.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[1].split(',').map((s) => s.trim()).includes(selector)) out += m[2] + ';';
  }
  return out;
}

const px = (decls: string, prop: string): string | null => {
  const all = [...decls.matchAll(new RegExp(`(?:^|;|\\s)${prop}:\\s*([^;]+)`, 'g'))];
  return all.length ? all[all.length - 1][1].trim() : null;
};

/** What lets one bar be taller than another in the Departures look, as plain sentences; empty when nothing does. */
export function barHeightProblems(departures: string): string[] {
  const S = "html[data-skin='departures']";
  const bad: string[] = [];
  const row = rules(departures, `${S} .mi-row`);
  const two = rules(departures, `${S} .mi-row.two`);
  const h = px(row, 'height');
  if (!h || !/^\d+px/.test(h)) bad.push('the bars have no fixed height');
  const h2 = px(two, 'height');
  if (h2 !== h || px(two, 'min-height') !== '0' && px(two, 'min-height') !== null && px(two, 'min-height') !== h) bad.push('a bar with a line under its name has a different height');
  const nm = rules(departures, `${S} .mi-row.two .mi-nm`);
  if (!/white-space:\s*nowrap/.test(nm)) bad.push('the name on a two-line bar can wrap');
  const line = rules(departures, `${S} .mi-nm small`);
  if (!/white-space:\s*nowrap/.test(line) || !/text-overflow:\s*ellipsis/.test(line)) bad.push('the line under the name can wrap onto more lines');
  return bad;
}

describe('P19: every For You interest bar keeps one fixed height', () => {
  it('in the Departures trial, no bar grows with its content', () => {
    expect(barHeightProblems(css('src/app/departures.css') + '\n' + css('src/app/departures-screens.css'))).toEqual([]);
  });

  it('catches a bar that grows when its matches wrap', () => {
    const grows = "html[data-skin='departures'] .mi-row { border-radius: 6px; }";
    expect(barHeightProblems(grows)).toContain('the bars have no fixed height');
  });
});
