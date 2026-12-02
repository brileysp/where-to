'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { prefersReducedMotion } from './useResortDemo';

export interface PingStep {
  key: string;
  /** CSS selector for the real button the tip points at (the first match inside `scope`). */
  selector: string;
  text: string;
}

/** Rings stop pulsing after this long without a tap, so the tip calms down (owner pick B "Ping", 2 Dec 2026). */
const CALM_MS = 6000;
/** How long the green check shows before the next tip starts. */
const CHECK_MS = 750;
/** A step whose button never appears (a list still loading, a tab with no chart) is skipped after this long. */
const MISSING_MS = 4000;

/**
 * Helper tips, style B "Ping" (owner, 2 Dec 2026): nothing is covered or dimmed. The one real button for each tip sends out soft rings, with a small
 * dark label saying what it does. Tapping that button does what it always does, a green check pops, and the next tip starts. "Skip tips" ends it.
 * Two separate flows use it: the results list (sort, search, save or mark), and the first place card opened (an interest, a month), so the list
 * tips never lead into a card.
 */
export function PingTips({ steps, scope, onDone }: { steps: PingStep[]; scope?: React.RefObject<HTMLElement | null>; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState<DOMRect | null>(null);
  const [check, setCheck] = useState<{ x: number; y: number } | null>(null);
  // The step whose rings have calmed down (-1: none yet), so a new step always starts with moving rings.
  const [calmFor, setCalmFor] = useState(-1);
  const calm = calmFor === i;
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; });
  const step = steps[i];
  const reduced = typeof window !== 'undefined' && prefersReducedMotion();

  const find = (s: PingStep | undefined): HTMLElement | null => {
    if (!s) return null;
    const root: ParentNode = scope?.current ?? document;
    return root.querySelector<HTMLElement>(s.selector);
  };

  // Follow the target as the page scrolls or the layout shifts.
  useEffect(() => {
    if (!step) return;
    let raf = 0;
    let missingSince = performance.now();
    let scrolled = false;
    const tick = () => {
      const el = find(step);
      // A button scrolled out of sight (the list moves while it unlocks) is brought back into view once, so the tip is never off screen.
      if (el && !scrolled) {
        scrolled = true;
        const q = el.getBoundingClientRect();
        if (q.top < 130 || q.bottom > window.innerHeight - 80) el.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }
      const r = el?.getBoundingClientRect();
      const visible = !!r && r.width > 0 && r.height > 0;
      if (visible) missingSince = performance.now();
      setBox((prev) => (visible ? (prev && prev.x === r!.x && prev.y === r!.y && prev.width === r!.width && prev.height === r!.height ? prev : r!) : null));
      if (!visible && performance.now() - missingSince > MISSING_MS) { setI((n) => n + 1); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  // A real tap on the target counts; the tap itself goes through untouched.
  useEffect(() => {
    if (!step || check) return;
    const onClick = (e: MouseEvent) => {
      const el = find(step);
      const t = e.target as Element | null;
      if (!el || !t || !(el === t || el.contains(t))) return;
      const r = el.getBoundingClientRect();
      setCheck({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [step, check]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!check) return;
    const t = setTimeout(() => { setCheck(null); setI((n) => n + 1); }, CHECK_MS);
    return () => clearTimeout(t);
  }, [check]);

  useEffect(() => {
    const t = setTimeout(() => setCalmFor(i), CALM_MS);
    return () => clearTimeout(t);
  }, [i]);

  useEffect(() => {
    if (i >= steps.length) doneRef.current();
  }, [i, steps.length]);

  if (typeof document === 'undefined' || i >= steps.length) return null;
  const pad = 6;
  const below = box ? box.bottom + 70 < window.innerHeight : true;
  const labelLeft = box ? Math.min(Math.max(12, box.left + box.width / 2 - 130), window.innerWidth - 272) : 0;
  return createPortal(
    <div className="ping-layer" aria-live="polite">
      {box && !check && (
        <>
          <span className={`ping-ring${calm || reduced ? ' calm' : ''}`} style={{ left: box.left - pad, top: box.top - pad, width: box.width + pad * 2, height: box.height + pad * 2 }} aria-hidden="true">
            <i /><i />
          </span>
          <div className={`ping-label${below ? '' : ' up'}`} style={{ left: labelLeft, top: below ? box.bottom + 12 : undefined, bottom: below ? undefined : window.innerHeight - box.top + 12 }}>
            <small>Tip {i + 1} of {steps.length}</small>
            <span>{step.text}</span>
            <button type="button" onClick={() => setI(steps.length)}>Skip tips</button>
          </div>
        </>
      )}
      {check && <span className="ping-check" style={{ left: check.x - 16, top: check.y - 16 }} aria-hidden="true">✓</span>}
    </div>,
    document.body,
  );
}
