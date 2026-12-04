'use client';
import { useState } from 'react';
import { groupHidden, hiddenLineText } from '@/lib/onboarding/hidden-why';

/**
 * Every place this trip's picks hide (part of the world, kind of place, longest flight, firm needs), as one line that opens the list with the
 * reasons, places grouped under each. Nothing when none are hidden.
 */
export function HiddenPlaces({ items }: { items: Array<{ id: string; name: string; why: string }> }) {
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  return (
    <div className="hidden-places">
      <button type="button" className="hidden-places-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? '▾' : '▸'} {hiddenLineText(items.length)}
      </button>
      {open && (
        <ul>
          {groupHidden(items).map((g) => (
            <li key={g.why}>
              <b>{g.why}</b> ({g.names.length}): {g.names.join(', ')}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
