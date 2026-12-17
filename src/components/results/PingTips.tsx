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
  /** Picks the button in code when a selector cannot (the month that differs most from the selected one). Overrides `selector` for the rings. */
  pick?: (root: ParentNode) => HTMLElement | null;
  /** Which side of the button the tip sits on. Default: whichever side has more room. */
  place?: 'above' | 'below';
  /** Nearby things the tip must not cover (a chart's heading and month letters, say): the tip clears them as well as the button. */
  clear?: string[];
}

/** Each tip waits this long before it shows, the first and every next one (owner, 2 Dec 2026: "wait 2 seconds before the first helper text"). */
const TIP_DELAY_MS = 2000;
/** Rings stop pulsing after this long without a tap, so the tip calms down (owner pick B "Ping", 2 Dec 2026). */
const CALM_MS = 6000;
/** How long a tip's target must hold still before the tip shows (P93): longer than a frame's jitter, short enough not to feel slow. */
export const STILL_MS = 220;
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
export function PingTips({ steps, scope, onDone, delayMs = TIP_DELAY_MS }: { steps: PingStep[]; scope?: React.RefObject<HTMLElement | null>; onDone: () => void; delayMs?: number }) {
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
  // The step whose pause is over (-1: none yet). A tap during the pause still counts; the next tip then waits its own pause.
  const [readyFor, setReadyFor] = useState(-1);
  useEffect(() => {
    const t = setTimeout(() => setReadyFor(i), delayMs);
    return () => clearTimeout(t);
  }, [i, delayMs]);
  const reduced = typeof window !== 'undefined' && prefersReducedMotion();

  const find = (s: PingStep | undefined): HTMLElement | null => {
    if (!s) return null;
    const root: ParentNode = scope?.current ?? document;
    return s.pick ? s.pick(root) : root.querySelector<HTMLElement>(s.selector);
  };

  // Follow the target as the page scrolls or the layout shifts.
  useEffect(() => {
    if (!step) return;
    let raf = 0;
    let missingSince = performance.now();
    // P93 (owner, 17 Dec 2026: "Changing sort pills in the results list, in dark mode, while the tip 2 of 3 is showing, gives a glitch"): while
    // the list re-sorts, the target rides along with its ticket and the ring and box flashed at wrong spots. So the tip shows only once its
    // target has held still for STILL_MS, and hides while it moves.
    let lastAt: string | null = null;
    let lastEl: HTMLElement | null = null;
    let stillSince = performance.now();
    const tick = () => {
      const el = find(step);
      // The tips never scroll the page (owner, 2 Dec 2026: "no scrolling at all should be involved"); a tip whose button is out of view waits, hidden.
      const r = el?.getBoundingClientRect();
      const exists = !!r && r.width > 0 && r.height > 0;
      if (exists) missingSince = performance.now();
      const at = exists ? `${el === lastEl ? '' : 'new:'}${Math.round(r!.x)},${Math.round(r!.y)},${Math.round(r!.width)},${Math.round(r!.height)}` : null;
      if (at !== lastAt) { lastAt = at; stillSince = performance.now(); }
      lastEl = el ?? null;
      const still = performance.now() - stillSince >= STILL_MS;
      // Shown only while the button can really be seen: on screen and not under a sticky header or a sheet (owner, 2 Dec 2026: the ring was
      // drawing over the header and the box hanging off the top when the list was scrolled).
      let visible = exists && still && r!.bottom > 0 && r!.top < window.innerHeight;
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
      {box && !check && readyFor === i && (
        <>
          <span className={`ping-ring${calm || reduced ? ' calm' : ''}`} style={{ left: box.left - pad, top: box.top - pad, width: box.width + pad * 2, height: box.height + pad * 2 }} aria-hidden="true">
            <i /><i />
          </span>
          {/* Beside the button with a pointer, never on top of it or of the headers around it (owner, 2 Dec 2026: the bottom dock was too easy to miss). */}
          {zone && (() => {
            const room = { above: zone.top, below: window.innerHeight - zone.bottom };
            // A little more than the box: two lines of text, or one for a short tip (P89: the one-line sort tip fits over the trip name, 17 Dec 2026).
            const LABEL_H = step.text.length <= 44 ? 62 : 84;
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
