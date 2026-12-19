'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Trial Departures look: "Mapping your Travel DNA" as a station departures board in place of the dot globe (owner, 13 Dec 2026).
 *
 * The story it tells (owner: "the places start out totally random and then end up being a pretty good looking list of places that feel
 * curated"): rows flap through places drawn from the whole catalog, the pool they draw from narrows toward the traveler's best fits as
 * the moment runs, and near the end the rows lock, top first, onto the traveler's real top six as their Travel DNA stands now, numbered
 * like the rank receipts. `ranked` is every place name best first (from the same ranking the list uses); nothing here is made up.
 */
const ROWS = 6;
const MIN_CELLS = 14;
const MAX_CELLS = 24;
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ&';
/** Share of the moment spent sorting before the rows start locking onto the top six. */
const LOCK_FROM = 0.62;
const LOCK_GAP_MS = 220;

function plain(name: string): string {
  return name.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/** The board's end label (owner, 14 Dec 2026: "top right corner at the end should say 'top 5 - draft'"). */
export const FINAL_LABEL = 'Top 5 – Draft';
/** How many rows the last board settles on; the row under them flips to blank. */
export const FINAL_COUNT = 5;
/** How long the draft top 5 stays up before it spins away. */
export const FINAL_HOLD = 1300; // Halved 18 Dec 2026 (owner: "Speed up the last part of the animation so it takes half as long as now to get to where the continue button is clickable"), P112.

/**
 * A place as the board shows it: the part before "&" and without "National Park" ("Cusco & Sacred Valley" -> CUSCO, "Yellowstone National
 * Park" -> YELLOWSTONE). Full names make the longest tenth 24 letters or more; these short forms make it 16 (14 Dec 2026).
 */
export function boardName(name: string): string {
  return plain(name.split(' & ')[0].replace(/ National (and State )?Parks?$/i, '').trim());
}

/**
 * Cells across in the last board: enough for all but the longest tenth of places (owner, 14 Dec 2026: "size it to all but the 10% longest
 * place names can fit. does not need to be really accurate"), measured on the board's short forms.
 */
export function finalBoardCells(names: string[]): number {
  const lens = names.map((n) => boardName(n).length).sort((a, b) => a - b);
  if (!lens.length) return MIN_CELLS;
  const p90 = lens[Math.min(lens.length - 1, Math.floor(lens.length * 0.9))];
  return Math.min(MAX_CELLS, Math.max(MIN_CELLS, p90));
}

/** A name that still does not fit: earlier words become initials (NORTHERN TANZANIA -> N. TANZANIA), then a hard cut. */
export function fitName(name: string, cells: number): string {
  const words = name.split(' ');
  for (let i = 0; words.join(' ').length > cells && i < words.length - 1; i++) words[i] = `${words[i][0]}.`;
  return words.join(' ').slice(0, cells);
}

function randomGlyph(): string {
  return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
}

type Row = { name: string; t0: number; final: boolean };

/**
 * The board while a hint word shows (owner, 14 Dec 2026: "i did not actually want it to look like scrabble. i wanted all the 'words' to
 * still start from the left side, and the normal shape of the letters (same shape as will eventually spell out the place names) forms
 * the vertical hint words"). Every row is an ordinary left-aligned row of letters, like a place name of some length; the rows that
 * carry the word all reach one column near the left, and that column, read down, spells it. Same tiles, same letters, no highlight.
 */
export function wordRows(word: string, rows: number, cells: number, rand: () => number = Math.random, glyph: () => string = randomGlyph): { texts: string[]; col: number; top: number } {
  const top = Math.floor(rand() * (rows - word.length + 1));
  const col = 1 + Math.floor(rand() * Math.min(5, cells - 5));
  const texts = Array.from({ length: rows }, (_, i) => {
    const inWord = i >= top && i < top + word.length;
    // Word rows run past the column; other rows are any length, so the board looks like a list of names, not a grid.
    const len = inWord ? col + 2 + Math.floor(rand() * Math.max(1, cells - col - 3)) : 3 + Math.floor(rand() * (cells - 4));
    let out = '';
    for (let j = 0; j < Math.min(len, cells); j++) {
      if (inWord && j === col) out += word[i - top];
      else out += j > 2 && Math.abs(j - col) > 1 && rand() < 0.1 ? ' ' : glyph();
    }
    return out;
  });
  return { texts, col, top };
}

/** How long a real place name stays up on the scrambled board, at least (plus up to 0.6 s). */
export const NAME_HOLD = 1500;

/** How long a tile spins before it goes blank, and the stagger across rows and along a row, at the end of a scrambled board. */
export const SPIN_MS = 180; // Halved 18 Dec 2026 (owner: "Speed up the last part of the animation so it takes half as long as now to get to where the continue button is clickable"), P112.
const SPIN_ROW_MS = 35; // Halved 18 Dec 2026 (owner: "Speed up the last part of the animation so it takes half as long as now to get to where the continue button is clickable"), P112.
const SPIN_CELL_MS = 11; // Halved 18 Dec 2026 (owner: "Speed up the last part of the animation so it takes half as long as now to get to where the continue button is clickable"), P112.
/** At the end of a scrambled board, how long the hint word's letters stand alone once the letters around them have spun away (P103). */
export const WORD_ALONE_MS = 450; // Halved 18 Dec 2026 (owner: "Speed up the last part of the animation so it takes half as long as now to get to where the continue button is clickable"), P112.

/**
 * One frame of the board's ending (owner, 14 Dec 2026: "spin until all the letters are gone and it's blank again"): each lettered tile
 * spins (a random letter) until its own moment, then goes blank; empty tiles stay empty. `done` once every tile is blank.
 */
export function spinOutFrame(texts: string[], cells: number, clearFrom: number | number[], now: number, glyph: () => string = randomGlyph): { rows: string[]; done: boolean } {
  // One start for the whole board, or one per row (the scrambled board's ending: a real name still being read starts later, P103).
  const from = (i: number) => (Array.isArray(clearFrom) ? clearFrom[i] : clearFrom);
  const at = (i: number, j: number) => from(i) + SPIN_MS + i * SPIN_ROW_MS + j * SPIN_CELL_MS;
  const rows = texts.map((text, i) => text.padEnd(cells, ' ').slice(0, cells).split('').map((c, j) => (c === ' ' || now >= at(i, j) ? ' ' : glyph())).join(''));
  return { rows, done: texts.every((_, i) => now >= at(i, cells - 1)) };
}

/** How long the board shows last time's DNA figure before it spins, and how long the spin up to this time's figure takes. */
export const DNA_HOLD_MS = 250; // Halved 18 Dec 2026 (owner: "Speed up the last part of the animation so it takes half as long as now to get to where the continue button is clickable"), P112.
export const DNA_SPIN_MS = 800; // Halved 18 Dec 2026 (owner: "Speed up the last part of the animation so it takes half as long as now to get to where the continue button is clickable"), P112.

/** Slow, fast, slow (owner, 16 Dec 2026: "increasing velocity, fast spin up toward the new normal, then decrease velocity and lock in"). */
export const easeInOut = (k: number): number => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

/** The board's bottom row for a Travel DNA figure, right-aligned in the board's own tiles: "        DNA 20%". */
export const dnaRowText = (pct: number, cells: number): string => `DNA ${Math.round(pct)}%`.padStart(cells, ' ').slice(-cells);

/**
 * The Travel DNA count inside the board (owner, 16 Dec 2026 on the mockups: "using the existing grid spaces, just using the bottom row/right
 * justified. And when all the letters leave, the text appears (in yellow) and does a quick spin from the last % complete up to the new %
 * complete" ... "let's do it"). Once the board is blank it writes last time's figure, holds, eases up to this time's, then calls `onDone`
 * (which is when Continue switches on). Without `dna` it calls `onDone` as soon as the board is blank.
 */
function useDnaCount(dna: { from: number; to: number } | undefined, blank: boolean, onDone: () => void, onCount?: (pct: number) => void): { pct: number | null; locked: boolean } {
  const [pct, setPct] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);
  // The corner badge follows the board's figure, whole number by whole number, so the two always read the same (owner, 18 Dec 2026:
  // "let's keep that top right DNA icon and be sure to update it as the flap board updates (they should be in sync)", P118).
  const countRef = useRef(onCount);
  useEffect(() => {
    countRef.current = onCount;
  }, [onCount]);
  const whole = pct == null ? null : Math.round(pct);
  useEffect(() => {
    if (whole != null) countRef.current?.(whole);
  }, [whole]);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);
  useEffect(() => {
    if (!blank) {
      // Resetting when the board fills again is the point of this effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPct(null);
      setLocked(false);
      return;
    }
    if (!dna) {
      doneRef.current();
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || dna.to <= dna.from) {
      setPct(dna.to);
      setLocked(true);
      doneRef.current();
      return;
    }
    setPct(dna.from);
    const t0 = performance.now() + DNA_HOLD_MS;
    const id = setInterval(() => {
      const k = Math.min(1, Math.max(0, (performance.now() - t0) / DNA_SPIN_MS));
      setPct(dna.from + (dna.to - dna.from) * easeInOut(k));
      if (k >= 1) {
        clearInterval(id);
        setLocked(true);
        doneRef.current();
      }
    }, 40);
    return () => clearInterval(id);
  }, [blank]); // eslint-disable-line react-hooks/exhaustive-deps
  return { pct, locked };
}

