import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';

// P52 (owner, 16 Dec 2026): "Use the middle option" (B2) ... "align all the stuff on the top row, then build it. In both versions."
const SCREEN = 'src/components/onboarding-v2/screens/ShortlistScreen.tsx';
const CSS = 'src/components/onboarding-v2/onboarding-v2.css';

export function rowB2Problems(screen: string, css: string): string[] {
  const out: string[] = [];
  if (/visited-stat-btn|results-stats-row|Show saved/.test(screen)) out.push('the old "places visited · Hide visited · Show saved" row is still drawn');
  const top = screen.slice(screen.indexOf('className="lq-topbtns"'), screen.indexOf('className="lq-topbtns"') + 1500);
  if (!/className="lq-globe"[\s\S]*setShowStamps\(true\)[\s\S]*🌍/.test(top)) out.push('My stamps is not a globe beside the DNA meter');
  if (!/className="lq-tab" aria-pressed=\{!showWishlistOnly\}/.test(screen) || !/className="lq-tab" aria-pressed=\{showWishlistOnly\} disabled=/.test(screen)) out.push('All / Saved are not tabs, or Saved is never greyed out');
  if (!/role="switch" className="lq-vtoggle" aria-checked=\{hideVisited\}[^>]*disabled=/.test(screen)) out.push('Hide visited is not a switch that greys out');
  if (/\{!departures[^}]*lq-tabs|departures \?[^:]*lq-tabs/.test(screen)) out.push('the row is drawn for one look only');
  if (!/\.lq-tab\[aria-pressed='true'\] \{[^}]*border-bottom-color/.test(css)) out.push('the chosen tab has no underline');
  if (!/\.lq-topbtns \{ height: 27px;[^}]*align-items: center/.test(css)) out.push('the globe and DNA meter are not centred on the trip name\'s line');
  if (!/visitedInList === 0 && !hideVisited\} onClick/.test(screen)) out.push('Hide visited counts stamps outside this trip\'s list, so it never greys out');
  const tab = css.match(/\.lq-tab \{[^}]*min-height: (\d+)px/);
  if (!tab || Number(tab[1]) > 32) out.push('the All / Saved / Hide visited row is taller than it needs to be');
  const nm = css.match(/\.lq-tnbtn b \{ font-size: (\d+)px/);
  if (!nm || Number(nm[1]) > 14) out.push('the trip name is bigger than 14px');
  const g = css.match(/\.lq-globe \{[^}]*font-size: (\d+)px/);
  if (!g || Number(g[1]) < 24) out.push('the globe is smaller than 24px ("looks a tad small" at 22px)');
  return out;
}

const DP_CSS = 'src/app/departures-screens.css';
/** The % beside the DNA flip tiles is no bigger than the tiles' own 11.5px (owner, 16 Dec 2026: "looks too big"). */
export function pctProblems(dpCss: string): string[] {
  const m = dpCss.match(/html\[data-skin='departures'\] \.dp-pct \{[^}]*font: \d+ ([\d.]+)px/);
  return m && Number(m[1]) <= 11.5 ? [] : ['the % beside the DNA tiles is larger than the tiles'];
}

describe('P52: filter row design B2, globe, aligned top row', () => {
  it('his example fails: the old row with the passport counter', () => {
    const old = '<div className="lq-topbtns"><button className="lq-prof"/></div><div className="results-stats-row"><button className="visited-stat-btn" onClick={() => setShowStamps(true)}/>Show saved</div>';
    expect(rowB2Problems(old, '').length).toBeGreaterThan(3);
  });
  it('his example fails: a % in the 15px body face', () => {
    expect(pctProblems("html[data-skin='departures'] .dp-pct { display: inline-flex; }")).not.toEqual([]);
  });
  it('the % matches the tiles', () => { expect(pctProblems(readFileSync(DP_CSS, 'utf8'))).toEqual([]); });
  it('the app passes', () => {
    expect(rowB2Problems(readFileSync(SCREEN, 'utf8'), readFileSync(CSS, 'utf8'))).toEqual([]);
  });
});
