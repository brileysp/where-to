import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { barStyle } from '@/lib/scoring/rank';

const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const SHEETS = ['src/components/results/results.css', 'src/app/departures-screens.css'];
const CHARTS = ['src/components/results/ForYouTab.tsx', 'src/components/results/AboutTab.tsx'];

/** What could tear a month bar on iPhone Safari (P100), for the given stylesheets and chart sources. Empty = none. */
export function monthBarProblems(css: Record<string, string> = Object.fromEntries(SHEETS.map((f) => [f, readFileSync(f, 'utf8')])), tsx: Record<string, string> = Object.fromEntries(CHARTS.map((f) => [f, readFileSync(f, 'utf8')]))): string[] {
  const bad: string[] = [];
  for (const [file, text] of Object.entries(css)) {
    for (const m of strip(text).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!/\.months-chart-bar(?![-\w])/.test(m[1])) continue;
      if (/(^|[^-])opacity\s*:/.test(m[2])) bad.push(`${file}: a month bar is faded with opacity (${m[1].trim()})`);
      if (/transition[^;]*opacity/.test(m[2])) bad.push(`${file}: a month bar animates opacity`);
    }
  }
  for (const [file, text] of Object.entries(tsx)) {
    for (const m of text.matchAll(/className="months-chart-bar"[^>]*>/g)) if (!m[0].includes('barStyle(')) bad.push(`${file}: a month bar sets its colour without barStyle`);
  }
  return bad;
}

describe('P100: month bars never tear on a phone', () => {
  // Owner, 18 Dec 2026: Galapagos Islands, Wildlife by month, the July bar showed as a cap floating above the rest of the bar.
  it('his example (faded with an animated opacity) fails', () => {
    const old = { 'x.css': `.months-chart-bar { transition: opacity 0.12s ease; } .months-chart .months-chart-bar-wrap:not(.months-chart-bar-wrap-selected) .months-chart-bar { opacity: 0.32; }` };
    const oldTsx = { 'x.tsx': '<span className="months-chart-bar" style={{ height: `${v}%`, background: barColor(v) }} />' };
    expect(monthBarProblems(old, oldTsx)).toHaveLength(3);
  });
  it('the app fades bars by colour and sets them through barStyle', () => {
    expect(monthBarProblems()).toEqual([]);
    expect(barStyle(9.9)).toEqual({ height: '99%', '--bar': 'var(--good)' });
  });
});
