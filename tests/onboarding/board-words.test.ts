import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';
import { VISIBLE_SLIDERS } from '@/lib/scoring/constants';
import { BOARD_WORDS, boardWordsFor } from '@/lib/onboarding/board-words';

// Owner, 14 Dec 2026: "let's have the board occasionally stop at places that make words vertically like scrabble. The vertical words should only
// appear after the user has picked interests, and all those words should relate to the users interests. It should never end on these, just cycle through".
const ROOT = join(__dirname, '..', '..');
const read = (f: string) => readFileSync(join(ROOT, f), 'utf8');

describe('Departures board words', () => {
  it('every interest a traveler can pick has its own words, and only those interests do', () => {
    const pickable = VISIBLE_SLIDERS.map((s) => s.key).sort();
    expect(Object.keys(BOARD_WORDS).sort()).toEqual(pickable);
    for (const k of pickable) expect(BOARD_WORDS[k].length, k).toBeGreaterThanOrEqual(3);
  });
  it('words are 3 to 6 plain capitals, so each fits down a six-row board', () => {
    for (const [k, ws] of Object.entries(BOARD_WORDS)) for (const w of ws) expect(w, k).toMatch(/^[A-Z]{3,6}$/);
  });
  it('no interests picked, no words; picked interests give only their own words', () => {
    expect(boardWordsFor([])).toEqual([]);
    const got = boardWordsFor(['birding', 'hiking']);
    expect(got).toContain('HERON');
    expect(got).toContain('TRAIL');
    expect(got.every((w) => BOARD_WORDS.birding.includes(w) || BOARD_WORDS.hiking.includes(w))).toBe(true);
  });
  it('the intro (before any interest is picked) never gets words; the moments get the picked interests', () => {
    expect(read('src/components/onboarding-v2/screens/IntroScreen.tsx')).not.toMatch(/words=/);
    expect(read('src/components/onboarding-v2/OnboardingV2Flow.tsx')).toMatch(/words=\{boardWordsFor\(Object\.keys\(levels\)\)\}/);
  });
  it('no word starts near the end of a moment', () => {
    expect(read('src/components/onboarding-v2/DpBoard.tsx')).toMatch(/now \+ settleMs \+ WORD_MIN_READ < start \+ endMs/);
  });
});

describe('P29: hint words are read down ordinary left-aligned rows, with no highlight', () => {
  // Owner, 14 Dec 2026: "for the vertical words, i did not actually want it to look like scrabble. i wanted all the 'words' to still
  // start from the left side, and the normal shape of the letters (same shape as will eventually spell out the place names) forms the
  // vertical hint words."
  const seq = (vals: number[]) => { let i = 0; return () => vals[i++ % vals.length]; };
  it('every row starts at the left edge and the word reads down one column', async () => {
    const { wordRows } = await import('@/components/onboarding-v2/DpBoard');
    for (let t = 0; t < 40; t++) {
      const { texts, col, top } = wordRows('SUMMIT', 6, 16, Math.random, () => '#');
      expect(texts.every((r) => r.length >= 3 && r[0] !== ' ')).toBe(true);
      expect(texts.slice(top, top + 6).map((r) => r[col]).join('')).toBe('SUMMIT');
      expect(col).toBeLessThanOrEqual(5);
    }
    const short = wordRows('WINGS', 6, 16, seq([0.99, 0.5, 0.3]), () => '#');
    expect(short.texts.filter((r) => r.trim() !== '').length).toBe(6); // no blank rows around a word
  });
  it('his case: the scrabble look (blank board, letter fragments, brighter tiles) is gone', () => {
    const board = read('src/components/onboarding-v2/DpBoard.tsx');
    const css = read('src/app/departures-screens.css');
    expect(board).not.toMatch(/crossword fragment/);
    expect(board).not.toMatch(/' w' : ''/);
    expect(css).not.toMatch(/\.dpb-cell\.w/);
  });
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

describe('P28: names and hint words stay up long enough to read', () => {
  // Owner, 14 Dec 2026: "I still couldn't really make out the real place names in the early onboarding animations. And I sure didn't
  // see the vertical hint words. Maybe make the pauses a bit longer so those are more visible?"
  const board = read('src/components/onboarding-v2/DpBoard.tsx');
  const n = (name: string) => Number(board.match(new RegExp(`${name} = (\\d+)`))?.[1]);
  it('his case: the old holds (names 0.65 s, words 1.1 s, last landing 0.6 s) were too short', () => {
    expect(n('NAME_HOLD')).toBeGreaterThanOrEqual(1500);
    expect(n('WORD_HOLD')).toBeGreaterThanOrEqual(2000);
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
