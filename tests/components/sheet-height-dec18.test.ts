import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const SHEETS = ['src/components/results/DestinationDetailSheet.tsx'];

/** What could leave a slide-up's top off the screen (P102). Empty = its height comes only from the stylesheet. */
export function sheetHeightProblems(files: Record<string, string> = Object.fromEntries(SHEETS.filter((f) => { try { readFileSync(f); return true; } catch { return false; } }).map((f) => [f, readFileSync(f, 'utf8')]))): string[] {
  const bad: string[] = [];
  for (const [f, src] of Object.entries(files)) {
    if (/style=\{[^}]*\{\s*height:\s*[a-zA-Z]/.test(src)) bad.push(`${f}: the sheet's height is set from code`);
    if (/getBoundingClientRect\(\)\.height\)/.test(src) && /setLockedHeight|lockedHeight/.test(src)) bad.push(`${f}: the sheet locks its as-opened height`);
  }
  const css = readFileSync('src/components/results/results.css', 'utf8');
  if (!/\.detail-sheet \{[^}]*height:\s*calc\(100dvh/.test(css)) bad.push('results.css: the sheet height does not follow the visible screen (100dvh)');
  return bad;
}

describe('P102: a slide-up keeps its name and close button on screen', () => {
  // Owner, 18 Dec 2026, Wales on an iPhone: "it scrolled to a place I can't see the header or close the window!"
  it('his example (the sheet locked to its as-opened pixel height) fails', () => {
    const old = { 'x.tsx': `useLayoutEffect(() => { if (sheetRef.current) setLockedHeight(sheetRef.current.getBoundingClientRect().height); }, []);\n<div style={lockedHeight != null ? { height: lockedHeight } : undefined}>` };
    expect(sheetHeightProblems(old)).toHaveLength(2);
  });
  it('the app sets no sheet height from code', () => {
    expect(sheetHeightProblems()).toEqual([]);
  });
});