/**
 * The share of flips on each scrambled board that land on a real place name. Raised 10 points at every step (owner, 18 Dec 2026: "increase
 * the frequency of real, legible words by another 10%, for each step"); before: intro 0.1, interests 0.18, top interests and photos 0.28.
 */
export const SCRAMBLE_CLARITY = { intro: 0.2, love: 0.28, rank: 0.38, vibes: 0.38 } as const;

/** Cells across in the scrambled board: wide enough for most place names, which are what it flashes. */
const SCRAMBLE_CELLS = 16;

/**
 * The scrambled board for the early moments (owner, 14 Dec 2026: "in the first several occurrences, the places should never get rank
 * numbers. It should start as mostly gibberish and flash through a few recognizable place names but not really settle on anything").
 * Each row flaps through random letters; now and then (`clarity`, the share of flips that land on a name) it lands on a real place
 * for a moment, then scrambles on. No row numbers, nothing locks. When `frozen` (the Next up card) the board clears to blank (below).
 *
 * Once the traveler has picked interests, `words` (from boardWordsFor) are spelled down a column now and then, like a crossword in the
 * tiles: every row flips together, the word's letters light up, it holds a moment, and the board scrambles on (owner, 14 Dec 2026). It
 * never ends on a word: none starts too close to `endMs`.
 *
 * It never ends on anything (owner, 14 Dec 2026: "never end on words. They 'land' and show for a moment, then spin until all the
 * letters are gone and it's blank again"): when `frozen`, no new flips start; random letters spin away at once, a real name or the hint
 * word still up stays until it has been read, then spins away too, and the board stays empty. It never sits still on random letters
 * (owner, 18 Dec 2026, P103).
 */
