import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';
import { VISIBLE_SLIDERS } from '@/lib/scoring/constants';

const ROOT = join(__dirname, '..', '..');
const read = (f: string) => readFileSync(join(ROOT, f), 'utf8');

/** P120 (owner, 18 Dec 2026): no vertical hint words on any board; only place names and random letters. */
export function hintWordProblems(board: string, flow: string, gm: string): string[] {
  const out: string[] = [];
  if (/wordRows|startWord|WORD_HOLD|WORD_ALONE_MS|endWord/.test(board)) out.push('the board can still spell hint words');
  if (/boardWordsFor|words=\{/.test(flow) || /words=\{words\}/.test(gm)) out.push('the moments still hand hint words to the board');
  return out;
}

describe('P120: no hint words on any board', () => {
  it('passes now', () => expect(hintWordProblems(read('src/components/onboarding-v2/DpBoard.tsx'), read('src/components/onboarding-v2/OnboardingV2Flow.tsx'), read('src/components/onboarding-v2/GlobeMoment.tsx'))).toEqual([]));
  it('his case: the words spelled down a column', () => expect(hintWordProblems('const startWord = () => wordRows(w)', 'words={boardWordsFor(Object.keys(levels))}', '')).toHaveLength(2));
});

describe('P27: the scrambled boards end blank', () => {
  // Owner, 14 Dec 2026: "make it so the onboarding animations never end on words. They 'land' and show for a moment, then spin until all
  // the letters are gone and it's blank again."
  it('a landed board spins its letters, then every tile is blank', async () => {
    const { spinOutFrame, SPIN_MS } = await import('@/components/onboarding-v2/DpBoard');
    const landed = ['COSTA RICA', 'WINGS', 'XQ&ZT'];
    const mid = spinOutFrame(landed, 16, 0, SPIN_MS - 10, () => "#");
    expect(mid.done).toBe(false);
    expect(mid.rows[0].startsWith('#')).toBe(true); // spinning, not the word
    expect(mid.rows[0][5]).toBe(' '); // a gap stays a gap
    const end = spinOutFrame(landed, 16, 0, 10_000, () => '#');
    expect(end.done).toBe(true);
    expect(end.rows.every((r) => r.trim() === '')).toBe(true);
  });
  it('his case: the old ending (stop where it is) is gone, and frozen boards land, hold, then clear', () => {
    const board = read('src/components/onboarding-v2/DpBoard.tsx');
    expect(board).not.toMatch(/the board simply stops where it is/);
    expect(board).toMatch(/LAND_HOLD/);
    expect(board).toMatch(/cleared = drawClear\(now\)/);
  });
});

describe('P28: names stay up long enough to read', () => {
  // Owner, 14 Dec 2026: "I still couldn't really make out the real place names in the early onboarding animations. And I sure didn't
  // see the vertical hint words. Maybe make the pauses a bit longer so those are more visible?"
  const board = read('src/components/onboarding-v2/DpBoard.tsx');
  const n = (name: string) => Number(board.match(new RegExp(`${name} = (\\d+)`))?.[1]);
  it('his case: the old holds (names 0.65 s, last landing 0.6 s) were too short', () => {
    expect(n('NAME_HOLD')).toBeGreaterThanOrEqual(1500);
    // Hint words were removed on 18 Dec 2026 (P120), so there is no word hold to check.
    // The end hold was halved on 18 Dec 2026 (owner: the last part takes too long), P112; names mid-board keep their long hold.
    expect(n('LAND_HOLD')).toBeGreaterThanOrEqual(600);
  });
});

describe('P30: the final board spins to empty too', () => {
  // Owner, 14 Dec 2026: "even the final animation screen should spin to empty at the end, after showing the draft list".
  it('the top 5 holds, then spins out with the shared ending, numbers and the draft label going with it', () => {
    const board = read('src/components/onboarding-v2/DpBoard.tsx');
    expect(board).toMatch(/export const FINAL_HOLD = \d{3,4}/);
    expect(board).toMatch(/spinOutFrame\(finals, cells, lockedAt \+ FINAL_HOLD, now\)/);
    expect(board).toMatch(/locked\[r\] && !clearing && numbered\(r\)/);
    expect(board).toMatch(/const allLocked = locked\.every\(Boolean\) && !clearing/);
  });
});

describe('P31: the animation page is the board, one DNA row and one sentence', () => {
  // Owner, 14 Dec 2026: "This is kind of a weird jumble of effects and information, some of it is always here, some appears, let's
  // re-envision so the page is simpler ... Keep the basic place board animation, and work in into a new design that is better, simpler,
  // cleaner."
  it('the trial look renders its own simple page: no separate label, two swapping lines or meter block', () => {
    const gm = read('src/components/onboarding-v2/GlobeMoment.tsx');
    const dp = gm.slice(gm.indexOf('if (board) {'), gm.indexOf('  return (\n    <div className={`gm${'));
    // The hairline row under the board gave way to the count in the board's bottom row (owner, 16 Dec 2026, P71).
    expect(dp).not.toMatch(/className="gm-dp-dna"/);
    expect(dp).toMatch(/dna=\{\{ from, to \}\}/);
    // The line says the DNA is updated once the count locks (owner, 17 Dec 2026, P73).
    // Since 18 Dec 2026 (P104) the line also gets a done state that pulses and fades.
    expect(dp).toMatch(/gm-dp-line\$\{showNext \|\| tapReady \? ' done' : ''\}`\}>\{showNext \|\| tapReady \? DP_DONE_LINE : lines\[0\]\}/);
    expect(dp).not.toMatch(/gm-label|gm-meter|gm-a|gm-b/);
    expect(read('src/app/departures-screens.css')).toMatch(/\.gm-dp-foot \{[^}]*min-height: \d+px/); // space kept: nothing shifts
  });
});

describe('Page 1 wording (owner, 14 Dec 2026)', () => {
  it("says Let's plan a trip, has no Travel DNA side door, and Recreation shows a surfer", () => {
    const door = read('src/components/onboarding-v2/screens/DoorScreen.tsx');
    expect(door).toMatch(/Let&rsquo;s plan a trip/);
    expect(door).not.toMatch(/Not planning a trip yet/);
    expect(read('src/lib/onboarding/interests.ts')).toMatch(/'Sports & Recreation': '🏄'/);
  });
});

describe('P32: board pages all look alike', () => {
  // Owner, 14 Dec 2026: "simplify the intro page the same way ... all those similar pages should look similar."
  it('the intro uses the same gm-dp page in the trial look, without the numbered steps or the separate meter', () => {
    const intro = read('src/components/onboarding-v2/screens/IntroScreen.tsx');
    const dp = intro.slice(intro.indexOf('if (board) {'), intro.indexOf('  return (\n    <>'));
    expect(dp).toMatch(/className="gm gm-dp/);
    expect(dp).not.toMatch(/className="gm-dp-dna"/);
    expect(dp).toMatch(/dna=\{\{ from: 0, to: INTRO_DNA_PERCENT \}\}/);
    expect(dp).not.toMatch(/ob2-steps|gm-meter|ob2-intro-label/);
  });
});
