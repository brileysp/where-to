import { matchLabel } from '@/lib/scoring/rank';

/**
 * Trial Departures look: a number on split-flap tiles (the same number the normal look shows, nothing added).
 * The digits take the score's quality colour, as the normal look's number does (owner, 15 Dec 2026, on the mockup: "yes, A").
 * Each tile is keyed on its character, so a changed digit mounts afresh and flips once (motion only when allowed; see departures.css).
 */
export function DpFlaps({ value, size }: { value: number; size?: 'lg' }) {
  const text = value.toFixed(1);
  return (
    <span className={`dp-flaps dp-flaps--${matchLabel(value).cls}${size ? ` dp-flaps--${size}` : ''}`} aria-label={`Score ${text}`}>
      {text.split('').map((c, i) => (
        <span key={`${i}-${c}`} className={`dp-flap${c === '.' ? ' dp-flap--dot' : ''}`} aria-hidden>
          {c === '.' ? '' : c}
        </span>
      ))}
    </span>
  );
}
