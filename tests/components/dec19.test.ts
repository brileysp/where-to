import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(p, 'utf8');

/** P107 (owner, 18 Dec 2026): place card name 20px, bookmark and X in the top-right corner. */
export function headerCornerProblems(css: string): string[] {
  const out: string[] = [];
  const block = css.slice(css.indexOf('/* P107'));
  if (!/\.detail-sheet-name \{\s*font-size: 20px;/.test(block)) out.push('the name is not 20px');
  if (!/\.dp-save \{\s*position: absolute;\s*top: -\d+px;\s*right: \d+px;/.test(block) || !/\.detail-close-btn \{\s*position: absolute;\s*top: -\d+px;\s*right: \d+px;/.test(block)) out.push('the bookmark and X are not in the corner');
  if (!/\.detail-sheet-title-wrap::before \{\s*content: '';\s*float: right;/.test(block)) out.push('the name\'s first line runs under the buttons');
  return out;
}

/** P108 (owner, 18 Dec 2026): the Departures quiz box, slate sign in both modes, lamp answers, no auto-advance. */
export function quizBoxProblems(box: string, css: string): string[] {
  const out: string[] = [];
  if (!/className="lq-panel dq"/.test(box) || !/className="dq-sign"/.test(box) || !/className="dq-pict"/.test(box)) out.push('no slate sign with the pictogram and question');
  if (!/TO GO/.test(box) || !/DpFlapText text=\{String\(left\)\.padStart\(2, '0'\)\}/.test(box)) out.push('no flip-tile count of what is left');
  if (!/\.dq-sign \{[^}]*background: #2d3139;/.test(css)) out.push('the sign is not slate');
  const dark = css.slice(css.indexOf('/* P108'));
  if (/@media \(prefers-color-scheme: dark\) \{[^@]*\.dq-sign \{[^}]*background:/.test(dark)) out.push('dark mode changes the slate');
  if (!/\.dq \.lq-row\.sel \.lq-rd \{\s*background: var\(--dp-mustard\);/.test(css)) out.push('a picked answer does not light its lamp');
  return out;
}

/** P109-P111 (owner, 18 Dec 2026): the climate "i" beside its heading, All always there, "No preference" in the middle. */
export function basicsProblems(screen: string, row: string, picker: string, peak: string): string[] {
  const out: string[] = [];
  if (!/info=\{dim === 'weather' \? <InfoTip/.test(screen) || /cost-key-toggle/.test(screen)) out.push('the climate "i" is not beside the heading');
  if (!/ob2-info-pop/.test(row) || !/className="srh-split"/.test(row)) out.push('the explanation does not open over the page');
  if (/\{!all && \(/.test(picker) || !/ob2-all\$\{all \? ' on' : ''\}/.test(picker)) out.push('All comes and goes in What kind of place');
  if (!/'No preference'/.test(peak) || /'In between'/.test(peak)) out.push('the middle of Crowds & prices is not "No preference"');
  return out;
}

/** P112 (owner, 18 Dec 2026): the end of each board animation takes half as long. */
export function endSpeedProblems(board: string): string[] {
  const n = (name: string) => Number(board.match(new RegExp(`${name} = (\\d+)`))?.[1]);
  const before: Record<string, number> = { FINAL_HOLD: 2600, SPIN_MS: 360, SPIN_ROW_MS: 70, SPIN_CELL_MS: 22, DNA_HOLD_MS: 500, DNA_SPIN_MS: 1600, LAND_HOLD: 1400 };
  return Object.entries(before).filter(([k, v]) => !(n(k) <= v / 2)).map(([k]) => `${k} is not halved`);
}

describe('18 Dec 2026, second batch', () => {
  const css = read('src/app/departures-screens.css');
  it('P107 passes now', () => expect(headerCornerProblems(css)).toEqual([]));
  it('P107 catches the old header', () => expect(headerCornerProblems('/* P107 */ .detail-sheet-name { font: 600 26px/30px x; }')).toHaveLength(3));
  it('P108 passes now', () => expect(quizBoxProblems(read('src/components/onboarding-v2/live/QuestionBox.tsx'), css)).toEqual([]));
  it('P108 catches the old box', () => expect(quizBoxProblems('<span className="lq-tag">', '/* P108 */')).toHaveLength(4));
  it('P109-P111 pass now', () =>
    expect(basicsProblems(read('src/components/onboarding-v2/screens/EssentialsScreen.tsx'), read('src/components/onboarding-v2/SummaryRow.tsx'), read('src/components/onboarding-v2/live/PlaceTypePicker.tsx'), read('src/lib/onboarding/peak.ts'))).toEqual([]));
  it('P109-P111 catch his examples', () =>
    expect(basicsProblems('<button className="cost-key-toggle">i</button>', '', "{!all && (<button className=\"ob2-opill ob2-all\">All</button>)}", "['Peak times', 'Leaning peak', 'In between']")).toHaveLength(4));
  it('P112 passes now', () => expect(endSpeedProblems(read('src/components/onboarding-v2/DpBoard.tsx'))).toEqual([]));
  it('P112 catches the old timings', () => expect(endSpeedProblems('FINAL_HOLD = 2600 SPIN_MS = 360 SPIN_ROW_MS = 70 SPIN_CELL_MS = 22 DNA_HOLD_MS = 500 DNA_SPIN_MS = 1600 LAND_HOLD = 1400')).toHaveLength(7));
});
