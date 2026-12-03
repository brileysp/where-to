'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { prefersReducedMotion } from './useResortDemo';

export interface PingStep {
  key: string;
  /** CSS selector for the real button the tip points at (the first match inside `scope`). */
  selector: string;
  /** Any button matching this counts as doing the tip, not only the one with the rings (owner, 2 Dec 2026: "tapping on a different filter pill is
   *  also perfectly good"). Defaults to `selector`. */
  accept?: string;
  text: string;
  /** Which side of the button the tip sits on. Default: whichever side has more room. */
  place?: 'above' | 'below';
  /** Nearby things the tip must not cover (a chart's heading and month letters, say): the tip clears them as well as the button. */
  clear?: string[];
}

/** Rings stop pulsing after this long without a tap, so the tip calms down (owner pick B "Ping", 2 Dec 2026). */
const CALM_MS = 6000;
/** How long the soft confirmation shows before the next tip starts. */
const CHECK_MS = 600;
/** A step whose button never appears (a list still loading, a tab with no chart) is skipped after this long. */
const MISSING_MS = 4000;

/**
 * Helper tips, style B "Ping" (owner, 2 Dec 2026): nothing is covered or dimmed. The one real button for each tip sends out soft rings, with a small
 * label beside it, pointing at it, placed clear of the button and of the headers around it, saying what it does. Tapping that button (or any button of the same kind) does what it always does, it gets a soft green outline, and the next tip starts. "Skip tips" ends it.
 * Two separate flows use it: the results list (sort, search, save or mark), and the first place card opened (an interest, a month), so the list
 * tips never lead into a card.
 */
export function PingTips({ steps, scope, onDone }: { steps: PingStep[]; scope?: React.RefObject<HTMLElement | null>; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState<DOMRect | null>(null);
  // The area the tip must keep clear: the button plus anything in `clear`.
  const [zone, setZone] = useState<{ top: number; bottom: number } | null>(null);
  const [check, setCheck] = useState<DOMRect | null>(null);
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

  /** A button inside a sticky or fixed bar is always on screen; scrolling "to" it would only shove the page (the list's chip bar). */
  const pinned = (el: Element): boolean => {
    for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
      const p = getComputedStyle(n).position;
      if (p === 'sticky' || p === 'fixed') return true;
    }
    return false;
  };

  // Follow the target as the page scrolls or the layout shifts.
  useEffect(() => {
    if (!step) return;
    let raf = 0;
    let missingSince = performance.now();
    const t0 = performance.now();
    let lastScroll = 0;
    const tick = () => {
      const el = find(step);
      // A button out of comfortable view is brought back to the middle. The list may still be re-sorting when a step starts, so this keeps
      // re-aiming for the first 2.5 seconds, then stops, so it never fights someone scrolling on their own.
      const now = performance.now();
      if (el && !pinned(el) && now - t0 < 2500 && now - lastScroll > 700) {
        const q = el.getBoundingClientRect();
        if (q.top < 150 || q.bottom > window.innerHeight * 0.65) { lastScroll = now; el.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' }); }
      }
      const r = el?.getBoundingClientRect();
      const exists = !!r && r.width > 0 && r.height > 0;
      if (exists) missingSince = performance.now();
      // Shown only while the button can really be seen: on screen and not under a sticky header or a sheet (owner, 2 Dec 2026: the ring was
      // drawing over the header and the box hanging off the top when the list was scrolled).
      let visible = exists && r!.bottom > 0 && r!.top < window.innerHeight;
      if (visible) {
        const cx = Math.min(window.innerWidth - 1, Math.max(0, r!.left + r!.width / 2)), cy = Math.min(window.innerHeight - 1, Math.max(0, r!.top + r!.height / 2));
        const hit = document.elementFromPoint(cx, cy);
        visible = !!hit && (hit === el || el!.contains(hit) || !!hit.closest('.ping-layer'));
      }
      setBox((prev) => (visible ? (prev && prev.x === r!.x && prev.y === r!.y && prev.width === r!.width && prev.height === r!.height ? prev : r!) : null));
      if (visible) {
        const root: ParentNode = scope?.current ?? document;
        const extra = (step.clear ?? []).map((sel: string) => root.querySelector(sel)?.getBoundingClientRect()).filter((x): x is DOMRect => !!x && x.height > 0);
        const top = Math.min(r!.top, ...extra.map((x) => x.top)), bottom = Math.max(r!.bottom, ...extra.map((x) => x.bottom));
        setZone((prev) => (prev && prev.top === top && prev.bottom === bottom ? prev : { top, bottom }));
      }
      if (!exists && performance.now() - missingSince > MISSING_MS) { setI((n) => n + 1); return false; }
      return true;
    };
    const loop = () => { if (tick()) raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    // Also on every scroll (including inside a sheet), so the ring and box keep up even when frames are throttled.
    const onScroll = () => { tick(); };
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll, { capture: true }); };
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  // A real tap on the target counts; the tap itself goes through untouched.
  useEffect(() => {
    if (!step || check) return;
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element | null;
      const hit = t?.closest<HTMLElement>(step.accept ?? step.selector);
      const root = scope?.current ?? document.body;
      if (!hit || !root.contains(hit)) return;
      setCheck(hit.getBoundingClientRect());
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
  return createPortal(
    <div className="ping-layer" aria-live="polite">
      {box && !check && (
        <>
          <span className={`ping-ring${calm || reduced ? ' calm' : ''}`} style={{ left: box.left - pad, top: box.top - pad, width: box.width + pad * 2, height: box.height + pad * 2 }} aria-hidden="true">
            <i /><i />
          </span>
          {/* Beside the button with a pointer, never on top of it or of the headers around it (owner, 2 Dec 2026: the bottom dock was too easy to miss). */}
          {zone && (() => {
            const room = { above: zone.top, below: window.innerHeight - zone.bottom };
            const LABEL_H = 84; // a little more than the tallest box (two lines of text)
            const fits = (sd: 'above' | 'below') => (sd === 'below' ? room.below : room.above) >= LABEL_H + 20;
            const pref = step.place ?? (room.below >= room.above ? 'below' : 'above');
            const other = pref === 'below' ? 'above' : 'below';
            // The preferred side if it fits, else the other side; if neither fits, only the ring shows.
            const side = fits(pref) ? pref : fits(other) ? other : null;
            if (!side) return null;
            const w = Math.min(300, window.innerWidth - 24);
            const cx = box.left + box.width / 2;
            const left = Math.min(Math.max(12, cx - w / 2), window.innerWidth - 12 - w);
            const pos = side === 'below' ? { top: zone.bottom + 12 } : { bottom: window.innerHeight - zone.top + 12 };
            return (
              <div className={`ping-label ${side}`} style={{ left, width: w, ...pos, ['--arrow-x' as string]: `${Math.round(cx - left)}px` }}>
                <small>Tip {i + 1} of {steps.length}</small>
                <span>{step.text}</span>
                <button type="button" onClick={() => setI(steps.length)}>Skip tips</button>
              </div>
            );
          })()}
        </>
      )}
      {/* A quiet confirmation (owner, 2 Dec 2026: the green check badge was "a bit tacky"): the tapped button gets a soft green outline that fades. */}
      {check && <span className="ping-done" style={{ left: check.left - 4, top: check.top - 4, width: check.width + 8, height: check.height + 8 }} aria-hidden="true" />}
    </div>,
    document.body,
  );
}
