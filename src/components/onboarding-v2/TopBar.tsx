import type React from 'react';
import type { ChapterMark } from '@/lib/onboarding/path';
import { DnaBadge } from './DnaBadge';

/**
 * The row at the top of every screen: an optional back arrow and the step marker. The marker replaced the thin progress bar, which read like a page
 * loading and looked like the DNA bar (owner, 2 Dec 2026, compact Option A): the two parts from the intro page, "1 You" and "2 This trip", in the
 * same row as the back arrow so it takes no extra height. Orange is the part you are in, a green tick a finished part, the dots the screens inside.
 */
/**
 * The dot for the screen you are on pulses (owner, 18 Dec 2026: "let's have the dot they are 'on' always pulse. Should it pulse while you're
 * making selections, and then be solid in the animations? or visa versa? decide"). My call: it pulses on the screens where you pick things,
 * where it says "you are here", and stays solid (`still`) on the hand-off screen, which has its own motion. P105.
 *
 * `dna`: the Travel DNA figure in the top-right corner, from the hand-off screen on through the trip questions, the same corner the results
 * page keeps it in, in the one shared design (DnaBadge, P116). `dnaRef` lets the hand-off screen fly its big figure into it; `onDna` opens
 * the Travel DNA page.
 */
export function TopBar({ onBack, chapters, still, dna, dnaRef, dnaHidden, onDna }: { onBack?: () => void; chapters: ChapterMark[]; still?: boolean; dna?: number; dnaRef?: React.Ref<HTMLElement>; dnaHidden?: boolean; onDna?: () => void }) {
  const on = chapters.findIndex((c) => c.state === 'on');
  const label = on >= 0 ? `Part ${on + 1} of ${chapters.length}, ${chapters[on].label}, screen ${chapters[on].filled} of ${chapters[on].dots}` : `${chapters.length} parts: ${chapters.map((c) => c.label).join(', then ')}`;
  return (
    <div className="ob2-top">
      {onBack ? (
        <button type="button" className="ob2-back" onClick={onBack} aria-label="Back">
          ‹
        </button>
      ) : (
        <span className="ob2-back-space" aria-hidden="true" />
      )}
      <div className={`ob2-chap${still ? ' still' : ''}`} role="img" aria-label={label}>
        {chapters.map((c, i) => (
          <span key={c.label} className="ob2-chap-part">
            {i > 0 && <span className="ob2-chap-sep" aria-hidden="true" />}
            <span className={`ob2-chap-ch ${c.state}`}>
              <b>{c.state === 'done' ? '✓' : i + 1}</b>
              {c.label}
              <span className="ob2-chap-dots">
                {Array.from({ length: c.dots }, (_, k) => (
                  <i key={k} className={k < c.filled ? (c.state === 'on' && k === c.filled - 1 ? 'd c' : 'd') : ''} />
                ))}
              </span>
            </span>
          </span>
        ))}
      </div>
      {dna != null ? (
        <DnaBadge pct={dna} onClick={onDna} hidden={dnaHidden} className="ob2-top-dna" elRef={dnaRef} />
      ) : (
        <span className="ob2-back-space" aria-hidden="true" />
      )}
    </div>
  );
}
