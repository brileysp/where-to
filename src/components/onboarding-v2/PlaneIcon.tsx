/**
 * The airport sign's plane (owner, 16 Dec 2026: "When someone picks an airport, use an airplane symbol instead of a red pin symbol, try to stick
 * close to the universal airport symbol seen in booking sites, car rental pickup etc."): a plain plane seen from above, nose up and to the right,
 * drawn in the text colour so it reads as a sign, not a sticker.
 */
export function PlaneIcon({ size = 16 }: { size?: number }) {
  return (
    <svg className="ob2-plane" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        transform="rotate(45 12 12)"
        d="M21 16v-2l-8-5V3.5C13 2.67 12.33 2 11.5 2S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"
      />
    </svg>
  );
}
