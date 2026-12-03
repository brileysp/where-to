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
 * under a "Your list unlocks at N%" pill. The whole cards are blurred, as in the mockup. Every answer moves something: the real new order when it
 * changed, otherwise one or two neighbouring cards lower down briefly trade places (never the top two). The order it settles on is the real one.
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
    // A light shuffle (owner, 2 Dec 2026: "dont make every answer cause a big shift in the top ranked card, that looks fake"): one or two
    // neighbouring cards lower down trade places, never the top two. When the real order already changed, that movement is enough on its own.
    const before = order.join();
    if (before !== target.join() && order.length === target.length) {
      const t = setTimeout(() => setOrder(target), 0);
      return () => clearTimeout(t);
    }
    const mixed = [...target];
    const swaps = answers % 3 === 0 ? 2 : 1;
    for (let k = 0; k < swaps; k++) {
      const a = 2 + ((answers * 5 + k * 3) % Math.max(1, mixed.length - 3));
      if (a + 1 < mixed.length) [mixed[a], mixed[a + 1]] = [mixed[a + 1], mixed[a]];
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
