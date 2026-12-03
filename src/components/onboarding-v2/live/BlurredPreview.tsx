'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/components/results/useResortDemo';

export interface PreviewRow {
  id: string;
  name: string;
  emoji: string;
  score: number;
  region: string;
}

const ROW_H = 72;
/** How long the shuffle shows before the rows settle into the real new order. */
const SHUFFLE_MS = 1100;

/**
 * The list before it unlocks (owner, 2 Dec 2026, "Results reveal" #1): the top places, blurred so names are unreadable while scores show through,
 * under a "Your list unlocks at N%" pill. Every answer shuffles the rows: a quick scramble of a few places moving up and down, then they settle into
 * the real new order. The scramble is for effect (the real order often barely moves in the top few); the order it settles on is the real one.
 * At the unlock the blur lifts in one go.
 */
export function BlurredPreview({ rows, answers, clearing, gatePct, remaining }: { rows: PreviewRow[]; answers: number; clearing: boolean; gatePct: number; remaining: number }) {
  const real = rows.map((r) => r.id);
  const [order, setOrder] = useState<string[]>(real);
  const lastAnswers = useRef(answers);
  const answeredAt = useRef(0);
  const byId = new Map(rows.map((r) => [r.id, r]));

  useEffect(() => {
    const target = rows.map((r) => r.id);
    const now = performance.now();
    if (answers !== lastAnswers.current) answeredAt.current = now;
    lastAnswers.current = answers;
    // The new order arrives a moment after the answer itself, so a change within a second of an answer still gets the scramble.
    if (now - answeredAt.current > 1000 || prefersReducedMotion()) {
      const t = setTimeout(() => setOrder(target), 0);
      return () => clearTimeout(t);
    }
    // A visible scramble: a few rows jump up or down two or three places, then everything settles where it really belongs.
    const mixed = [...target];
    const swaps = 3 + (answers % 2);
    for (let k = 0; k < swaps; k++) {
      const a = (answers * 7 + k * 3) % Math.max(1, mixed.length - 3);
      const b = Math.min(mixed.length - 1, a + 2 + ((answers + k) % 2));
      [mixed[a], mixed[b]] = [mixed[b], mixed[a]];
    }
    const t1 = setTimeout(() => setOrder(mixed), 0);
    const t2 = setTimeout(() => setOrder(target), SHUFFLE_MS);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [answers, rows.map((r) => r.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = order.filter((id) => byId.has(id));
  for (const id of real) if (!shown.includes(id)) shown.push(id);
  return (
    <div className={`bp${clearing ? ' clear' : ''}`} style={{ height: shown.length * ROW_H }} aria-label={clearing ? 'Your list is unlocking' : `Your list unlocks at ${Math.round(gatePct)} percent`}>
      {shown.map((id, i) => {
        const r = byId.get(id)!;
        return (
          <div key={id} className="bp-row" style={{ transform: `translateY(${i * ROW_H}px)` }} aria-hidden="true">
            <span className="bp-rk">#{i + 1}</span>
            <span className="bp-mid">
              <b className="bp-nm">{r.name}</b>
              <span className="bp-sb"><span className="bp-em">{r.emoji}</span><span className="bp-rg">{r.region}</span></span>
            </span>
            <span className="bp-sc">{r.score.toFixed(1)}</span>
          </div>
        );
      })}
      {!clearing && (
        <div className="bp-pill">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
          <span>Your list unlocks at {Math.round(gatePct)}%</span>
          <small>{remaining} more answer{remaining === 1 ? '' : 's'}</small>
        </div>
      )}
    </div>
  );
}