export function DpScrambleBoard({ names, clarity, frozen, rows = ROWS, words = [], endMs, onCleared, dna, onCount }: { onCount?: (pct: number) => void; names: string[]; clarity: number; frozen: boolean; rows?: number; words?: string[]; endMs?: number; onCleared?: () => void; dna?: { from: number; to: number } }) {
  const cells = SCRAMBLE_CELLS;
  const pool = names.map(boardName).filter((n) => n.length <= cells);
  const fit = words.filter((w) => w.length >= 3 && w.length <= rows);
  const gibberish = (min = 4) => {
    const len = min + Math.floor(Math.random() * (cells - min - 1));
    let out = '';
    for (let i = 0; i < len; i++) out += i > 2 && Math.random() < 0.12 ? ' ' : randomGlyph();
    return out;
  };
  const [shown, setShown] = useState<string[]>(() => Array.from({ length: rows }, () => ''.padEnd(cells, ' ')));
  const [flapping, setFlapping] = useState<boolean[]>(() => Array.from({ length: rows }, () => false));
  const frozenRef = useRef(frozen);
  useEffect(() => {
    frozenRef.current = frozen;
  }, [frozen]);
  // Once every letter has spun away (owner, 16 Dec 2026: "sorting should go away when the letters clear out. Also, the continue button should
  // activate right when the letters clear out"): the Sorting label goes and the page is told, so Continue waits for this moment.
  const [blank, setBlank] = useState(false);
  const clearedRef = useRef(onCleared);
  useEffect(() => {
    clearedRef.current = onCleared;
  }, [onCleared]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    type S = { text: string; t0: number; hold: number; name?: boolean };
    const next = (t0: number): S => {
      const isName = pool.length > 0 && Math.random() < clarity;
      // A real name is held long enough to read; gibberish moves straight on.
      return { text: isName ? pool[Math.floor(Math.random() * pool.length)] : gibberish(), t0, hold: isName ? NAME_HOLD + Math.random() * 600 : 80 + Math.random() * 220, name: isName };
    };
    let st: S[] = Array.from({ length: rows }, (_, i) => next(start + i * 120));
    const settleMs = cells * 26 + 140;
    // Long enough to read (owner, 14 Dec 2026: "I still couldn't really make out the real place names ... And I sure didn't see the
    // vertical hint words. Maybe make the pauses a bit longer").
    const WORD_HOLD = 2200;
    // A word may still be up when the board stops. Then the random letters around it spin away at once and its own letters stand alone a
    // beat before they go too (endWord), so the board never stops on rows of random letters (owner, 18 Dec 2026, P103). It needs this long.
    const WORD_MIN_READ = 900;
    // A word on the board: which column, which rows, and when it lets go.
    let word: { col: number; top: number; len: number; settled: number; until: number } | null = null;
    // Names first, then the word, so a short moment shows both; the word may run into the end landing, which shows it a while longer.
    let nextWordAt = start + 1500 + Math.random() * 300;
    // The ending (owner, 18 Dec 2026: "dont ever finish by sitting static on scrambled words ... real place words pause long enough for
    // you to clock them ... and eventually the letters just scramble and disappear"). Each row gets its own start: a row of random letters
    // spins away at once, never landing and sitting still; a real name, or the hint word, stays until it has been up LAND_HOLD, then spins
    // away too. `clearFrom` holds each row's start.
    const LAND_HOLD = 700; // Halved 18 Dec 2026 (owner: "Speed up the last part of the animation so it takes half as long as now to get to where the continue button is clickable"), P112.
    let clearFrom: number[] | null = null;
    // The hint word at the end: its column stays until `until`, alone once the random letters around it have spun away.
    let endWord: { col: number; top: number; len: number; until: number } | null = null;
    let cleared = false;
    const rowText = ({ text, t0 }: S, now: number) => text.padEnd(cells, ' ').split('').map((c, j) => (now < t0 ? ' ' : now < t0 + 120 + j * 26 && c !== ' ' ? randomGlyph() : c)).join('');
    const drawClear = (now: number) => {
      const f = spinOutFrame(st.map((r) => r.text), cells, clearFrom!, now);
      // A held row shows as it is until its own start; every other row is already spinning.
      let rowsNow = f.rows.map((r, i) => (now < clearFrom![i] ? rowText(st[i], now) : r));
      const w = endWord;
      if (w) {
        rowsNow = rowsNow.map((r, i) => {
          if (i < w.top || i >= w.top + w.len) return r;
          const c = now < w.until ? st[i].text[w.col] : now < w.until + SPIN_MS ? randomGlyph() : ' ';
          return r.slice(0, w.col) + c + r.slice(w.col + 1);
        });
      }
      setShown(rowsNow);
      setFlapping(rowsNow.map((r) => r.trim() !== ''));
      return f.done && (!w || now >= w.until + SPIN_MS);
    };
    const draw = (now: number) => {
      setShown(st.map((r) => rowText(r, now)));
      setFlapping(st.map((r) => !frozenRef.current && now >= r.t0 && now < r.t0 + settleMs));
    };
    /** When each row starts spinning away, once the board is told to stop. */
    const endStarts = (now: number): number[] =>
      st.map((r, i) => {
        if (now < r.t0) {
          r.text = ''; // never flipped in: nothing to spin
          return now;
        }
        if (r.name) return Math.max(now, r.t0 + settleMs + LAND_HOLD);
        return now;
      });
    const startWord = (now: number) => {
      const w = fit[Math.floor(Math.random() * fit.length)];
      const { texts, col, top } = wordRows(w, rows, cells);
      st = texts.map((text, i) => ({ text, t0: now + i * 40, hold: 0 }));
      // A word that would still be up at the end runs into the ending instead of flipping new rows in just before it.
      const until = now + (rows - 1) * 40 + settleMs + WORD_HOLD;
      word = { col, top, len: w.length, settled: now + (rows - 1) * 40 + settleMs, until: endMs != null && until > start + endMs - 900 ? start + endMs + 2000 : until };
    };
    if (reduced) {
      // No motion: one still frame of mostly scrambled rows; once frozen it is simply blank.
      draw(start + 100000);
      const t = setInterval(() => {
        if (!frozenRef.current) return;
        clearInterval(t);
        setShown(Array.from({ length: rows }, () => ''.padEnd(cells, ' ')));
        setBlank(true);
      }, 120);
      return () => clearInterval(t);
    }
    const id = setInterval(() => {
      const now = performance.now();
      if (frozenRef.current) {
        if (cleared) return;
        // Random letters spin away now; a real name or the hint word first finishes being read (endStarts).
        if (clearFrom == null) {
          clearFrom = endStarts(now);
          // The word's own letters stay until it has been up LAND_HOLD (at least a beat on their own), then spin away last.
          endWord = word && now >= word.settled - settleMs ? { col: word.col, top: word.top, len: word.len, until: Math.max(now + SPIN_MS + (rows - 1) * SPIN_ROW_MS + cells * SPIN_CELL_MS + WORD_ALONE_MS, word.settled + LAND_HOLD) } : null;
        }
        cleared = drawClear(now);
        if (cleared) setBlank(true);
        return;
      }
      if (clearFrom != null) {
        // Started again (a pause ended): flap back in from blank.
        clearFrom = null;
        endWord = null;
        cleared = false;
        word = null;
        setBlank(false);
        st = st.map((_, i) => next(now + i * 120));
      }
      if (word && now > word.until) {
        word = null;
        nextWordAt = now + 1200 + Math.random() * 900;
        st = st.map((_, i) => next(now + i * 70));
      } else if (!word && fit.length && now >= nextWordAt && (endMs == null || now + settleMs + WORD_MIN_READ < start + endMs)) {
        startWord(now);
      } else if (!word) {
        st = st.map((r) => (now > r.t0 + settleMs + r.hold ? next(now) : r));
      }
      draw(now);
    }, 60);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const count = useDnaCount(dna, blank, () => clearedRef.current?.(), onCount);
  const shownRows = count.pct == null ? shown : shown.map((row, r) => (r === rows - 1 ? dnaRowText(count.pct!, cells) : row));
  return (
    <div className="dpb dpb-scramble" aria-hidden="true" style={{ '--dpb-cells': cells } as React.CSSProperties}>
      <div className="dpb-head">
        <span>Destination</span>
        <span>{blank ? '' : 'Sorting'}</span>
      </div>
      {shownRows.map((row, r) => (
        <div className={`dpb-row${count.pct != null && r === rows - 1 ? ' dna' : ''}`} key={r}>
          <span className="dpb-cells">
            {row.split('').map((c, j) => (
              <span className="dpb-cell" key={j}>{c}</span>
            ))}
          </span>
          <span className={`dpb-lamp${count.pct != null && r === rows - 1 ? (count.locked ? ' done' : ' on') : flapping[r] ? ' on' : ''}`} />
        </div>
      ))}
    </div>
  );
}

export function DpBoard({ ranked, ms, frozen, onCleared, dna, onCount }: { ranked: string[]; ms: number; frozen: boolean; onCleared?: () => void; dna?: { from: number; to: number }; onCount?: (pct: number) => void }) {
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cells = finalBoardCells(ranked);
  // It settles on the top five; the sixth row ends blank.
  const finals = [...ranked.slice(0, FINAL_COUNT).map((n) => fitName(boardName(n), cells)), ...Array.from({ length: ROWS - FINAL_COUNT }, () => '')];
  const pad = (n: string) => n.padEnd(cells, ' ');
  const sortable = ranked.map(boardName).filter((n) => n.length <= cells);

  const [shown, setShown] = useState<string[]>(() => (reduced ? finals.map(pad) : Array.from({ length: ROWS }, () => pad(''))));
  const [locked, setLocked] = useState<boolean[]>(() => Array.from({ length: ROWS }, () => reduced));
  const numbered = (r: number) => r < FINAL_COUNT;
  const [flapping, setFlapping] = useState<boolean[]>(() => Array.from({ length: ROWS }, () => false));
  const [poolSize, setPoolSize] = useState(ranked.length);
  // The draft list shows for FINAL_HOLD, then spins away to an empty board (owner, 14 Dec 2026: "even the final animation screen should
  // spin to empty at the end, after showing the draft list").
  const [clearing, setClearing] = useState(false);
  const frozenRef = useRef(frozen);
  useEffect(() => {
    frozenRef.current = frozen;
  }, [frozen]);
  const clearedRef = useRef(onCleared);
  useEffect(() => {
    clearedRef.current = onCleared;
  }, [onCleared]);
  const [blank, setBlank] = useState(false);

  useEffect(() => {
    if (reduced) {
      // Reduced motion: no animation to run, so the board goes straight to blank.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShown(Array.from({ length: ROWS }, () => pad('')));
      setBlank(true);
      return;
    }
    const start = performance.now();
    // Places drawn from the best `size` fits: the whole catalog at first, closing in on the top as the moment runs.
    const pick = (size: number, onBoard: string[]) => {
      const pool = sortable.slice(0, Math.max(ROWS * 2, size));
      for (let n = 0; n < 20; n++) {
        const name = pool[Math.floor(Math.random() * pool.length)];
        if (!onBoard.includes(name) && !finals.includes(name)) return name;
      }
      return pool[Math.floor(Math.random() * pool.length)];
    };
    let rows: Row[] = [];
    for (let i = 0; i < ROWS; i++) rows.push({ name: pick(ranked.length, rows.map((x) => x.name)), t0: start + i * 140, final: false });
    const settleMs = cells * 32 + 220;
    let lockedAt: number | null = null;
    const id = setInterval(() => {
      const now = performance.now();
      const k = Math.min(1, (now - start) / ms);
      // Narrows slowly at first, then quickly: the whole catalog, then roughly the top 40, then the top 12.
      const size = Math.max(ROWS * 2, Math.round(ranked.length * Math.pow(1 - Math.min(k / LOCK_FROM, 1), 2.2)));
      setPoolSize(size);
      rows = rows.map((r, i) => {
        if (r.final) return r;
        const lockAt = start + ms * LOCK_FROM + i * LOCK_GAP_MS;
        if (now >= lockAt) return { name: finals[i] ?? '', t0: now, final: true };
        const settled = now > r.t0 + settleMs + 420 + i * 60;
        return settled && !frozenRef.current ? { name: pick(size, rows.map((x) => x.name)), t0: now, final: false } : r;
      });
      setShown(
        rows.map(({ name, t0 }) =>
          pad(name)
            .split('')
            .map((c, j) => (now < t0 ? ' ' : now < t0 + 160 + j * 32 && c !== ' ' ? randomGlyph() : c))
            .join(''),
        ),
      );
      setFlapping(rows.map((r) => now < r.t0 + settleMs));
      setLocked(rows.map((r) => r.final && now >= r.t0 + settleMs));
      if (lockedAt == null && rows.every((r) => r.final && now > r.t0 + settleMs)) lockedAt = now;
      if (lockedAt != null && now >= lockedAt + FINAL_HOLD) {
        setClearing(true);
        const f = spinOutFrame(finals, cells, lockedAt + FINAL_HOLD, now);
        setShown(f.rows.map(pad));
        setFlapping(f.rows.map((r) => r.trim() !== ''));
        if (f.done) {
          clearInterval(id);
          setBlank(true);
        }
      }
    }, 60);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const count = useDnaCount(dna, blank, () => clearedRef.current?.(), onCount);
  const shownRows = count.pct == null ? shown : shown.map((row, r) => (r === ROWS - 1 ? dnaRowText(count.pct!, cells) : row));
  const allLocked = locked.every(Boolean) && !clearing;
  return (
    <div className="dpb" aria-hidden="true" style={{ '--dpb-cells': cells } as React.CSSProperties}>
      <div className="dpb-head">
        <span>{allLocked ? 'Your top places so far' : 'Destination'}</span>
        <span>{allLocked ? FINAL_LABEL : clearing || blank ? '' : `Sorting ${poolSize}`}</span>
      </div>
      {shownRows.map((row, r) => (
        <div className={`dpb-row${locked[r] ? ' locked' : ''}${count.pct != null && r === ROWS - 1 ? ' dna' : ''}`} key={r}>
          <span className="dpb-no">{locked[r] && !clearing && numbered(r) ? String(r + 1).padStart(2, '0') : ''}</span>
          <span className="dpb-cells">
            {row.split('').map((c, j) => (
              <span className="dpb-cell" key={j}>{c}</span>
            ))}
          </span>
          {/* Only a row that landed on a place turns green: the blank sixth row stays dark (owner, 16 Dec 2026: "6 dots that turn green but only 5 places"). */}
          <span className={`dpb-lamp${count.pct != null && r === ROWS - 1 ? (count.locked ? ' done' : ' on') : flapping[r] && row.trim() !== '' ? ' on' : locked[r] && !clearing && numbered(r) ? ' done' : ''}`} />
        </div>
      ))}
    </div>
  );
}
