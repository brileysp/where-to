import { ALL_PLACE_TYPES, PLACE_TYPES, togglePlaceType } from '@/lib/onboarding/place-types';

/** "What kind of place?": every type is on to start; tapping one leaves it out. At least one stays on. */
export function PlaceTypePicker({ on, onChange }: { on: readonly string[]; onChange: (next: string[]) => void }) {
  const all = on.length === ALL_PLACE_TYPES.length;
  return (
    <div className="ob2-otp">
      {/* All comes first, as in the Regions list (owner, 17 Dec 2026: "ok"), and is always there, lit while everything is on, so the buttons
          never jump (owner, 18 Dec 2026: "the regions buttons include all (always?) but the “what kinds of places” only include all when you
          have not selected all. i like the options that keeps the buttons from jumping around"). P110. */}
      <button type="button" className={`ob2-opill soft ob2-all${all ? ' on' : ''}`} aria-pressed={all} onClick={() => onChange([...ALL_PLACE_TYPES])}>
        All
      </button>
      {PLACE_TYPES.map((t) => {
        const isOn = on.includes(t.key);
        return (
          <button key={t.key} type="button" className={`ob2-opill soft ${isOn ? 'on' : ''}`} aria-pressed={isOn} onClick={() => onChange(togglePlaceType(on, t.key))}>
            <span aria-hidden="true">{t.icon}</span> {t.label}
          </button>
        );
      })}
    </div>
  );
}
