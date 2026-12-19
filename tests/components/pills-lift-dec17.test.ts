import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { flatShoulderProblems } from '@/lib/authoring/flat-shoulders';
import { PATAGONIA_FIXES } from '../../scripts/fix-patagonia-shoulders-dec17';

const read = (p: string) => readFileSync(p, 'utf8');

/** P84 (owner, 17 Dec 2026, pick A): the stamps land on a visa page; a region with no stamps draws none. */
export function visaPageProblems(src: string, css: string): string[] {
  const out: string[] = [];
  if (!/className="dp-entry dp-visa"/.test(src)) out.push('no visa page behind the stamps');
  if (!/<span className="dp-visa__lbl">VISAS<\/span>/.test(src)) out.push('no VISAS line');
  if (!/if \(!stamps\.length\) return null;/.test(src)) out.push('an empty region still draws a page');
  // The inner rule is an outline since P92 (the page shows through the box).
  if (!/\.dp-visa \{[\s\S]{0,500}border: 1px solid[\s\S]{0,700}(inset 0 0 0 4px|outline: 1px solid[\s\S]{0,80}outline-offset: -\d+px)/.test(css)) out.push('no thin double rule');
  return out;
}

/** P86/P87 (owner, 17 Dec 2026, picks A and A): the DNA page's meter is the flip-tile board; the levels are four words. */
export function dnaPageProblems(src: string): string[] {
  const out: string[] = [];
  if (!/<div className="dp-dnaboard">[\s\S]{0,120}<DpFlapText text=\{String\((?:calibration|shownCal)\)\}/.test(src)) out.push('the meter is still the colour bar');
  if (!/className="dp-lvseg"[\s\S]{0,400}LEVEL_LABELS\[l\]/.test(src)) out.push('the levels are still dots');
  if (!/\{departures \? null : \(\s*<div className="lvm"/.test(src)) out.push('the dots still show in the trial look');
  return out;
}

describe('17 Dec 2026, his picks', () => {
  it('P84 passes now', () => expect(visaPageProblems(read('src/components/results/StampsSheet.tsx'), read('src/app/departures-screens.css'))).toEqual([]));
  it('P84 catches his example: stamps on bare paper', () => expect(visaPageProblems('<div className="dp-entry" style={{ height }}>', '')).toHaveLength(4));
  it('P86/P87 pass now', () => expect(dnaPageProblems(read('src/components/onboarding-v2/screens/DnaPage.tsx'))).toEqual([]));
  it('P86/P87 catch his example: the rainbow bar and the four dots', () => {
    expect(dnaPageProblems('<div className="ob2-sharp"><span>How well we know you</span><div className="m"><i /></div></div><div className="lvm">')).toHaveLength(3);
  });
});

describe('S22 season-bound interests have shoulder months', () => {
  it("catches his example: Torres del Paine's flat 10 from September to May", () => {
    const flat = [10, 10, 10, 10, 10, 6, 6, 6, 10, 10, 10, 10];
    expect(flatShoulderProblems({ name: 'Torres del Paine', low: [6, 7, 8], monthly: { campingBackcountry: flat, nationalParks: flat, landscapePhotography: flat } })).toHaveLength(3);
  });
  it('the fix passes: May and September sit well under high summer', () => {
    for (const f of PATAGONIA_FIXES) {
      expect(flatShoulderProblems({ name: f.place, low: [6, 7, 8], monthly: f.curves })).toEqual([]);
      for (const v of Object.values(f.curves)) {
        expect(v[0] - v[4]).toBeGreaterThanOrEqual(2.5);
        expect(v[0] - v[8]).toBeGreaterThanOrEqual(2.5);
        expect(v.every((x) => x > 0)).toBe(true);
      }
    }
  });
});

/** P88 (owner, 17 Dec 2026): one pill on the list and the place card: 32px, no outline when unpicked, the score on the corner. */
export function unifiedPillProblems(css: string): string[] {
  const out: string[] = [];
  const both = ":is(.lq-chipstick, .lq-how-stage, .interest-chip-row) .ichip {";
  const i = css.indexOf(both);
  if (i < 0) return ['the list and the place card do not share one pill'];
  const block = css.slice(i, css.indexOf('}', i));
  if (!/min-width: 36px/.test(block) || !/height: 36px/.test(block)) out.push('the pill is not 36px (32px until P99)');
  if (!/border: 0/.test(block)) out.push('an unpicked pill still has an outline');
  if (/\.interest-chip-row \.ichip \{[^}]*height: 48px/.test(css)) out.push('the place card still has 48px pills');
  if (!/\.interest-chip-row \.ichip-bubble \{[^}]*top: -7px/.test(css)) out.push('the score is not on the corner');
  return out;
}

/** P89 (owner, 17 Dec 2026): the first list tip sits above the pills on Departures. */
export function tipAboveProblems(src: string): string[] {
  return /\{ \.\.\.LIST_TIPS\[0\], place: 'above' \}/.test(src) ? [] : ['the sort tip still sits under the pills'];
}

/** P90 (owner, 17 Dec 2026): Departures is the default; ?skin=classic brings back the classic look. */
export function defaultLookProblems(src: string): string[] {
  const out: string[] = [];
  if (!/DEFAULT_SKIN: 'departures' \| 'normal' = 'departures'/.test(src)) out.push('Departures is not the default');
  if (!/q==='classic'\)\{q='normal'\}/.test(src)) out.push('?skin=classic does not bring the classic look back');
  return out;
}

describe('17 Dec 2026, pills, tip and the default look', () => {
  const css = read('src/app/departures-screens.css');
  it('P88 passes now', () => expect(unifiedPillProblems(css)).toEqual([]));
  it("P88 catches his example: 48px place-card pills with a grey outline", () => {
    expect(unifiedPillProblems(".ichip { height: 48px; border: 1px solid var(--border); }")).toHaveLength(1);
    expect(unifiedPillProblems(":is(.lq-chipstick, .lq-how-stage, .interest-chip-row) .ichip { min-width: 48px; height: 48px; border: 1px solid #7d8696; }")).toHaveLength(3);
  });
  it('P89 passes now', () => expect(tipAboveProblems(read('src/components/onboarding-v2/screens/ShortlistScreen.tsx'))).toEqual([]));
  it('P89 catches the old tip under the pills', () => expect(tipAboveProblems('const DP_LIST_TIPS = [ LIST_TIPS[0],')).toHaveLength(1));
  it('P90 passes now', () => expect(defaultLookProblems(read('src/lib/skin-script.ts'))).toEqual([]));
  it('P90 catches the trial switch', () => expect(defaultLookProblems("if(localStorage.getItem(k)==='departures')")).toHaveLength(2));
  it('P90: the switch script turns Departures on with nothing stored, and off with ?skin=classic', async () => {
    const { SKIN_SCRIPT } = await import('@/lib/skin-script');
    const run = (search: string, store: Record<string, string> = {}) => {
      const attrs: Record<string, string> = {};
      const ls = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
      const doc = { documentElement: { setAttribute: (n: string, v: string) => { attrs[n] = v; } } };
      new Function('location', 'localStorage', 'document', SKIN_SCRIPT)({ search }, ls, doc);
      return attrs;
    };
    expect(run('')['data-skin']).toBe('departures');
    expect(run('')['data-dp-emoji']).toBe('');
    expect(run('?skin=classic')['data-skin']).toBeUndefined();
    const kept = { wt_skin: 'normal' };
    expect(run('', kept)['data-skin']).toBeUndefined();
    expect(run('?skin=departures', kept)['data-skin']).toBe('departures');
  });
});
