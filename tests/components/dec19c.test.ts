import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { COUNTRY_NAMES, entryLook } from '@/lib/places/entry-stamps';

const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf8');

/** P127: the quiz box keeps its Manage DNA link; the Departures look hides only the bar beside it. */
export function manageLinkProblems(box: string, css: string): string[] {
  const out: string[] = [];
  if (!/className="lq-link manage" onClick=\{ctx\.onManage\}>Manage DNA/.test(box)) out.push('no Manage DNA link in the quiz box');
  if (/\.lq-win:has\(\.dq\) \.lq-meter \{ display: none; \}/.test(css)) out.push('the Departures look hides the Manage DNA link');
  return out;
}

/** P128: one tick for every Travel DNA figure: one flap per point at DNA_STEP_MS, the flap shorter than the step. */
export function dnaTickProblems(badge: string, board: string, handoff: string, page: string, css: string): string[] {
  const out: string[] = [];
  const step = Number(badge.match(/DNA_STEP_MS = (\d+)/)?.[1]);
  const fall = Number(css.match(/animation: dp-ft-fall (\d+)ms/)?.[1]);
  if (!(fall > 0 && fall < step)) out.push('a flap is not shorter than one tick');
  if (Number(handoff.match(/HANDOFF_COUNT_STEP_MS = (\d+)/)?.[1]) !== step) out.push('the hand-off ticks at its own speed');
  if (!/n \+= 1;\s*setPct\(n\);/.test(board) || !/DNA_STEP_MS\)/.test(board) || !/cellClass="dpb-cell"/.test(board)) out.push('the last board counts on plain cells or skips numbers');
  if (!/useDnaStepped\(calibration\)/.test(page)) out.push('the Travel DNA page flips every tile at once');
  if (/dp-ft-tile" key=\{i\}/.test(badge)) out.push('the corner shows plain tiles with no flap');
  if (!/\.dpb-cell\.fl1/.test(css)) out.push('board cells do not flap');
  return out;
}

/** P129: stamps tilt up to 19°, and the gap to the next one runs from a small gap to a deeper overlap. */
export function stampSpreadProblems(tilts: number[], src: string): string[] {
  const out: string[] = [];
  if (Math.max(...tilts.map(Math.abs)) < 19) out.push('tilts stay within 16 degrees');
  if (!/x = px \+ w - \(\(\(h >>> 9\) % 37\) - 6\);/.test(src)) out.push('every stamp presses the same narrow amount over the one before');
  return out;
}

/** P130: the map's view box ends just under the Antarctic Peninsula in the Departures look. */
export function mapCropProblems(map: string): string[] {
  return /map\.project\(-64, -65\.5\)/.test(map) && /viewBox=\{`0 0 \$\{map\.width\} \$\{height\}`\}/.test(map) ? [] : ['the map keeps its empty Antarctica'];
}

/** P131: the page texture runs the full page; the visa box is light and repeats the waves stronger. */
export function passportTextureProblems(css: string): string[] {
  const out: string[] = [];
  if (!/\.stamps-sheet \.stamps-body-content \{ align-self: start; min-height: 100%; \}/.test(css)) out.push('the texture stops after the first screen');
  const bg = Number(css.match(/\.dp-visa \{ background: rgba\(70, 52, 24, ([\d.]+)\)/)?.[1]);
  if (!(bg <= 0.06)) out.push('the visa box is too dark');
  if (!/\.dp-visa::before \{[^}]*background: var\(--dp-fresh-waves\);[^}]*opacity: 0\.5;/.test(css)) out.push('no stronger waves inside the visa box');
  return out;
}

/** P132: the place card's corner rules never reach the stamps header, which is left-aligned. */
export function stampsHeaderProblems(css: string): string[] {
  const out: string[] = [];
  if (/html\[data-skin='departures'\] \.detail-sheet > \.detail-sheet-header/.test(css)) out.push('the place card corner room also squeezes the stamps header');
  if (!/\.stamps-sheet \.detail-sheet-title-wrap \{ justify-content: flex-start; text-align: left; \}/.test(css)) out.push('the stamps header is not left-aligned');
  return out;
}

