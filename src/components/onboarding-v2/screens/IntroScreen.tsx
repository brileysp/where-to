'use client';

import { useEffect, useRef } from 'react';
import { DotSphere, themePalette } from '../dotSphere';

/**
 * The page before "What do you love to do?" (owner, 30 Nov 2026, from the approved mockup): says what is coming, interests first (the Travel DNA, kept for
 * later trips), then this trip, and that the first step is picking interests. Styled like the globe moments: the same dot globe, almost empty, the small orange label.
 * Shown only on the "Something I love to do" path (the Travel DNA path has no trip step to announce).
 */
export function IntroScreen({ onContinue }: { onContinue: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  // The same dot globe as the animations, almost empty: the first handful of dots fills in from the bottom, the way the later animations fill it
  // (owner, 30 Nov 2026; an earlier version scattered them over the whole globe).
  useEffect(() => {
    const canvas = cv.current;
    if (!canvas) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sphere = new DotSphere(canvas, { spin: reduced ? 0 : 1 });
    if (reduced) sphere.instant(2);
    else sphere.add(2, 5, 0.3);
    sphere.start();
    const theme = setInterval(() => { sphere.palette = themePalette(); }, 1500);
    return () => { clearInterval(theme); sphere.stop(); };
  }, []);
  return (
    <>
      <div className="ob2-scr ob2-intro">
        <canvas ref={cv} className="ob2-intro-cv" aria-hidden="true" />
        <div className="ob2-intro-label">Your Travel DNA</div>
        <ol className="ob2-steps">
          <li>
            <b>First, we&apos;ll get to know you</b>
            <span>by learning about your interests. This builds your Travel DNA, which we keep for every trip you plan later.</span>
          </li>
          <li>
            <b>Then, this trip</b>
            <span>We&apos;ll ask about the specific trip you&apos;re thinking about now.</span>
          </li>
        </ol>
        <div className="ob2-firstup">
          <small>First up</small>
          <b>Pick everything that interests you in a vacation</b>
        </div>
      </div>
      <div className="ob2-foot">
        <button type="button" className="ob2-btn" onClick={onContinue}>
          Continue
        </button>
      </div>
    </>
  );
}
