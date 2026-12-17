import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// Owner, 6 Dec 2026 (bug check item 9): the place card's first tip sat on the month chart. Tips never cover key info, so the interest tip
// sits above the interest buttons and the month tip clears the chart's heading and month letters.
describe('place card tips', () => {
  const src = readFileSync('src/components/results/DestinationDetailSheet.tsx', 'utf8');
  const tips = src.slice(src.indexOf('export const CARD_TIPS'), src.indexOf('];', src.indexOf('export const CARD_TIPS')));
  it('the interest tip sits above the interest buttons, off the month chart', () => {
    expect(tips).toMatch(/key: 'interest'[^\n]*place: 'above'/);
  });
  it('the month tip still clears the chart heading and month letters', () => {
    expect(tips).toMatch(/key: 'month'[^\n]*clear: \[[^\]]*months-chart-labels/);
  });
});

// Bug check two (7 Dec 2026) had the list's first tip clear the "places visited · Hide visited · Show saved" row. Owner, 14 Dec 2026,
// reversed it: the tips were "weirdly low ... The row that says 'places visited, hide visited, show saved' is probably the best thing to hide".
describe('list tips', () => {
  const src = readFileSync('src/components/onboarding-v2/screens/ShortlistScreen.tsx', 'utf8');
  const tips = src.slice(src.indexOf('const LIST_TIPS'), src.indexOf('];', src.indexOf('const LIST_TIPS')));
  it('the sort tip sits right under the pills, over the visited / saved row, not down over the first card', () => {
    expect(tips).toMatch(/key: 'sort'[^\n]*place: 'below' \}/);
    expect(tips).not.toMatch(/key: 'sort'[^\n]*results-stats-row/);
  });
});
