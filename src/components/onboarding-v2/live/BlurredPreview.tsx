'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/components/results/useResortDemo';
import { matchLabel } from '@/lib/scoring/rank';

export interface PreviewRow {
  id: string;
  name: string;
  emoji: string;
  score: number;
  region: string;
}

/** A real list card's height plus the 12px gap between cards; measured from the first card once it is drawn. */
const DEFAULT_ROW_H = 118;
const CARD_GAP = 12;
/** How long the shuffle shows before the rows settle into the real new order. */
const SHUFFLE_MS = 1100;

/**
 * The list before it unlocks (owner, 2 Dec 2026, "Results reveal" #1): the top places, blurred so names are unreadable while scores show through,
 * under a "Your list unlocks at N%" pill. The whole cards are blurred, as in the mockup. Every answer moves something: the real new order when it
 * changed, otherwise one or two neighbouring cards lower down briefly trade places (never the top two). The order it settles on is the real one.
 * At the unlock the cards fade away still blurred, and the real list rises into the blank space.
 */
export function BlurredPreview({ rows, answers, clearing, gatePct, remaining }: { rows: PreviewRow[]; answers: number; clearing: boolean; gatePct: number; remaining: number }) {
  const real = rows.map((r) => r.id);
  const [order, setOrder] = useState<string[]>(real);
  const firstRef = useRef<HTMLElement | null>(null);
  const [rowH, setRowH] = useState(DEFAULT_ROW_H);
  useEffect(() => {
    const el = firstRef.current;
    if (!el) return;
    const read = () => { const h = el.offsetHeight; if (h) setRowH(h + CARD_GAP); };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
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
    <div className={`bp${clearing ? ' clear' : ''}`} style={{ height: shown.length * rowH - CARD_GAP }} aria-label={clearing ? 'Your list is unlocking' : `Your list unlocks at ${Math.round(gatePct)} percent`}>
      {/* The same card the real list draws (same classes, so the same size), blurred whole, edges and all, as in the mockup. */}
      {shown.map((id, i) => {
        const r = byId.get(id)!;
        return (
          <article key={id} ref={i === 0 ? (el) => { firstRef.current = el; } : undefined} className="card card-row bp-card" style={{ transform: `translateY(${i * rowH}px)` }} aria-hidden="true">
            <div className="card-top-row">
              <span className="card-rank">#{i + 1}</span>
              <div className="card-name">{r.name}</div>
              <div className={`card-score score-${matchLabel(r.score).cls}`}>{r.score.toFixed(1)}</div>
            </div>
            <div className="card-bottom-row">
              <div className="card-bottom-left">
                <span className="card-row-emoji">{r.emoji}</span>
                <span className="card-region">{r.region}</span>
              </div>
              <div className="card-bottom-right"><span className="card-bookmark-btn bp-bm" /></div>
            </div>
          </article>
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
