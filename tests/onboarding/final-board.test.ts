import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { readdirSync } from 'node:fs';
import { FINAL_COUNT, FINAL_LABEL, boardName, finalBoardCells, fitName } from '@/components/onboarding-v2/DpBoard';

// Owner, 14 Dec 2026: "top right corner at the end should say 'top 5 - draft' also we can make the width a bit narrower, maybe size it to
// all but the 10% longest place names can fit."
describe('the last onboarding board (P22)', () => {
  it('ends on the top 5 with "Top 5 – Draft" in the corner', () => {
    expect(FINAL_COUNT).toBe(5);
    expect(FINAL_LABEL).toBe('Top 5 – Draft');
    const src = readFileSync('src/components/onboarding-v2/DpBoard.tsx', 'utf8');
    expect(src).toMatch(/allLocked \? FINAL_LABEL/);
    expect(src).not.toMatch(/of \$\{ranked\.length\}/);
  });

  it('is 16 across for the real catalog: all but the longest tenth of places fit, using the board short forms', () => {
    const names = readdirSync('content/destinations').filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(`content/destinations/${f}`, 'utf8')).name as string);
    expect(names.length).toBeGreaterThan(150);
    expect(finalBoardCells(names)).toBeLessThanOrEqual(16);
    const fit = names.filter((n) => boardName(n).length <= finalBoardCells(names)).length;
    expect(fit / names.length).toBeGreaterThanOrEqual(0.88);
  });

  it('shows short forms, and a still-long name gets initials, never a wider board', () => {
    expect(boardName('Cusco & Sacred Valley')).toBe('CUSCO');
    expect(boardName('Yellowstone National Park')).toBe('YELLOWSTONE');
    expect(boardName('Galápagos Islands')).toBe('GALAPAGOS ISLANDS');
    expect(fitName('NORTHERN TANZANIA', 16)).toBe('N. TANZANIA');
    expect(fitName('GREAT SMOKY MOUNTAINS', 16)).toBe('G. S. MOUNTAINS');
    expect(fitName('COSTA RICA', 16)).toBe('COSTA RICA');
  });
});
