'use client';

import { useEffect, useRef } from 'react';

/**
 * The page before "What do you love to do?" (owner, 30 Nov 2026, from the approved mockup): says what is coming, interests first (the Travel DNA, kept for
 * later trips), then this trip, and that the first step is picking interests. Styled like the globe moments: a light field of dots, the small orange label.
 * Shown only on the "Something I love to do" path (the Travel DNA path has no trip step to announce).
 */
export function IntroScreen({ onContinue }: { onContinue: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current;
    const x = c?.getContext('2d');
    if (!c || !x) return;
    const dpr = window.devicePixelRatio || 1;
    const W = 300, H = 190;
    c.width = W * dpr;
    c.height = H * dpr;
    x.scale(dpr, dpr);
    const accent = getComputedStyle(c).getPropertyValue('--accent').trim() || '#c76a35';
    // A fixed scatter (same every visit), a few dots in the accent colour like the sphere's highlights.
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 80;
      x.globalAlpha = 0.25 + rnd() * 0.5;
      x.fillStyle = i % 9 === 0 ? accent : '#3d6fa8';
      x.beginPath();
      x.arc(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * 0.95, i % 9 === 0 ? 2.2 : 1.2 + rnd(), 0, Math.PI * 2);
      x.fill();
    }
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
