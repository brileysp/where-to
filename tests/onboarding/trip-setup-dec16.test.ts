import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (f: string) => readFileSync(f, 'utf8');

/** P67 (owner, 16 Dec 2026): trip-setup wording says only what the app does. */
export function tripWordProblems(when: string, home: string, flow: string): string[] {
  const out: string[] = [];
  if (!when.includes('Shorter trips will prioritize places with shorter travel times.')) out.push('How long lacks his sentence');
  if (/far from home rank lower/.test(when)) out.push('How long keeps the old sentence');
  if (/So we can tell which places are a long flight/.test(when)) out.push('Flying from keeps its helper');
  if (/We estimate flights from your airport/.test(home)) out.push('a picked airport still says we estimate flights');
  if (/trip constraints/.test(flow)) out.push('the last moment says trip constraints');
  return out;
}

/** P68 (owner, 16 Dec 2026): plane not pin, real green, five lamps for five places, go-lamp on board pages. */
export function signProblems(home: string, picker: string, css: string, board: string): string[] {
  const out: string[] = [];
  for (const [n, f] of [['home', home], ['picker', picker]] as const) {
    if (/📍 <b>/.test(f)) out.push(`${n}: a picked airport shows a pin`);
    if (!/<PlaneIcon \/>/.test(f)) out.push(`${n}: no plane`);
  }
  const done = css.match(/\.ob2-chap-ch\.done b,[\s\S]*?\}/)?.[0] ?? '';
  if (/dp-score-high/.test(done) || !/var\(--good\)/.test(done)) out.push('a finished chapter is not the score green');
  if (!/locked\[r\] && !clearing && numbered\(r\) \? ' done'/.test(board)) out.push('a blank row lights green');
  if (!/\.dp-golamp \{ display: none; \}/.test(css)) out.push('the go-lamp shows outside board pages');
  return out;
}

/** P69 (owner, 16 Dec 2026): search names why a trip hides a place. */
export function searchHiddenProblems(search: string, shortlist: string): string[] {
  const out: string[] = [];
  if (!/hiddenWhy\?: Readonly<Record<string, string>>/.test(search) || !/Hidden: /.test(search)) out.push('search does not say a place is hidden, or why');
  if (!/hiddenWhy=\{hiddenWhy\}/.test(shortlist)) out.push('the shortlist does not pass the reasons to search');
  return out;
}

describe('P67-P69 trip setup, 16 Dec 2026', () => {
  const when = read('src/components/onboarding-v2/screens/WhenScreen.tsx');
  const home = read('src/components/onboarding-v2/HomeLocation.tsx');
  const flow = read('src/components/onboarding-v2/OnboardingV2Flow.tsx');
  it('P67 passes now', () => expect(tripWordProblems(when, home, flow)).toEqual([]));
  it("P67 catches his examples", () => expect(tripWordProblems('Places far from home rank lower. So we can tell which places are a long flight', "'We estimate flights from your airport.'", 'preferences and trip constraints')).toHaveLength(5));
  const css = read('src/app/departures-screens.css');
  const board = read('src/components/onboarding-v2/DpBoard.tsx');
  it('P68 passes now', () => expect(signProblems(home, read('src/components/onboarding-v2/HomePicker.tsx'), css, board)).toEqual([]));
  it('P68 catches his examples', () => {
    const old = ".ob2-chap-ch.done b,\n.x { background: var(--dp-score-high); }";
    expect(signProblems('📍 <b>', '📍 <b>', old, "locked[r] && !clearing ? ' done'")).toHaveLength(7);
  });
  it('P69 passes now', () => expect(searchHiddenProblems(read('src/components/results/SearchBox.tsx'), read('src/components/onboarding-v2/screens/ShortlistScreen.tsx'))).toEqual([]));
  it('P69 catches his example: Paris hidden by City, shown as Specialist', () => expect(searchHiddenProblems("{'Specialist'}", 'rankedAll={rankedAll}')).toHaveLength(2));
});
