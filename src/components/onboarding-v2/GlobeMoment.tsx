'use client';

import { useEffect, useRef, useState } from 'react';
import { DotSphere, themePalette } from './dotSphere';
import { DpBoard, DpScrambleBoard } from './DpBoard';
import { useSkin } from '@/lib/skin';
import { DnaBadge } from './DnaBadge';

/**
 * "Mapping your Travel DNA": the dot sphere from the approved prototype (dark or light with the theme) shown for a moment between the preferences and the
 * first list. It is already `from` percent full, and the rest of the dots up to `to` percent are pulled in while the DNA meter counts up. It never ends before `ready` (the places it
 * waits on have arrived); a tap ends it early once it can.
 */
export interface NextUp {
  title: string;
  /** A line under the title (optional). */
  detail?: string;
}

/**
 * With `next`, the moment does not move on by itself: once the count ends it pauses on a "Next up" card with a Continue button (owner, 29 Nov 2026:
 * after the first animation it should pause and tell you what's next).
 */
/** The board page's line once the Travel DNA count has locked. */
export const DP_DONE_LINE = 'Your Travel DNA is updated';

export function GlobeMoment({ from, to, label, lines, duration, ready, onDone, next, sort, names, scramble, words, corner }: { from: number; to: number; label: string; lines: [string, string]; duration: number; ready: boolean; onDone: () => void; next?: NextUp; sort?: { popShare: number }; names?: string[]; scramble?: number; words?: string[]; /** Show the Travel DNA badge in the top-right corner, in step with the board's count (P118). */ corner?: boolean }) {
  // Trial Departures look: a departures board of the catalog's place names stands in for the dot globe.
  const board = useSkin() === 'departures' && !!names?.length;
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ms = reduced ? 700 : duration;
  const cv = useRef<HTMLCanvasElement>(null);
  const [pct, setPct] = useState(reduced ? to : from);
  const [elapsed, setElapsed] = useState(false);
  const [cornerPct, setCornerPct] = useState(from);
  const done = useRef(false);

  useEffect(() => {
    const canvas = cv.current;
    if (!canvas) return;
    const sphere = new DotSphere(canvas, { spin: reduced ? 0 : 1 });
    sphere.instant(from);
    // The last animation adds no dots: the sphere stays as full as the one before left it, and its dots are sorted (owner, 30 Nov 2026).
    if (sort) sphere.sort(sort.popShare, Math.max(0.4, ms / 1000 - 0.2 - 0.6), 0.25);
    else if (reduced) sphere.instant(to);
    else sphere.add(to - from, Math.max(0.4, ms / 1000 - 0.2 - 0.65 - 0.3), 0.2);
    sphere.start();
    const theme = setInterval(() => { sphere.palette = themePalette(); }, 1500);
    return () => { clearInterval(theme); sphere.stop(); };
  }, [ms, from, to, reduced, sort?.popShare, board]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setTimeout(() => setElapsed(true), ms);
    if (reduced) return () => clearTimeout(t);
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / (ms * 0.95));
      // A gentle ease-out (owner, 22 Nov 2026: the count raced at the start); a cubic ease took most of the range in the first third.
      const eased = Math.sin((k * Math.PI) / 2);
      setPct(Math.round(from + (to - from) * eased));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { clearTimeout(t); cancelAnimationFrame(raf); };
  }, [ms, from, to, reduced]);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };
  const paused = !!next && elapsed && ready;
  // Departures board: Continue (or Tap to continue) appears only once the board has spun to blank (owner, 16 Dec 2026). A fallback lets it
  // through anyway if the board never reports, so nobody is stuck.
  const [cleared, setCleared] = useState(false);
  useEffect(() => {
    if (!board || !(elapsed && ready)) return;
    const t = setTimeout(() => setCleared(true), 8000);
    return () => clearTimeout(t);
  }, [board, elapsed, ready]);
  useEffect(() => { if (elapsed && ready && !next && (!board || cleared)) finish(); });

  const secs = `${ms / 1000}s`;
  if (board) {
    // Trial Departures look, a simpler page (owner, 14 Dec 2026: "kind of a weird jumble of effects and information, some of it is always
    // here, some appears ... Keep the basic place board animation, and work it into a new design that is better, simpler, cleaner").
    // Three things only: the board; one row under it with the Travel DNA filling a hairline; one plain sentence. What comes next waits
    // in a reserved footer at the bottom, so nothing on the page moves when it appears.
    const tapReady = !next && elapsed && ready && cleared;
    const showNext = paused && cleared;
    return (
      <div className={`gm gm-dp${paused ? ' paused' : ''}${corner ? ' has-corner' : ''}`} role="status" aria-live="polite" onClick={() => { if (tapReady) finish(); }}>
        {corner && <div className="gm-dp-corner" aria-hidden="true"><DnaBadge pct={cornerPct} className="ob2-top-dna" steps /></div>}
        <div className="gm-dp-stage">
          {scramble != null ? <DpScrambleBoard names={names!} clarity={scramble} frozen={paused || (elapsed && ready)} words={words} endMs={ms} onCleared={() => setCleared(true)} dna={{ from, to }} /> : <DpBoard ranked={names!} ms={ms} frozen={paused || (elapsed && ready)} onCleared={() => setCleared(true)} dna={{ from, to }} onCount={corner ? setCornerPct : undefined} />}
          {/* Travel DNA is counted in the board's bottom row once the letters leave (owner, 16 Dec 2026); this line is for screen readers. */}
          <span className="sr-only">Travel DNA {to}%</span>
          {/* Once the count locks the line stops saying it is still working (owner, 17 Dec 2026, on the three small leftovers: "ok"). */}
          {/* Then it shows, pulses a moment and goes (owner, 18 Dec 2026: "should appear, kind of pulse for a moment, and then go away"), P104. */}
          <p className={`gm-dp-line${showNext || tapReady ? ' done' : ''}`}>{showNext || tapReady ? DP_DONE_LINE : lines[0]}</p>
        </div>
        {/* Next up shows as the count ends, with Continue greyed and its lamp dark; both switch on the moment the board is blank (owner,
            16 Dec 2026: the green light "on the Continue button, only on these board pages ... add it to the real app"). */}
        <div className={`gm-dp-foot${paused || tapReady ? ' on' : ''}`} aria-hidden={!(paused || tapReady)}>
          {next ? (
            <>
              <small>Next up</small>
              <b>{next.title}</b>
              {next.detail && <span>{next.detail}</span>}
              <button type="button" className="ob2-btn dp-go" disabled={!showNext} tabIndex={showNext ? 0 : -1} onClick={finish}><span className="dp-golamp" aria-hidden="true" />Continue</button>
            </>
          ) : (
            <span className="gm-dp-tap">Tap to continue</span>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className={`gm${paused ? ' paused' : ''}`} role="status" aria-live="polite" onClick={() => { if (elapsed && ready && !next) finish(); }}>
      {board ? (scramble != null ? <DpScrambleBoard names={names!} clarity={scramble} frozen={paused || (elapsed && ready)} words={words} endMs={ms} /> : <DpBoard ranked={names!} ms={ms} frozen={paused || (elapsed && ready)} />) : <canvas className="gm-cv" ref={cv} aria-hidden="true" />}
      <div className="gm-label">{label}</div>
      <div className="gm-status">
        {lines[0] === lines[1] ? (
          // One line for the whole moment: shown steadily, no fade out and back in.
          <span className="gm-one">{lines[0]}</span>
        ) : (
          <>
            <span className="gm-a" style={{ animationDuration: secs }}>{lines[0]}</span>
            <span className="gm-b" style={{ animationDuration: secs }}>{lines[1]}</span>
          </>
        )}
      </div>
      <div className="gm-meter">
        <b>DNA {pct}%</b>
        <div className="gm-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
      </div>
      {next ? (
        <div className={`gm-next${paused ? ' on' : ''}`} aria-hidden={!paused}>
          <small>Next up</small>
          <b>{next.title}</b>
          {next.detail && <span>{next.detail}</span>}
          <button type="button" className="ob2-btn" tabIndex={paused ? 0 : -1} onClick={finish}>Continue</button>
        </div>
      ) : (
        <div className="gm-tap" style={{ opacity: elapsed && ready ? 1 : 0 }}>Tap to continue</div>
      )}
    </div>
  );
}
