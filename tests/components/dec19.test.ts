import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(p, 'utf8');

/** P107 (owner, 18 Dec 2026): place card name 20px, bookmark and X in the top-right corner. */
export function headerCornerProblems(css: string): string[] {
  const out: string[] = [];
  const block = css.slice(css.indexOf('/* P107'));
  if (!/\.detail-sheet-name \{\s*font-size: 20px;/.test(block)) out.push('the name is not 20px');
  if (!/\.dp-save \{\s*position: absolute;\s*top: -?\d+px;\s*right: \d+px;/.test(block) || !/\.detail-close-btn \{\s*position: absolute;\s*top: -?\d+px;\s*right: \d+px;/.test(block)) out.push('the bookmark and X are not in the corner');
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

/** P114 (owner, 18 Dec 2026): the current dot blinks from colour to clear, never grows. */
export function dotBlinkProblems(css: string): string[] {
  const out: string[] = [];
  const k = css.match(/@keyframes ob2-dot-blink \{([^\n]*)\}/)?.[1] ?? '';
  if (!/\.ob2-chap-dots i\.c \{ animation: ob2-dot-blink/.test(css) || !k) out.push('the current dot does not blink');
  if (/scale|box-shadow/.test(k) || /@keyframes ob2-dot-pulse/.test(css)) out.push('the dot still grows');
  if (k && !/background-color: var\(--border\)/.test(k)) out.push('the dot does not go clear');
  return out;
}

/** P115 (owner, 18 Dec 2026): "Your Travel DNA is updated" in the board heading's typeface and colours, lighting up then going dark. */
export function doneLampProblems(css: string): string[] {
  const out: string[] = [];
  const rule = css.match(/\.gm-dp-line\.done \{([^}]*)\}/)?.[1] ?? '';
  const head = css.match(/\.dpb-head \{([^}]*)\}/)?.[1] ?? '';
  const face = (r: string) => r.match(/font: \d+ [\d.]+px\/[\d.]+ ('[^']+')/)?.[1];
  if (!face(rule) || face(rule) !== face(head) || !/text-transform: uppercase/.test(rule)) out.push('not the board heading\'s typeface');
  if (/var\(--good/.test(rule) || !/color: #f2c14e/.test(rule)) out.push('green, not the board\'s colours');
  const k = css.match(/@keyframes dp-done-lamp \{([\s\S]*?)\n\}/)?.[1] ?? '';
  if (!/text-shadow: 0 0 10px/.test(k) || !/100% \{ opacity: 0;/.test(k) || /scale/.test(k)) out.push('it does not light up and go dark');
  return out;
}

/** P116 (owner, 18 Dec 2026): one Travel DNA badge everywhere top right, emoji close to the figure, tappable in the intro. */
export function badgeProblems(bar: string, list: string, gm: string, flow: string, css: string, ob = ''): string[] {
  const out: string[] = [];
  if (!/<DnaBadge /.test(bar) || !/<DnaFigure pct=\{(?:live\.percent|Math\.min\(100, live\.percent \+ \(p\.dnaBonus \?\? 0\)\))\} \/>/.test(list) || !/<DnaBadge pct=\{cornerPct\}/.test(gm)) out.push('not one badge in every corner');
  if (!/\.ob2-handoff-dna \{ pointer-events: none; \}/.test(ob)) out.push('the flown hand-off figure covers the corner badge and eats its taps');
  if (!/html\[data-skin='departures'\] \.dnab \{[^}]*gap: 2px;/.test(css) || !/\.lq-sticky \.lq-prof\.dnab \{ gap: 2px;/.test(css)) out.push('the emoji sits apart from the figure');
  if (!/onDna=\{\(\) => openDnaSheet\(\)\}/.test(flow) || !/dnaSheet && \(inFlow \|\| !!handoff\)/.test(flow)) out.push('tapping it in the intro does not open the Travel DNA page');
  return out;
}

/** P117 (owner, 18 Dec 2026): the hand-off figure on flip tiles counts 35 to 40 before it flies; the corner and the last board carry on from 40. */
export function handoffCountProblems(screen: string, live: string, flow: string): string[] {
  const out: string[] = [];
  if (!/<DnaFigure pct=\{shown\} \/>/.test(screen) || !/HANDOFF_COUNT_AT < HANDOFF_FLY_AT|HANDOFF_COUNT_AT = \d+/.test(screen)) out.push('the figure is not on flip tiles counting up');
  const at = Number(screen.match(/HANDOFF_COUNT_AT = (\d+)/)?.[1]);
  const step = Number(screen.match(/HANDOFF_COUNT_STEP_MS = (\d+)/)?.[1]);
  const fly = Number(screen.match(/HANDOFF_FLY_AT = (\d+)/)?.[1]);
  if (!(at + 5 * step + 300 <= fly)) out.push('it flies before the count reaches 40');
  if (!/DNA_HANDOFF_PERCENT = 40;/.test(live) || !/dnaTo=\{DNA_HANDOFF_PERCENT\}/.test(flow) || !/isTripScreen\(screen\) \? (?:withBonus\()?DNA_HANDOFF_PERCENT/.test(flow) || !/from=\{(?:withBonus\()?DNA_HANDOFF_PERCENT\)?\}\s*to=\{(?:withBonus\()?DNA_START_PERCENT\)?\}/.test(flow)) out.push('the next figure does not start from 40');
  return out;
}

/** P118 (owner, 18 Dec 2026): on the last board the corner badge moves with the board's count. */
export function cornerSyncProblems(board: string, gm: string, flow: string): string[] {
  const out: string[] = [];
  if (!/countRef\.current\?\.\(whole\)/.test(board) || !/onCount=\{corner \? setCornerPct : undefined\}/.test(gm)) out.push('the corner does not follow the board');
  if (!/<DnaBadge pct=\{cornerPct\} className="ob2-top-dna" steps \/>/.test(gm)) out.push('the corner flaps other digits while the board shows the real one');
  if (!/to=\{(?:withBonus\()?DNA_START_PERCENT\)?\}\s*corner/.test(flow)) out.push('the last board has no corner badge');
  return out;
}

/** P119 (owner, 18 Dec 2026): every step of the quiz box has the new slate sign, not only the questions. */
export function boxStepsProblems(box: string): string[] {
  const out: string[] = [];
  for (const t of ['Your chips', 'Keep building your DNA', 'Your chips for the new interests', 'All set for now']) if (!new RegExp(`<PanelShell tag="${t}"`).test(box)) out.push(`"${t}" keeps the old header`);
  if (!/function PanelShell[\s\S]{0,600}className="dq-sign"/.test(box)) out.push('the frame has no slate sign');
  return out;
}

describe('18 Dec 2026, third batch', () => {
  const css = read('src/app/departures-screens.css');
  const ob = read('src/components/onboarding-v2/onboarding-v2.css');
  const flow = read('src/components/onboarding-v2/OnboardingV2Flow.tsx');
  const gm = read('src/components/onboarding-v2/GlobeMoment.tsx');
  it('P114 passes now', () => expect(dotBlinkProblems(ob)).toEqual([]));
  it('P114 catches the growing pulse', () => expect(dotBlinkProblems('.ob2-chap-dots i.c { animation: ob2-dot-pulse 1.6s; } @keyframes ob2-dot-pulse { 50% { transform: scale(1.35); } }')).toHaveLength(2));
  it('P115 passes now', () => expect(doneLampProblems(css)).toEqual([]));
  it('P115 catches the green pulse', () => expect(doneLampProblems(".dpb-head { font: 600 10px/1 'IBM Plex Mono'; } .gm-dp-line.done { color: var(--good-ink, var(--good)); font-weight: 600; } @keyframes dp-done-lamp {\n 14% { transform: scale(1.05); }\n}")).toHaveLength(3));
  it('P116 passes now', () => expect(badgeProblems(read('src/components/onboarding-v2/TopBar.tsx'), read('src/components/onboarding-v2/screens/ShortlistScreen.tsx'), gm, flow, css, ob)).toEqual([]));
  it('P116 catches two designs and a dead intro badge', () => expect(badgeProblems('<span className="ob2-top-dna"><span>🧬</span>{dna}%</span>', '<span>🧬</span><DpFlapText />', '', '<TopBar dna={cornerDna} />', '.lq-sticky .lq-prof { gap: 5px; }')).toHaveLength(4));
  it('P117 passes now', () => expect(handoffCountProblems(read('src/components/onboarding-v2/screens/HandoffScreen.tsx'), read('src/components/onboarding-v2/live/useLiveFlow.ts'), flow)).toEqual([]));
  it('P117 catches the plain 35% that flies at once', () => expect(handoffCountProblems('<span>🧬</span>{dna}% HANDOFF_FLY_AT = 1900', 'DNA_PREFERENCES_PERCENT = 35;', 'from={DNA_PREFERENCES_PERCENT}')).toHaveLength(3));
  it('P118 passes now', () => expect(cornerSyncProblems(read('src/components/onboarding-v2/DpBoard.tsx'), gm, flow)).toEqual([]));
  it('P118 catches a board with no corner', () => expect(cornerSyncProblems('', '<DpBoard dna={{ from, to }} />', 'to={DNA_START_PERCENT}')).toHaveLength(3));
  it('P119 passes now', () => expect(boxStepsProblems(read('src/components/onboarding-v2/live/QuestionBox.tsx'))).toEqual([]));
  it('P119 catches the old chips header', () => expect(boxStepsProblems('<div className="lq-r"><span className="lq-tag">Your chips</span></div>')).toHaveLength(5));
});

/** P121 (owner, 18 Dec 2026): the Basics button sits at the end of the page, not stuck to the bottom. */
export function basicsFootProblems(screen: string, ob: string): string[] {
  return /className="ob2-foot ob2-foot-inline"/.test(screen) && /\.ob2-foot\.ob2-foot-inline \{ position: static; \}/.test(ob) ? [] : ['the Basics button is stuck to the bottom of the screen'];
}

/** P122 (owner, 18 Dec 2026): a flip tile that changes falls once; no flutter through other characters. */
export function oneFlipProblems(flap: string, css: string, badge: string): string[] {
  const out: string[] = [];
  if (/Math\.random|setInterval/.test(flap) || !/' fl1'/.test(flap)) out.push('a changing tile flutters through other characters');
  if (!/\.dp-ft-tile\.fl1[^{]*\{[^}]*animation: dp-ft-fall \d+ms/.test(css) || /\.dp-ft-tile\.mv/.test(css)) out.push('the tile does not fall once');
  if (!/n \+ Math\.sign\(target - n\)/.test(badge)) out.push('a jump of several points is one blur, not a flip per point');
  return out;
}

/** P123 (owner, 18 Dec 2026): closing the Travel DNA page after changes spins the corner figure up 2, 3, 4 or 5 points. */
export function dnaSpinUpProblems(flow: string, list: string): string[] {
  const out: string[] = [];
  if (!/dnaSnap\.current = dnaPrint\(\);/.test(flow) || !/setDnaBonus\(\(b\) => b \+ Math\.min\(5, n \+ 1\)\)/.test(flow)) out.push('closing the page does not add points for the changes');
  if ((flow.match(/setDnaSheet\(false\)/g) ?? []).length !== 1) out.push('some way of closing the page skips the count');
  if (!/withBonus\(DNA_HANDOFF_PERCENT\)/.test(flow) || !/live\.percent \+ \(p\.dnaBonus \?\? 0\)/.test(list)) out.push('the corner figure does not show the added points');
  return out;
}

/** P124 (owner, 18 Dec 2026): the unlock is a slate strip saying LIST UNLOCKED, lamp to green, words light then dark, then gone. */
export function unlockStripProblems(list: string, css: string): string[] {
  const out: string[] = [];
  if (!/className="dp-unlock"/.test(list) || !/>List unlocked</.test(list)) out.push('no slate strip saying List unlocked');
  if (!/\.dp-unlock \{[^}]*background: #2d3139;/.test(css)) out.push('the strip is not slate');
  if (!/@keyframes dp-unlock-lamp \{[^@]*#5fd08a/.test(css)) out.push('the lamp does not turn green');
  if (!/@keyframes dp-unlock-strip \{[^@]*100% \{ opacity: 0;/.test(css)) out.push('the strip stays');
  return out;
}

/** P125 (owner, 18 Dec 2026): marking a place during the tips never ends them, so tip 3 (the bookmark) always plays. */
export function tipThreeProblems(list: string, live: string): string[] {
  return /markedPlace/.test(list) || /markedPlace/.test(live) ? ['a stamp or save ends the tips before tip 3'] : [];
}

/** P126 (owner, 18 Dec 2026): the place card's bookmark and X are centred on the name's first line. */
export function cardIconsProblems(css: string): string[] {
  const block = css.slice(css.indexOf('/* P107'));
  const top = Number(block.match(/\.dp-save \{\s*position: absolute;\s*top: (-?\d+)px;/)?.[1]);
  const float = block.match(/title-wrap::before \{[^}]*height: (\d+)px;/)?.[1];
  const out: string[] = [];
  // 8px header padding + half the 24px line = 20px; a 36px button centred there starts at 2px.
  if (top !== 2) out.push('the buttons are not centred on the name\'s first line');
  if (float !== '24') out.push('the name\'s first line runs under the buttons');
  return out;
}

describe('18 Dec 2026, fourth batch', () => {
  const css = read('src/app/departures-screens.css');
  const ob = read('src/components/onboarding-v2/onboarding-v2.css');
  const flow = read('src/components/onboarding-v2/OnboardingV2Flow.tsx');
  const list = read('src/components/onboarding-v2/screens/ShortlistScreen.tsx');
  it('P121 passes now', () => expect(basicsFootProblems(read('src/components/onboarding-v2/screens/EssentialsScreen.tsx'), ob)).toEqual([]));
  it('P121 catches the sticky button', () => expect(basicsFootProblems('<div className="ob2-foot">', '.ob2-foot { position: sticky; }')).toHaveLength(1));
  it('P122 passes now', () => expect(oneFlipProblems(read('src/components/results/DpFlapText.tsx'), css, read('src/components/onboarding-v2/DnaBadge.tsx'))).toEqual([]));
  it('P122 catches the flutter', () => expect(oneFlipProblems('setInterval(() => set[Math.floor(Math.random() * 10)])', '.dp-ft-tile.mv { animation: dp-spin-flap 90ms infinite; }', '')).toHaveLength(3));
  it('P123 passes now', () => expect(dnaSpinUpProblems(flow, list)).toEqual([]));
  it('P123 catches a close that counts nothing', () => expect(dnaSpinUpProblems('onBack: () => setDnaSheet(false), onSave: () => setDnaSheet(false)', '<DnaFigure pct={live.percent} />')).toHaveLength(3));
  it('P124 passes now', () => expect(unlockStripProblems(list, css)).toEqual([]));
  it('P124 catches the yellow pill', () => expect(unlockStripProblems('<div className="lq-pop">Full list unlocked</div>', '.lq-pop { background: var(--lq-gold); }')).toHaveLength(4));
  it('P125 passes now', () => expect(tipThreeProblems(list, read('src/components/onboarding-v2/live/useLiveFlow.ts'))).toEqual([]));
  it('P125 catches his case: the stamp ends the tips', () => expect(tipThreeProblems('onToggleVisited={(id) => { toggleVisited(id); live.markedPlace(); }}', '')).toHaveLength(1));
  it('P126 passes now', () => expect(cardIconsProblems(css)).toEqual([]));
  it('P126 catches the jammed corner', () => expect(cardIconsProblems("/* P107 */ .dp-save { position: absolute; top: -15px; } .title-wrap::before { float: right; height: 16px; }")).toHaveLength(2));
});
