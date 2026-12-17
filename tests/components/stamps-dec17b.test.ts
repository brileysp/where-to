import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COUNTRY_NAMES, entryLayout, entryLook, SPILL, textClear } from '@/lib/places/entry-stamps';
import { regionLineProblems } from '@/lib/places/region-line';
import { REGION_FIXES } from '../../scripts/fix-region-lines-dec17';

const read = (p: string) => readFileSync(p, 'utf8');
const page = (codes: string[]) => entryLayout(codes.map((c) => ({ code: c, name: COUNTRY_NAMES[c] ?? c, ...entryLook(c) })));
const EUROPE = ['HRV', 'FRA', 'GRC', 'ISL', 'ITA', 'NOR', 'PRT', 'ESP', 'GBR', 'DEU', 'NLD', 'CHE', 'AUT', 'IRL', 'DNK', 'SWE'];

/** P91 (owner, 17 Dec 2026): "boxes should not hide text, existing country/state stamps should not move when new stamps are added. Let's
 *  have the stamps spill over the right and left border of the box a bit more." */
export function stampPageProblems(laid: ReturnType<typeof entryLayout>, fewer: ReturnType<typeof entryLayout>, width = 320): string[] {
  const out: string[] = [];
  const st = laid.stamps;
  for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) {
    if (!textClear(st[i], { x: st[j].x, y: st[j].y, w: st[j].design.w, h: st[j].design.h, tilt: st[j].tilt })) out.push(`${st[j].code} covers words on ${st[i].code}`);
  }
  if (!fewer.stamps.every((s, i) => s.x === st[i].x && s.y === st[i].y)) out.push('adding stamps moved stamps already there');
  if (!st.some((s) => s.x < 0)) out.push('no stamp spills past the left edge');
  if (!st.some((s) => s.x + s.design.w > width)) out.push('no stamp spills past the right edge');
  return out;
}

describe('P91 the passport page', () => {
  it('passes now', () => expect(stampPageProblems(page(EUROPE), page(EUROPE.slice(0, 9)))).toEqual([]));
  it("catches his example: Italia pressed over Hrvatska's name, stamps reshuffled by name", () => {
    const laid = page(EUROPE);
    const over = { ...laid, stamps: laid.stamps.map((s, i) => (i === 4 ? { ...s, x: laid.stamps[0].x + 10, y: laid.stamps[0].y + 8 } : s)) };
    const byName = page([...EUROPE.slice(0, 9)].sort());
    const problems = stampPageProblems(over, byName);
    expect(problems.some((p) => /covers words on HRV/.test(p))).toBe(true);
    expect(problems).toContain('adding stamps moved stamps already there');
  });
  it('spills no more than SPILL past either side', () => {
    for (const s of page(EUROPE).stamps) { expect(s.x).toBeGreaterThanOrEqual(-SPILL); expect(s.x + s.design.w).toBeLessThanOrEqual(320 + SPILL); }
  });
  it('the stamps come in the order they were stamped, from the database to the page', () => {
    expect(read('src/app/onboarding-v2/marks-actions.ts')).toMatch(/orderBy\(asc\(userStamps\.visitedAt\)/);
    expect(read('src/components/results/StampsSheet.tsx')).toMatch(/<EntryStamps placeIds=\{Object\.keys\(visited\)/);
    expect(read('src/components/onboarding-v2/screens/ShortlistScreen.tsx')).toMatch(/delete n\[id\]; if \(on\) n\[id\] = true;/);
    expect(read('src/lib/places/entry-stamps.ts')).not.toMatch(/\[\.\.\.seen\]\.sort\(/);
  });
});

describe('D08 a region line says more than the name', () => {
  it("catches his example: Uganda's line was Uganda", () => expect(regionLineProblems([{ name: 'Uganda', region: 'Uganda' }])).toHaveLength(1));
  it('the fixes pass', () => {
    const fixed = REGION_FIXES.filter((f) => f.region).map((f) => ({ name: f.place.replace(/-/g, ' '), region: f.region! }));
    expect(regionLineProblems(fixed)).toEqual([]);
    expect(REGION_FIXES.find((f) => f.place === 'uganda')?.region).toBe('East Africa');
  });
  it("D09: the Argentine Lake District no longer uses the national-park picture that reads as Yosemite", () => {
    expect(REGION_FIXES.find((f) => f.place === 'argentine-lake-district')?.emoji).toBe('🍫');
  });
});
