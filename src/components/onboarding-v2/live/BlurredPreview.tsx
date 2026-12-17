'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/components/results/useResortDemo';
import { matchLabel } from '@/lib/scoring/rank';
import { useSkin } from '@/lib/skin';
import { handStampStyle } from '@/components/results/DestinationCard';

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
export function BlurredPreview({ rows, answers, clearing, remaining }: { rows: PreviewRow[]; answers: number; clearing: boolean; gatePct: number; remaining: number }) {
  const real = rows.map((r) => r.id);
  // In the Departures look the blurred places are tickets, the same shape the list has once it unlocks (owner, 15 Dec 2026, review A9),
  // but with no score board and no rank receipt: the scores are the final verdict and aren't ready yet, and the black tiles blurred into
  // dark smudges in daylight (owner, 15 Dec 2026, L3: "let's leave them out ... leave the rank receipt out of this phase as well").
  const tickets = useSkin() === 'departures';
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
    <div className={`bp${clearing ? ' clear' : ''}`} style={{ height: shown.length * rowH - CARD_GAP }} aria-label={clearing ? 'Your list is unlocking' : `Your list unlocks after ${remaining} more answer${remaining === 1 ? '' : 's'}`}>
      {/* The same card the real list draws (same classes, so the same size), blurred whole, edges and all, as in the mockup. */}
      {shown.map((id, i) => {
        const r = byId.get(id)!;
        return (
          tickets ? (
            <article key={id} ref={i === 0 ? (el) => { firstRef.current = el; } : undefined} className="card card-row dp-ticket bp-card" style={{ transform: `translateY(${i * rowH}px)` }} aria-hidden="true">
              <div className="dp-ticket__main">
                <div className="dp-ticket__text">
                  <div className="dp-ticket__name">{r.name}</div>
                  <div className="dp-ticket__meta">
                    <span className="dp-ticket__region">{r.region}</span>
                  </div>
                </div>
              </div>
              <div className="dp-ticket__stub">
                <span className="dp-ticket__stampwrap" style={handStampStyle(id)}>
                  <span className="dp-pstamp-btn"><span className="dp-pstamp">{r.emoji}</span></span>
                </span>
                <span className="dp-save bp-bm" />
              </div>
            </article>
          ) : (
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
          )
        );
      })}
      {/* No pill over the blurred list (owner, 14 Dec 2026, "Remove 3"): the lock on the bar says how many answers are left. */}
    </div>
  );
}
