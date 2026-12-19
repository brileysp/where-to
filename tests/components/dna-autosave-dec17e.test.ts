import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(p, 'utf8');

/** P98 (owner, 17 Dec 2026): the Travel DNA saves itself on the list; no "Save to my Travel DNA" button. */
export function autosaveProblems(flow: string, list: string): string[] {
  const out: string[] = [];
  if (/>\s*Save to my Travel DNA\s*</.test(list)) out.push('the "Save to my Travel DNA" button is still on the list');
  if (!/const autoProfile = screen === 'results' && !entry\.fresh \?/.test(flow)) out.push('the Travel DNA does not save itself on the list (or saves on a test run)');
  if (!/await saveTravelProfile\(profile\)[\s\S]{0,120}autoSaved\.current = autoProfile/.test(flow)) out.push('a saved Travel DNA is saved again and again');
  return out;
}

/** P99 (owner, 17 Dec 2026): round interest pills 36px, emoji 20px, 12px apart, in the list and on the place card. */
export function pillSizeProblems(css: string): string[] {
  const out: string[] = [];
  const sel = ":is(.lq-chipstick, .lq-how-stage, .interest-chip-row) .ichip";
  if (!css.includes(`${sel} {\n  min-width: 36px;\n  height: 36px;`)) out.push('round pills are not 36px');
  if (!css.includes(`${sel}-emoji {\n  font-size: 20px;`)) out.push('emoji is not 20px');
  if (!/\.interest-chip-row \{\n  gap: 12px;/.test(css) || !/\.lq-chipstick \.quick-chip-row \{ gap: 12px; \}/.test(css)) out.push('pills are not 12px apart');
  return out;
}

describe('17 Dec 2026, Travel DNA saves itself; bigger round pills', () => {
  const flow = () => read('src/components/onboarding-v2/OnboardingV2Flow.tsx');
  const list = () => read('src/components/onboarding-v2/screens/ShortlistScreen.tsx');
  const css = () => read('src/app/departures-screens.css');
  it('P98 passes now', () => expect(autosaveProblems(flow(), list())).toEqual([]));
  it('P98 catches his screenshot: the button at the bottom of the list, nothing saving by itself', () => {
    expect(autosaveProblems('', '<button type="button" className="ob2-btn" onClick={p.onSave}>\n          Save to my Travel DNA\n        </button>')).toHaveLength(3);
  });
  it('P99 passes now', () => expect(pillSizeProblems(css())).toEqual([]));
  it('P99 catches the 32px pills 8px apart he found hard to tap', () => {
    expect(pillSizeProblems(":is(.lq-chipstick, .lq-how-stage, .interest-chip-row) .ichip {\n  min-width: 32px;\n  height: 32px;\n.interest-chip-row {\n  gap: 8px;")).toHaveLength(3);
  });
});
