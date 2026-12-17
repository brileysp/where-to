'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Trial Departures look (owner, 13 Dec 2026 mockup): a short word or number on small split-flap tiles, for the parts of the screen that
 * are the app's own board (the DNA % and the list's header line), never on the paper tickets. When the text changes, the tiles that
 * change flap through a few characters, left to right, and lock on the new one within about half a second. Reduced motion: no flapping.
 */
const DIGITS = '0123456789';
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function DpFlapText({ text, label }: { text: string; label?: string }) {
  const [shown, setShown] = useState(text);
  const [moving, setMoving] = useState<boolean[]>([]);
  // The text the tiles last finished settling on. Only moved once a flap completes, so an effect that runs twice (React's development
  // check) restarts the same flap instead of skipping it.
  const settled = useRef(text);

  useEffect(() => {
    const from = settled.current;
    if (from === text) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      settled.current = text;
      const t = setTimeout(() => setShown(text), 0);
      return () => clearTimeout(t);
    }
    const width = Math.max(from.length, text.length);
    const target = text.padStart(width, ' ');
    const before = from.padStart(width, ' ');
    // The clock starts on the first frame the tiles actually get, not when the number changed: answering a question re-ranks the list,
    // which can keep the page busy for longer than the whole flap.
    let t0 = -1;
    const id = setInterval(() => {
      if (t0 < 0) t0 = performance.now();
      const now = performance.now() - t0;
      const flags = target.split('').map((c, j) => c !== before[j] && now < 140 + j * 70);
      setMoving(flags);
      setShown(
        target
          .split('')
          .map((c, j) => {
            if (!flags[j]) return c;
            const set = DIGITS.includes(c) ? DIGITS : LETTERS;
            return set[Math.floor(Math.random() * set.length)];
          })
          .join('')
          .trimStart(),
      );
      if (!flags.some(Boolean)) {
        settled.current = text;
        clearInterval(id);
      }
    }, 45);
    return () => clearInterval(id);
  }, [text]);

  return (
    <span className="dp-ft" aria-label={label ?? text}>
      {shown.split('').map((c, j) => (
        <span key={j} className={`dp-ft-tile${c === ' ' ? ' sp' : ''}${moving[j + moving.length - shown.length] ? ' mv' : ''}`} aria-hidden>
          {c}
        </span>
      ))}
    </span>
  );
}
