import { useState } from 'react';
import { VIBES } from '@/lib/onboarding/vibes';

/** The note shown when a fifth photo is tapped (owner, 5 Dec 2026: a fifth tap did nothing and said nothing). */
export const fullNote = (max: number) => `You can pick up to ${max}. Tap one you picked to swap it.`;

/** "Which of these feels like you?" (spec 4.7): photo picks, for people who did not choose interests. */
export function VibesScreen({ picked, max, onToggle, onContinue }: { picked: string[]; max: number; onToggle: (k: string) => void; onContinue: () => void }) {
  const full = picked.length >= max;
  const [tried, setTried] = useState(false);
  // Shown after a fifth tap; un-picking one hides it again.
  const tap = (k: string) => { setTried(full && !picked.includes(k)); onToggle(k); };
  return (
    <>
      <div className="ob2-scr">
        <h2>Which of these feels like you?</h2>
        <p className="ob2-sub">Pick up to {max} that sound like you.</p>
        <p className="ob2-sub ob2-full-note" role="status" aria-live="polite">{tried && full ? fullNote(max) : ''}</p>
        <div className="ob2-grid2">
          {VIBES.map((v) => (
            <button key={v.key} type="button" className={`ob2-vt ${picked.includes(v.key) ? 'on' : ''}${full && !picked.includes(v.key) ? ' full' : ''}`} style={{ background: v.gradient }} aria-pressed={picked.includes(v.key)} aria-disabled={full && !picked.includes(v.key)} onClick={() => tap(v.key)}>
              <span className="tick" aria-hidden="true">✓</span>
              <span className="big" aria-hidden="true">{v.emoji}</span>
              <b>{v.label}</b>
            </button>
          ))}
        </div>
      </div>
      <div className="ob2-foot">
        {/* No skip link (owner, 2 Dec 2026: "it's easy enough to pick a photo or 2"); Continue waits for one. */}
        <button type="button" className="ob2-btn" disabled={picked.length === 0} onClick={onContinue}>
          {picked.length === 0 ? 'Pick at least one' : 'Continue'}
        </button>
      </div>
    </>
  );
}
