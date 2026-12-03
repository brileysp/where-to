import type { ChapterMark } from '@/lib/onboarding/path';

/**
 * The row at the top of every screen: an optional back arrow and the step marker. The marker replaced the thin progress bar, which read like a page
 * loading and looked like the DNA bar (owner, 2 Dec 2026, compact Option A): the two parts from the intro page, "1 You" and "2 This trip", in the
 * same row as the back arrow so it takes no extra height. Orange is the part you are in, a green tick a finished part, the dots the screens inside.
 */
export function TopBar({ onBack, chapters }: { onBack?: () => void; chapters: ChapterMark[] }) {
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
      <div className="ob2-chap" role="img" aria-label={label}>
        {chapters.map((c, i) => (
          <span key={c.label} className="ob2-chap-part">
            {i > 0 && <span className="ob2-chap-sep" aria-hidden="true" />}
            <span className={`ob2-chap-ch ${c.state}`}>
              <b>{c.state === 'done' ? '✓' : i + 1}</b>
              {c.label}
              <span className="ob2-chap-dots">
                {Array.from({ length: c.dots }, (_, k) => (
                  <i key={k} className={k < c.filled ? 'd' : ''} />
                ))}
              </span>
            </span>
          </span>
        ))}
      </div>
      <span className="ob2-back-space" aria-hidden="true" />
    </div>
  );
}
