'use client';

import { useState } from 'react';

/**
 * Trial Departures look (owner, 13 Dec 2026 mockup): a short word or number on small split-flap tiles, for the parts of the screen that
 * are the app's own board (the DNA %, the quiz box's count, the Travel DNA page), never on the paper tickets.
 *
 * When the text changes, each tile that changes falls once onto its new character: one quick flip, no flutter through other characters
 * (owner, 18 Dec 2026: "when you answer quiz questions it changes just by 1%, but it sure does a lot of flickering for that 1%. shouldn't
 * it just be one card falling to go from 51% to 52%? like one quick flip, not a big flutter", P122). Tiles that stay the same stay still.
 * Reduced motion: no flip (in CSS).
 */
/**
 * `cellClass`: draw the characters as the given board cells, with no wrapper (the board's own Travel DNA row, P128), so the board's count
 * flips exactly like every other Travel DNA figure.
 */
export function DpFlapText({ text, label, cellClass }: { text: string; label?: string; cellClass?: string }) {
  // Which tiles changed with the last new text, and a count that gives a changed tile a fresh key so its flip plays again. Worked out while
  // rendering when the text changes (React's sanctioned prop-change pattern), so it is right on the very frame the new text shows.
  const [last, setLast] = useState({ text, flipped: [] as boolean[], n: 0 });
  if (last.text !== text) {
    const width = Math.max(last.text.length, text.length);
    const before = last.text.padStart(width, ' ');
    const after = text.padStart(width, ' ');
    setLast({ text, flipped: after.split('').map((c, j) => c !== before[j]).slice(width - text.length), n: last.n + 1 });
  }
  if (cellClass) {
    return (
      <>
        {text.split('').map((c, j) => {
          const flip = last.text === text && !!last.flipped[j];
          return <span key={flip ? `${j}-${last.n}` : j} className={`${cellClass}${flip ? ' fl1' : ''}`}>{c}</span>;
        })}
      </>
    );
  }
  return (
    <span className="dp-ft" aria-label={label ?? text}>
      {text.split('').map((c, j) => {
        const flip = last.text === text && !!last.flipped[j];
        return (
          <span key={flip ? `${j}-${last.n}` : j} className={`dp-ft-tile${c === ' ' ? ' sp' : ''}${flip ? ' fl1' : ''}`} aria-hidden>
            {c}
          </span>
        );
      })}
    </span>
  );
}
