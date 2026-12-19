'use client';

import { useEffect, useRef, useState } from 'react';
import { DotSphere, themePalette } from '../dotSphere';
import { DpScrambleBoard, SCRAMBLE_CLARITY } from '../DpBoard';

/**
 * The page before "What do you love to do?" (owner, 30 Nov 2026, from the approved mockup): says what is coming, interests first (the Travel DNA, kept for
 * later trips), then this trip, and that the first step is picking interests. Styled like the globe moments: the same dot globe, almost empty, the small orange label.
 * Shown only on the "Something I love to do" path (the Travel DNA path has no trip step to announce).
 */
/** Where the Travel DNA meter ends on this page; the animation after the interest picker starts from here. */
export const INTRO_DNA_PERCENT = 5;

export function IntroScreen({ onContinue, names }: { onContinue: () => void; /** Every place name: given only in the trial Departures look, where a scrambled departures board stands in for the dot globe (owner, 14 Dec 2026). */ names?: string[] }) {
  const board = !!names?.length;
  const cv = useRef<HTMLCanvasElement>(null);
  const firstUp = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  // The globe takes only the height left over, measured on the real screen, so "First up" always sits above the button without scrolling (owner,
  // 2 Dec 2026: a size worked out from the screen height still hid it on his iPhone). Between 70 and 250 px.
  useEffect(() => {
    const fit = () => {
      const c = cv.current, f = firstUp.current, b = foot.current;
      if (!c || !f || !b) return;
      const spare = b.getBoundingClientRect().top - f.getBoundingClientRect().bottom - 12;
      const next = Math.max(70, Math.min(250, Math.round(c.getBoundingClientRect().height + spare)));
      if (Math.abs(next - c.getBoundingClientRect().height) > 1) c.style.height = `${next}px`;
    };
    fit();
    const again = requestAnimationFrame(fit);
    window.addEventListener('resize', fit);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => { cancelAnimationFrame(again); window.removeEventListener('resize', fit); };
  }, []);
  // The Travel DNA starts here: the meter counts from 0% to 5% while the first dots fill in, and the next animation picks up at 5% (owner, 30 Nov 2026).
  const [pct, setPct] = useState(0);
  // Like every animation screen, "First up" and Continue appear once the count ends (owner, 2 Dec 2026).
  const counted = pct >= INTRO_DNA_PERCENT;
  // Continue waits until the board has spun to blank (owner, 16 Dec 2026).
  const [cleared, setCleared] = useState(false);
  useEffect(() => {
    if (!counted) return;
    const t = setTimeout(() => setCleared(true), 8000);
    return () => clearTimeout(t);
  }, [counted]);
  // The same dot globe as the animations, almost empty: the first handful of dots fills in from the bottom, the way the later animations fill it
  // (owner, 30 Nov 2026; an earlier version scattered them over the whole globe).
  useEffect(() => {
    const canvas = cv.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // With the departures board there is no globe; the meter still counts, so "First up" and Continue still appear.
    const sphere = canvas ? new DotSphere(canvas, { spin: reduced ? 0 : 1 }) : null;
    let raf = 0;
    if (reduced) { sphere?.instant(INTRO_DNA_PERCENT); raf = requestAnimationFrame(() => setPct(INTRO_DNA_PERCENT)); }
    else {
      sphere?.add(INTRO_DNA_PERCENT, 5, 0.3);
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, Math.max(0, (now - t0 - 300) / 5000));
        setPct(Math.round(INTRO_DNA_PERCENT * Math.sin((k * Math.PI) / 2)));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    sphere?.start();
    const theme = setInterval(() => { if (sphere) sphere.palette = themePalette(); }, 1500);
    return () => { clearInterval(theme); cancelAnimationFrame(raf); sphere?.stop(); };
  }, []);
  if (board) {
    // Trial Departures look: the same simple page as the animation moments (owner, 14 Dec 2026: "simplify the intro page the same way ...
    // all those similar pages should look similar"). The board, the Travel DNA row, one sentence for the two steps, First up in the footer.
    return (
      <div className="gm gm-dp gm-dp-intro" role="status" aria-live="polite">
        <div className="gm-dp-stage">
          <DpScrambleBoard names={names!} clarity={SCRAMBLE_CLARITY.intro} frozen={counted} onCleared={() => setCleared(true)} dna={{ from: 0, to: INTRO_DNA_PERCENT }} />
          {/* Travel DNA is counted in the board's bottom row once the letters leave (owner, 16 Dec 2026); this line is for screen readers. */}
          <span className="sr-only">Travel DNA {INTRO_DNA_PERCENT}%</span>
          {/* Closer to the old text (owner, 15 Dec 2026, review A7: "revert to closer to the old text"): both steps, and that the
              interests are kept for every trip. */}
          <ol className="gm-dp-steps">
            <li><b>First, we&apos;ll get to know you</b><span>Log your interests to map your Travel DNA. We&apos;ll store it for the future.</span></li>
            <li><b>Then, this trip</b><span>Share what you want from your upcoming trip.</span></li>
          </ol>
        </div>
        <div className={`gm-dp-foot${counted ? ' on' : ''}`} aria-hidden={!counted}>
          <small>First up</small>
          <b>Pick everything that interests you in a vacation</b>
          <button type="button" className="ob2-btn dp-go" disabled={!(counted && cleared)} tabIndex={counted && cleared ? 0 : -1} onClick={onContinue}>
            <span className="dp-golamp" aria-hidden="true" />
            Continue
          </button>
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="ob2-scr ob2-intro">
        <canvas ref={cv} className="ob2-intro-cv" aria-hidden="true" />
        <div className="ob2-intro-label">Your Travel DNA</div>
        <div className="gm-meter" role="status" aria-live="off">
          <b>DNA {pct}%</b>
          <div className="gm-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
        </div>
        <ol className="ob2-steps">
          <li>
            <b>First, we&apos;ll get to know you</b>
            <span>Log your interests to map your Travel DNA. We&apos;ll store it for the future.</span>
          </li>
          <li>
            <b>Then, this trip</b>
            <span>Share what you want from your upcoming trip.</span>
          </li>
        </ol>
        <div className={`ob2-firstup${counted ? ' on' : ''}`} ref={firstUp} aria-hidden={!counted}>
          <small>First up</small>
          <b>Pick everything that interests you in a vacation</b>
        </div>
      </div>
      <div className="ob2-foot" ref={foot}>
        <button type="button" className={`ob2-btn ob2-after${counted ? ' on' : ''}`} disabled={!counted} tabIndex={counted ? 0 : -1} onClick={onContinue}>
          Continue
        </button>
      </div>
    </>
  );
}
