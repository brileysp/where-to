import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STILL_MS } from '@/components/results/PingTips';

const read = (p: string) => readFileSync(p, 'utf8');
const css = () => read('src/app/departures-screens.css');

/** P92 (owner, 17 Dec 2026): the visa box shows the page's own paper, darkened; no fill or pattern of its own. */
export function visaBackgroundProblems(c: string): string[] {
  const i = c.indexOf(".dp-visa {");
  if (i < 0) return ['no visa box'];
  const block = c.slice(i, c.indexOf('}', i));
  const out: string[] = [];
  if (/url\(|#fdfbf6/.test(block)) out.push('the box paints its own paper');
  if (!/background: rgba\(/.test(block)) out.push('the box is not a see-through darkening');
  if (!/\.stamps-region:has\(> \.dp-visa\) > \.stamps-continent-header \{ border-bottom-color: transparent; \}/.test(c)) out.push("the heading's dashed rule crosses the box");
  return out;
}

/** P93 (owner, 17 Dec 2026): a tip shows only once its target has held still. */
export function tipStillProblems(src: string): string[] {
  return /let visible = exists && still &&/.test(src) && /stillSince = performance\.now\(\)/.test(src) ? [] : ['the tip follows its target while it moves'];
}

/** P94 (owner, 17 Dec 2026): tapping months never moves the place card. */
export function monthJumpProblems(c: string, foryou: string, about: string, sheet: string): string[] {
  const out: string[] = [];
  if (!/\.detail-sheet-region \{ flex-wrap: nowrap; white-space: nowrap; min-width: 0; height: 22px; \}/.test(c)) out.push('the line under the name can wrap or change height');
  if (!/<div className="dp-month-blurbs">/.test(foryou)) out.push("For You's month text changes height");
  if (!/<div className="dp-month-blurbs">\{MONTH_NAMES\.map/.test(about)) out.push("About's month text changes height");
  if (!/--dp-floor/.test(sheet) || !/grid-auto-rows: minmax\(var\(--dp-floor, 0px\), auto\)/.test(c)) out.push('the card can get shorter while open');
  return out;
}

describe('17 Dec 2026, place card and stamps page', () => {
  it('P92 passes now', () => expect(visaBackgroundProblems(css())).toEqual([]));
  it('P92 catches his example: the visa box with its own cream and waves', () => {
    expect(visaBackgroundProblems(".dp-visa { background: url(\"data:image/svg+xml,...\") 0 0 / 60px 24px, #fdfbf6; }")).toHaveLength(3);
  });
  it('P93 passes now', () => {
    expect(tipStillProblems(read('src/components/results/PingTips.tsx'))).toEqual([]);
    expect(STILL_MS).toBeGreaterThanOrEqual(150);
  });
  it('P93 catches the old tip that followed its target through the re-sort', () => {
    expect(tipStillProblems('let visible = exists && r!.bottom > 0 && r!.top < window.innerHeight;')).toHaveLength(1);
  });
  it('P94 passes now', () => {
    expect(monthJumpProblems(css(), read('src/components/results/ForYouTab.tsx'), read('src/components/results/AboutTab.tsx'), read('src/components/results/DestinationDetailSheet.tsx'))).toEqual([]);
  });
  it("P94 catches his example: the header line wrapping for September and the month texts changing height", () => {
    const old = '.detail-sheet-region { font-size: 13px; display: flex; align-items: center; flex-wrap: wrap; gap: 0 4px; }';
    expect(monthJumpProblems(old, '{monthBlurb && <p className="card-monthly-blurb">', '<div className="month-detail-plain">', '')).toHaveLength(4);
  });
});
