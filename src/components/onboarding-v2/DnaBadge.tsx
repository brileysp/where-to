'use client';

import type React from 'react';
import { useEffect, useState } from 'react';
import { DpFlapText } from '@/components/results/DpFlapText';
import { useSkin } from '@/lib/skin';

/**
 * The Travel DNA figure, one design wherever it sits in the top-right corner: the intro's trip questions, the last board before the list and the
 * results page (owner, 18 Dec 2026: "I want the same icon design whenever that appears at the top right, and I think we should remove a bit of
 * space between the DNA emoji and the numbers, otherwise it kind of looks like 2 separate ideas. Make one final unified version for everywhere,
 * that doesn't take up too much space, but keeps the styling of the original one as much as makes sense", P116). The original is the results
 * page's: the emoji and the % on flip tiles; the emoji now sits right against the tiles.
 */
/** How long each one-point step takes when the figure climbs by more than one (each step is one flip of a tile, P122). */
export const DNA_STEP_MS = 150;

/** The figure as shown: it climbs to `target` one point at a time, so a jump of three reads as three quick flips, not one blur. */
function useStepped(target: number): number {
  const [shown, setShown] = useState(target);
  useEffect(() => {
    if (shown === target) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const t = setTimeout(() => setShown(target), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setShown((n) => n + Math.sign(target - n)), DNA_STEP_MS);
    return () => clearTimeout(t);
  }, [shown, target]);
  return shown;
}

/**
 * `steps`: the tiles change straight to each new number with no flap in between, for the last board, where the corner follows the board's
 * own count number for number and a flap would show other digits while the board shows the real one (P118).
 */
export function DnaFigure({ pct: target, steps }: { pct: number; steps?: boolean }) {
  const departures = useSkin() === 'departures';
  const stepped = useStepped(target);
  // The last board's corner already follows the board's own count, step by step.
  const pct = steps ? target : stepped;
  return (
    <>
      <span className="dnab-ic" aria-hidden="true">🧬</span>
      {departures ? (
        <span className="dp-pct">
          {steps ? (
            <span className="dp-ft" aria-label={`${pct}%`}>
              {String(pct).split('').map((c, i) => <span className="dp-ft-tile" key={i}>{c}</span>)}
            </span>
          ) : (
            <DpFlapText text={String(pct)} label={`${pct}%`} />
          )}
          %
        </span>
      ) : (
        <span>{pct}%</span>
      )}
    </>
  );
}

/**
 * The badge as a button. With `onClick` it opens the full Travel DNA page (owner, 18 Dec 2026: "it should be tappable in the intro as well (on
 * the screens where it has appeared) and tapping it should open the full 'manage my DNA' screen"). Without it, it is a plain figure (the last
 * board, where nothing is tappable until Continue).
 */
export function DnaBadge({ pct, onClick, hidden, className = '', elRef, steps }: { pct: number; onClick?: () => void; hidden?: boolean; className?: string; elRef?: React.Ref<HTMLElement>; steps?: boolean }) {
  const cls = `dnab${hidden ? ' hide' : ''}${className ? ` ${className}` : ''}`;
  if (!onClick) {
    return (
      <span className={cls} ref={elRef as React.Ref<HTMLSpanElement>} role="img" aria-label={`Travel DNA ${pct}%`}>
        <DnaFigure pct={pct} steps={steps} />
      </span>
    );
  }
  return (
    <button type="button" className={cls} ref={elRef as React.Ref<HTMLButtonElement>} onClick={onClick} aria-label={`Travel DNA ${pct}%. Open your Travel DNA`} tabIndex={hidden ? -1 : 0}>
      <DnaFigure pct={pct} />
    </button>
  );
}
