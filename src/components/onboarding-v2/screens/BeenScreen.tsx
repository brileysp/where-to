import { BEEN_REGIONS, BEEN_SUB, BEEN_TITLE } from '@/lib/onboarding/been';

/**
 * "Where have you been?" (owner, 15 Dec 2026, r6-been). Nine region buttons in an even 3 by 3, none double width, and no checkmarks (owner,
 * r4-been: "we don't use checkmarks anywhere so let's not use checkmarks"). In Departures each region is a postage stamp that gets postmarked when
 * tapped, like a ticket's stamp (style 1, his pick); in the classic look it is a tile that lights up. Optional: Continue works with none picked.
 * Nothing is pre-picked (r6-been: "i don't want the home stamp").
 */
export function BeenScreen({ picked, onToggle, onContinue }: { picked: string[]; onToggle: (k: string) => void; onContinue: () => void }) {
  return (
    <>
      <div className="ob2-scr">
        <h2>{BEEN_TITLE}</h2>
        <p className="ob2-sub">{BEEN_SUB}</p>
        <div className="been-grid">
          {BEEN_REGIONS.map((r, i) => {
            const on = picked.includes(r.key);
            return (
              <button
                key={r.key}
                type="button"
                className={`been-tile${on ? ' on' : ''}`}
                style={{ ['--been-tilt' as string]: `${[-3, 2.5, -1, 3, -2, 1.5, 2, -2.5, 1][i]}deg` }}
                aria-pressed={on}
                onClick={() => onToggle(r.key)}
              >
                <span className="been-stamp" aria-hidden="true">
                  <span className="been-emoji">{r.emoji}</span>
                  <span className="been-cancel" />
                </span>
                <span className="been-name">{r.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="ob2-foot">
        <button type="button" className="ob2-btn" onClick={onContinue}>
          {picked.length === 0 ? 'Skip for now' : 'Continue'}
        </button>
      </div>
    </>
  );
}
