import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(p, 'utf8');

/** P103 (owner, 18 Dec 2026): more real names on every scrambled board, and a board never ends sitting still on random letters. */
export function scrambleEndProblems(board: string): string[] {
  const out: string[] = [];
  const m = board.match(/SCRAMBLE_CLARITY = \{ intro: ([\d.]+), love: ([\d.]+), rank: ([\d.]+), vibes: ([\d.]+) \}/);
  const before = [0.1, 0.18, 0.28, 0.28];
  if (!m || m.slice(1).some((v, i) => Number(v) < before[i] + 0.1 - 1e-9)) out.push('real names are not 10 points more frequent at every step');
  const ends = board.slice(board.indexOf('const endStarts'), board.indexOf('if (reduced)'));
  // A row of random letters spins away at once; only a real name waits until it has been read.
  if (!/if \(r\.name\) return Math\.max\(now, r\.t0 \+ settleMs \+ LAND_HOLD\);\s*return now;/.test(ends)) out.push('random letters can land and sit still before the board clears');
  if (/Math\.max\(now, \.\.\.st\.map/.test(board)) out.push('the board waits for every row to land, random letters too');
  // Hint words are gone altogether since P120 (18 Dec 2026), so none can hold rows of random letters at the end.
  if (/startWord|WORD_HOLD/.test(board)) out.push('a hint word can still hold its rows of random letters to the end');
  return out;
}

/** P104 (owner, 18 Dec 2026): "Your Travel DNA is updated" shows, pulses a moment and goes. */
export function doneLineProblems(gm: string, css: string): string[] {
  const out: string[] = [];
  if (!/gm-dp-line\$\{showNext \|\| tapReady \? ' done' : ''\}/.test(gm)) out.push('the line gets no "done" state');
  // Since P115 (18 Dec 2026) it lights up like a lamp and goes dark, instead of pulsing.
  const anim = css.match(/@keyframes dp-done-lamp \{([\s\S]*?)\n\}/)?.[1] ?? '';
  if (!/\.gm-dp-line\.done \{[^}]*animation: dp-done-lamp [\d.]+s ease forwards/.test(css)) out.push('the line does not pulse');
  if (!/100% \{ opacity: 0;/.test(anim)) out.push('the line stays instead of going');
  return out;
}

/** P105 (owner, 18 Dec 2026): the hand-off screen between You and This trip, the DNA figure in the corner, and the pulsing current dot. */
export function handoffProblems(flow: string, screen: string, bar: string, css: string): string[] {
  const out: string[] = [];
  if (!/screen === 'been' && next && isTripScreen\(next\)\) \{\s*setHandoff\(next\)/.test(flow)) out.push('no hand-off screen after "Where have you been?"');
  if (!/HANDOFF_TITLE = 'Saved to your Travel DNA'/.test(screen) || !/HANDOFF_NEXT = 'Now, let’s talk about your trip'/.test(screen) || !/DNA icon/.test(screen)) out.push('the hand-off does not say his words');
  if (!/dnaRef=\{corner\}/.test(screen) || !/translate\(\$\{b\.left - a\.left\}px/.test(screen)) out.push('the DNA figure does not fly into the corner');
  if (!/i === 0 \? \{ \.\.\.c, state: 'done'/.test(screen)) out.push('"You" does not turn green');
  if (!/disabled=\{!tripOn\}/.test(screen) || /setTimeout\([^)]*onContinue/.test(screen)) out.push('the hand-off moves on by itself or Continue is on too soon');
  if (!/'d c'/.test(bar) || !/\.ob2-chap-dots i\.c \{ animation: ob2-dot-blink/.test(css) || !/\.ob2-chap\.still \.ob2-chap-dots i\.c \{ animation: none/.test(css)) out.push('the current dot does not pulse on question screens and stay solid on the hand-off');
  if (!/cornerDna = mode === 'trip' && isTripScreen\(screen\)/.test(flow)) out.push('the DNA figure leaves the corner on the trip questions');
  return out;
}

/** P106 (owner, 18 Dec 2026): the intro's second step says "Share what you want from your upcoming trip." on one line on a 375px phone. */
export function introLineProblems(intro: string, css: string): string[] {
  const out: string[] = [];
  if ((intro.match(/Share what you want from your upcoming trip\./g) ?? []).length !== 2) out.push('the line is not his wording in both looks');
  if (!/\.gm-dp-steps li span \{\s*font-size: 14px;/.test(css)) out.push('the line is too big to fit one line at 375px');
  return out;
}

describe('18 Dec 2026, onboarding boards and the hand-off', () => {
  const board = read('src/components/onboarding-v2/DpBoard.tsx');
  const gm = read('src/components/onboarding-v2/GlobeMoment.tsx');
  const dpCss = read('src/app/departures-screens.css');
  const obCss = read('src/components/onboarding-v2/onboarding-v2.css');
  it('P103 passes now', () => expect(scrambleEndProblems(board)).toEqual([]));
  it('P103 catches his case: old clarity, and every row landing and holding before the clear', () => {
    const old = `SCRAMBLE_CLARITY = { intro: 0.1, love: 0.18, rank: 0.28, vibes: 0.28 } const endStarts if (clearFrom == null) clearFrom = Math.max(now, ...st.map((r) => r.t0 + settleMs)) + LAND_HOLD; const startWord`;
    expect(scrambleEndProblems(old)).toHaveLength(4);
  });
  it('P104 passes now', () => expect(doneLineProblems(gm, dpCss)).toEqual([]));
  it('P104 catches the line that just stays', () => expect(doneLineProblems('<p className="gm-dp-line">{showNext || tapReady ? DP_DONE_LINE : lines[0]}</p>', '')).toHaveLength(3));
  it('P105 passes now', () =>
    expect(handoffProblems(read('src/components/onboarding-v2/OnboardingV2Flow.tsx'), read('src/components/onboarding-v2/screens/HandoffScreen.tsx'), read('src/components/onboarding-v2/TopBar.tsx'), obCss)).toEqual([]));
  it('P105 catches the old flow: "Where have you been?" straight into the trip questions, no pulse', () => expect(handoffProblems('go(next);', '', "className={k < c.filled ? 'd' : ''}", '')).toHaveLength(7));
  it('P106 passes now', () => expect(introLineProblems(read('src/components/onboarding-v2/screens/IntroScreen.tsx'), dpCss)).toEqual([]));
  it('P106 catches the old line', () => expect(introLineProblems("Share what you're thinking for your upcoming trip.", '')).toHaveLength(2));
});
