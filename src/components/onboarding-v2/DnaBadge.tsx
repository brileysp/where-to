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
/**
 * One Travel DNA tick, the same everywhere the figure counts: the hand-off, the top corner, the last board's own count, the results page and
 * the Travel DNA page (owner, 18 Dec 2026: "look at what real world thing we're trying to evoke, and then make sure the DNA-number-ticking
 * effect is the same everywhere it comes up in the app", P128). The thing is a split-flap departures board: each digit rolls through the
 * numbers in order, one flap per number, so 40 to 43 is three flaps of the last tile, and the tens tile flaps once when it passes 9.
 * A flap (dp-ft-fall in CSS) is a little shorter than a step, so each one lands before the next starts.
 */
export const DNA_STEP_MS = 100;

/** The figure as shown: it climbs to `target` one point at a time, one flap per point. Instant with reduced motion. */
export function useDnaStepped(target: number): number {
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
 * `steps`: the figure takes each new number as it comes, for the last board, where the corner follows the board's own count number for
 * number (P118); it still flaps once per number like everywhere else (P128).
 */
export function DnaFigure({ pct: target, steps }: { pct: number; steps?: boolean }) {
  const departures = useSkin() === 'departures';
  const stepped = useDnaStepped(target);
  // The last board's corner follows the board's own count, which already steps one point per flap (P128).
  const pct = steps ? target : stepped;
  return (
    <>
      <span className="dnab-ic" aria-hidden="true">🧬</span>
      {departures ? (
        <span className="dp-pct">
          <DpFlapText text={String(pct)} label={`${pct}%`} />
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
