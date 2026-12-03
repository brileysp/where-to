import { VIBES } from '@/lib/onboarding/vibes';

/** "Which of these feels like you?" (spec 4.7): photo picks, for people who did not choose interests. */
export function VibesScreen({ picked, max, onToggle, onContinue }: { picked: string[]; max: number; onToggle: (k: string) => void; onContinue: () => void }) {
  const full = picked.length >= max;
  return (
    <>
      <div className="ob2-scr">
        <h2>Which of these feels like you?</h2>
        <p className="ob2-sub">Pick up to {max} that sound like you.</p>
        <div className="ob2-grid2">
          {VIBES.map((v) => (
            <button key={v.key} type="button" className={`ob2-vt ${picked.includes(v.key) ? 'on' : ''}${full && !picked.includes(v.key) ? ' full' : ''}`} style={{ background: v.gradient }} aria-pressed={picked.includes(v.key)} aria-disabled={full && !picked.includes(v.key)} onClick={() => onToggle(v.key)}>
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