/** P133: Collection is in Oswald poster capitals. */
export function collectionFontProblems(css: string): string[] {
  return /\.stamps-sheet \.stamps-collection-title \{\s*font: 600 20px\/24px var\(--dp-font-display\)/.test(css) ? [] : ['Collection is in the plain heading face'];
}

/** P134: close X, pencil beside the name, no sideways drag. */
export function tripHeaderProblems(sheet: string, css: string): string[] {
  const out: string[] = [];
  if (!/className="detail-close-btn" onClick=\{onClose\} aria-label="Close"/.test(sheet)) out.push('no close X');
  if (!/<div className="lq-tnwrap"><TripName/.test(sheet) || !/\.lq-tnwrap \.lq-tname-h \{ flex: 0 1 auto; \}/.test(css)) out.push('the pencil is not beside the name');
  if (!/\.lq-trip \{ touch-action: pan-y;/.test(css)) out.push('the page can be dragged sideways');
  return out;
}

/** P135: the unlock strip is about a fifth bigger and longer. */
export function unlockProminenceProblems(css: string): string[] {
  const block = css.slice(css.indexOf('/* P135'));
  return /padding: 12px 20px/.test(block) && /\.dp-unlock-t \{ font-size: 13px/.test(block) && /animation-duration: 3\.6s/.test(block) ? [] : ['the unlock strip is still the small first version'];
}

/** P136: the door's example line. */
export function doorExamplesProblems(door: string): string[] {
  return /detail: 'Hiking, skiing, fishing, golf, surfing…'/.test(door) && !/birding, diving/.test(door) ? [] : ['the old example line'];
}

/** P137: the figure is the start plus one per point, held between the bar's share and 100. */
export function onePercentProblems(live: string): string[] {
  return /const percent = Math\.min\(100, Math\.max\(Math\.round\(onMeter\(points \/ barSize\)\), DNA_START_PERCENT \+ points\)\);/.test(live) ? [] : ['an answer is worth less than 1%'];
}

/** P138: the quiz box's grid column is held to the screen width. */
export function quizBoxWidthProblems(css: string): string[] {
  return /\.lq-wrap \{ grid-template-columns: minmax\(0, 1fr\); \}/.test(css) ? [] : ['a long label widens the quiz box off the screen'];
}

/** What the figure reads after `answers` answers with `size` points on the bar, the old way and the new way (for P137's example). */
const oldFigure = (answers: number, size: number) => Math.round(50 + (50 * answers) / size);
const newFigure = (answers: number, size: number) => Math.min(100, Math.max(oldFigure(answers, size), 50 + answers));

describe('18 Dec 2026, sixth batch', () => {
  it('P137 passes now', () => expect(onePercentProblems(read('src/components/onboarding-v2/live/useLiveFlow.ts'))).toEqual([]));
  it('P137 catches his example: about 1% every 2 answers on a 100-point bar', () => {
    expect([1, 2, 3, 4].map((n) => oldFigure(n, 100) - oldFigure(n - 1, 100))).not.toEqual([1, 1, 1, 1]);
    expect([1, 2, 3, 4].map((n) => newFigure(n, 100) - newFigure(n - 1, 100))).toEqual([1, 1, 1, 1]);
    expect(newFigure(100, 100)).toBe(100);
    expect(newFigure(30, 30)).toBe(100);
    expect(onePercentProblems('const percent = Math.round(onMeter(points / barSize));')).toHaveLength(1);
  });
  it('P138 passes now', () => expect(quizBoxWidthProblems(read('src/app/departures-screens.css'))).toEqual([]));
  it('P138 catches the growing column', () => expect(quizBoxWidthProblems('.lq-wrap { display: grid; grid-template-rows: 1fr; }')).toHaveLength(1));
});

describe('18 Dec 2026, fifth batch', () => {
  const css = read('src/app/departures-screens.css');
  it('P127 passes now', () => expect(manageLinkProblems(read('src/components/onboarding-v2/live/QuestionBox.tsx'), css)).toEqual([]));
  it('P127 catches his case: the link hidden with the meter', () => expect(manageLinkProblems('', "html[data-skin='departures'] .lq-win:has(.dq) .lq-meter { display: none; }")).toHaveLength(2));
  it('P128 passes now', () =>
    expect(dnaTickProblems(read('src/components/onboarding-v2/DnaBadge.tsx'), read('src/components/onboarding-v2/DpBoard.tsx'), read('src/components/onboarding-v2/screens/HandoffScreen.tsx'), read('src/components/onboarding-v2/screens/DnaPage.tsx'), css)).toEqual([]));
  it('P128 catches the mixed ticks', () =>
    expect(dnaTickProblems('DNA_STEP_MS = 150 <span className="dp-ft-tile" key={i}>', 'setPct(dna.from + (dna.to - dna.from) * easeInOut(k));', 'HANDOFF_COUNT_STEP_MS = 160', '<DpFlapText text={String(calibration)} />', 'animation: dp-ft-fall 220ms')).toHaveLength(6));
  it('P129 passes now', () => expect(stampSpreadProblems(Object.keys(COUNTRY_NAMES).map((c) => entryLook(c).tilt), read('src/lib/places/entry-stamps.ts'))).toEqual([]));
  it('P129 catches the tidy, barely touching stamps', () => expect(stampSpreadProblems([-16, 16], 'x = px + w - (6 + ((h >>> 9) % 19));')).toHaveLength(2));
  it('P130 passes now', () => expect(mapCropProblems(read('src/components/results/StampsMap.tsx'))).toEqual([]));
  it('P130 catches the full map', () => expect(mapCropProblems('<svg viewBox={`0 0 ${map.width} ${map.height}`}>')).toHaveLength(1));
  it('P131 passes now', () => expect(passportTextureProblems(css)).toEqual([]));
  it('P131 catches the dark box and the short texture', () => expect(passportTextureProblems('.dp-visa { background: rgba(70, 52, 24, 0.12); }')).toHaveLength(3));
  it('P132 passes now', () => expect(stampsHeaderProblems(css)).toEqual([]));
  it('P132 catches the squeezed header', () => expect(stampsHeaderProblems("html[data-skin='departures'] .detail-sheet > .detail-sheet-header .detail-sheet-title-wrap::before { float: right; }")).toHaveLength(2));
  it('P133 passes now', () => expect(collectionFontProblems(css)).toEqual([]));
  it('P133 catches the plain heading', () => expect(collectionFontProblems('.stamps-collection-title { font: 700 17px/22px var(--dp-font-body); }')).toHaveLength(1));
  it('P134 passes now', () => expect(tripHeaderProblems(read('src/components/onboarding-v2/live/TripSheet.tsx'), css)).toEqual([]));
  it('P134 catches his case', () => expect(tripHeaderProblems('<div className="lq-triphd"><TripName name={trip.name} big /></div>', '')).toHaveLength(3));
  it('P135 passes now', () => expect(unlockProminenceProblems(css)).toEqual([]));
  it('P135 catches the small strip', () => expect(unlockProminenceProblems('/* P135 */ .dp-unlock { padding: 10px 16px; }')).toHaveLength(1));
  it('P136 passes now', () => expect(doorExamplesProblems(read('src/components/onboarding-v2/screens/DoorScreen.tsx'))).toEqual([]));
  it('P136 catches the old line', () => expect(doorExamplesProblems("detail: 'Hiking, birding, diving, food…'")).toHaveLength(1));
});
