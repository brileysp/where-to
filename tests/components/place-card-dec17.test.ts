import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COST_TIER_PARTS } from '@/components/results/CostsTab';

const read = (p: string) => readFileSync(p, 'utf8');
const FY = 'src/components/results/ForYouTab.tsx';
const CSS = 'src/app/departures.css';

/** P79 (owner, 17 Dec 2026): a month tap first brings the month card into view, then changes the month. */
export function monthTapProblems(src: string): string[] {
  const out: string[] = [];
  const detail = src.slice(src.indexOf('function InterestDetail('), src.indexOf('function scrollParent(') > 0 ? src.indexOf('function scrollParent(') : undefined);
  if (/onClick=\{\(\) => onChangeMonth\(i\)\}/.test(detail)) out.push('a month tap changes the month straight away');
  if (!/const below = c\.bottom \+ 12 - b\.bottom;[\s\S]{0,300}box\.scrollTo\([\s\S]{0,120}setTimeout\(\(\) => onChangeMonth\(i\)/.test(detail)) out.push('the month card is not brought into view first');
  if (!/ref=\{cardRef\}/.test(detail)) out.push('the month card is not measured');
  return out;
}

/** P80: month and score on one line, no match words, in the trial look. */
export function monthLineProblems(src: string): string[] {
  const out: string[] = [];
  const m = src.match(/<div className="month-detail-top dp-month-line">([\s\S]*?)<\/div>\s*\) : \(/);
  if (!m) return ['no one-line month card for the trial look'];
  if (/monthQuality\.text/.test(m[1])) out.push('the match words are still there');
  if (!/In \{MONTH_NAMES\[previewIdx\]\}/.test(m[1]) || !/score\.toFixed\(1\)/.test(m[1])) out.push('month or score missing from the line');
  return out;
}

/** P81: the page behind an open card holds still. */
export function sheetScrollProblems(css: string): string[] {
  const out: string[] = [];
  if (!/html\[data-skin='departures'\]:has\(\.detail-sheet\) \.lq-list \{ overflow: hidden; overscroll-behavior: none; \}/.test(css)) out.push('the list behind can scroll');
  if (!/html\[data-skin='departures'\]:has\(\.detail-sheet\),\s*html\[data-skin='departures'\]:has\(\.detail-sheet\) body,/.test(css)) out.push('the page behind can scroll');
  if (!/\.detail-sheet-body \{ overscroll-behavior: contain; \}/.test(css)) out.push('the card hands its scroll on');
  if (!/:is\(\.detail-sheet-handle-wrap, \.detail-sheet-header, \.detail-tabs\) \{ touch-action: none; \}/.test(css)) out.push('a swipe on the header moves the page');
  return out;
}

/** P82: tier signs bold, apart from the amounts. */
export function costKeyProblems(src: string, css: string): string[] {
  const out: string[] = [];
  if (!/<span className="cost-key-tier">\{p\.tier\}<\/span> \{p\.range\}/.test(src)) out.push('the tier signs are not set apart');
  if (!/\.cost-key-tier \{ font-weight: 8\d\d;/.test(css)) out.push('the tier signs are not bold');
  if (!/\.cost-key-pair \{ white-space: nowrap; \}/.test(css)) out.push('a tier can break from its range');
  return out;
}

describe('place card, 17 Dec 2026', () => {
  it('P79 passes now', () => expect(monthTapProblems(read(FY))).toEqual([]));
  it('P79 catches his example: the tap that changed the month below the fold', () => {
    expect(monthTapProblems('function InterestDetail( <button onClick={() => onChangeMonth(i)} /> <div className="month-detail-card">')).toHaveLength(3);
  });
  it('P80 passes now', () => expect(monthLineProblems(read(FY))).toEqual([]));
  it('P80 catches his example: "Poor match" under the month', () => {
    expect(monthLineProblems('<div className="month-detail-top dp-month-line"><div>In {MONTH_NAMES[previewIdx]}</div><div>{monthQuality.text}</div><div>{score.toFixed(1)}</div></div>\n) : (')).toEqual(['the match words are still there']);
  });
  it('P81 passes now', () => expect(sheetScrollProblems(read(CSS))).toEqual([]));
  it('P81 catches his example: nothing holding the page', () => expect(sheetScrollProblems('.detail-sheet-body { overflow-y: auto; }')).toHaveLength(4));
  it('P82 passes now', () => {
    expect(costKeyProblems(read('src/components/results/CostsTab.tsx'), read(CSS))).toEqual([]);
    expect(COST_TIER_PARTS[2]).toEqual({ tier: '$$$', range: '$200–400' });
  });
  it('P82 catches his example: the key as one plain line', () => expect(costKeyProblems('<div className="cost-key-text">{COST_TIER_KEY}</div>', '')).toHaveLength(3));
});
