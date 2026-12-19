'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ChapterMark } from '@/lib/onboarding/path';
import { TopBar } from '../TopBar';

/** What the hand-off screen says (owner, 18 Dec 2026). */
export const HANDOFF_TITLE = 'Saved to your Travel DNA';
export const HANDOFF_LINE = 'Tap the DNA icon any time to keep refining it or to change your interests.';
export const HANDOFF_NEXT = 'Now, let’s talk about your trip';

/** When each beat starts, in ms from the screen opening: the figure flies to the corner, then the trip part starts. */
export const HANDOFF_FLY_AT = 1900;
export const HANDOFF_FLY_MS = 650;
export const HANDOFF_TRIP_AT = HANDOFF_FLY_AT + HANDOFF_FLY_MS;

/**
 * The hand-off between the two parts (owner, 18 Dec 2026: "After the 'where have you been' screen, we need a new screen to say 'saved to your
 * travel DNA, click the DNA icon to keep refining or to change your interests' then the x% DNA thing should snap into the top right corner.
 * Then it should say 'Now, let's talk about your trip' and the 'you' section at the top turns fully green and the this trip section starts").
 *
 * Three beats: the message with a big Travel DNA figure; the figure flies into the top-right corner (where the results page keeps it); then
 * "You" turns green, "This trip" lights its first dot, the next line shows and Continue switches on. Nothing moves on by itself (owner,
 * 29 Nov 2026). With reduced motion it opens on the last beat. P105.
 */
export function HandoffScreen({ dna, youChapters, onBack, onContinue }: { dna: number; /** The marker as it stood on "Where have you been?". */ youChapters: ChapterMark[]; onBack: () => void; onContinue: () => void }) {
  // With reduced motion it opens on the last beat.
  const [beat, setBeat] = useState<0 | 1 | 2>(() => (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 2 : 0));
  const big = useRef<HTMLDivElement>(null);
  const corner = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (beat === 2) return;
    const a = setTimeout(() => setBeat(1), HANDOFF_FLY_AT);
    const b = setTimeout(() => setBeat(2), HANDOFF_TRIP_AT);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The fly: move the big figure onto the corner one, shrinking to its size; the corner one shows once it lands.
  useLayoutEffect(() => {
    const el = big.current;
    const to = corner.current;
    if (beat !== 1 || !el || !to) return;
    const a = el.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    const k = b.height / a.height;
    el.style.transition = `transform ${HANDOFF_FLY_MS}ms cubic-bezier(.5,0,.2,1), opacity 120ms ease ${HANDOFF_FLY_MS - 120}ms`;
    el.style.transformOrigin = 'top left';
    el.style.transform = `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${k})`;
    el.style.opacity = '0';
  }, [beat]);

  const tripOn = beat === 2;
  const chapters: ChapterMark[] = tripOn
    ? youChapters.map((c, i) => (i === 0 ? { ...c, state: 'done', filled: c.dots } : { ...c, state: 'on', filled: 1 }))
    : youChapters;

  return (
    <>
      <TopBar onBack={onBack} chapters={chapters} still dna={dna} dnaRef={corner} dnaHidden={!tripOn} />
      <div className="ob2-scr ob2-handoff">
        <div className="ob2-handoff-saved" role="status" aria-live="polite">
          <div className="ob2-handoff-dna" ref={big} aria-hidden="true">
            <span>🧬</span>
            {dna}%
          </div>
          <h2>{HANDOFF_TITLE}</h2>
          <p className="ob2-sub">{HANDOFF_LINE}</p>
        </div>
      </div>
      <div className={`ob2-foot ob2-handoff-foot${tripOn ? ' on' : ''}`}>
        <h2 className="ob2-handoff-next" aria-hidden={!tripOn}>{HANDOFF_NEXT}</h2>
        <button type="button" className="ob2-btn dp-go" disabled={!tripOn} tabIndex={tripOn ? 0 : -1} onClick={onContinue}>
          <span className="dp-golamp" aria-hidden="true" />
          Continue
        </button>
      </div>
    </>
  );
}
