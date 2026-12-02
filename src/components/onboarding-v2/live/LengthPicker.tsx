import { TRIP_LENGTHS, type TripLength } from '@/lib/onboarding/trip-length';

/** Number-first tiles for the full screens: a big number and its unit, the chosen one named underneath (owner, 2 Dec 2026, "How long" Option 2). */
const NUM_TILES: Record<TripLength, { num: string; unit: string; name: string }> = {
  wk: { num: '3–4', unit: 'days', name: 'A long weekend' },
  '1w': { num: '1', unit: 'week', name: 'One week' },
  '2w': { num: '2', unit: 'weeks', name: 'Two weeks' },
  '3w': { num: '3+', unit: 'weeks', name: 'Three weeks or more' },
};

/** "How long?": four choices, or none for no preference (tapping the chosen one again clears it). Style `ob2` for the full screens, `lq` for the sheet. */
export function LengthPicker({ value, onChange, variant = 'lq' }: { value: TripLength | null; onChange: (v: TripLength | null) => void; variant?: 'lq' | 'ob2' }) {
  if (variant === 'ob2') {
    return (
      <>
        <div className="ob2-lnum">
          {TRIP_LENGTHS.map((l) => {
            const t = NUM_TILES[l.key];
            return (
              <button key={l.key} type="button" className={`ob2-lnt${value === l.key ? ' on' : ''}`} aria-pressed={value === l.key} aria-label={t.name} onClick={() => onChange(value === l.key ? null : l.key)}>
                <b>{t.num}</b>
                <small>{t.unit}</small>
              </button>
            );
          })}
        </div>
        <p className="ob2-lcap" aria-live="polite">{value ? NUM_TILES[value].name : ' '}</p>
      </>
    );
  }
  return (
    <div className="lq-seg">
      {TRIP_LENGTHS.map((l) => (
        <button key={l.key} type="button" className={`lq-tp${value === l.key ? ' on' : ''}`} aria-pressed={value === l.key} onClick={() => onChange(value === l.key ? null : l.key)}>
          {l.label}
          {l.sub && <small className="lq-tpsub">{l.sub}</small>}
        </button>
      ))}
    </div>
  );
}
