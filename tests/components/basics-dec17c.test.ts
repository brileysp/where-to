import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(p, 'utf8');

/** P95 (owner, 17 Dec 2026): the Basics hint sits only above the buttons, the climate rules hide behind an "i", and Where in the world has no count. */
export function basicsHintProblems(screen: string, picker: string): string[] {
  const out: string[] = [];
  const row = screen.slice(screen.indexOf('const bandRow'), screen.indexOf('const typesOn'));
  const hint = row.indexOf('basicsHint(');
  const pills = row.indexOf('ob2-otp');
  if (hint < 0 || pills < 0 || hint > pills || row.indexOf('basicsHint(', hint + 1) >= 0) out.push('the hint is not once, above the buttons');
  // Since P109 (18 Dec 2026) the "i" sits beside the Climate heading and opens over the page.
  if (!/<InfoTip[^>]*text=\{unitText\(WEATHER_HINT\)\}/.test(screen)) out.push('the climate rules are always shown');
  if (/of \$\{REGION_KEYS\.length\} on/.test(picker)) out.push('Where in the world shows "x of 9 on"');
  return out;
}

/** P96 (owner, 17 Dec 2026): no ticket draws above the top of the list during a re-sort. */
export function ticketAboveListProblems(css: string): string[] {
  return /html\[data-skin='departures'\] \.results-list \{ clip-path: inset\(0 /.test(css) ? [] : ['a ticket can slide out above the list'];
}

describe('17 Dec 2026, Basics and the list', () => {
  it('P95 passes now', () => {
    expect(basicsHintProblems(read('src/components/onboarding-v2/screens/EssentialsScreen.tsx'), read('src/components/onboarding-v2/live/ContinentPicker.tsx'))).toEqual([]);
  });
  it('P95 catches his example: the hint after the buttons, the climate rules always on, "7 of 9 on"', () => {
    const old = `const bandRow = () => (<>{dim === 'weather' && <div className="ob2-fine">{unitText(WEATHER_HINT)}</div>}<div className="ob2-otp"></div><div className="ob2-fine">{basicsHint(isNarrowed(bands, dim), 'one')}</div></>); const typesOn`;
    expect(basicsHintProblems(old, '{`${current.length} of ${REGION_KEYS.length} on.`}')).toHaveLength(3);
  });
  it('P96 passes now', () => expect(ticketAboveListProblems(read('src/app/departures-screens.css'))).toEqual([]));
  it('P96 catches the list with nothing stopping a newcomer above it', () => expect(ticketAboveListProblems('.results-list { position: relative; }')).toHaveLength(1));
});
