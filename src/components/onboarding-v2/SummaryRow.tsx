import type { ReactNode } from 'react';

/**
 * One quiet setting: its name, its current value ("Any" until something is chosen), and a chevron. It opens right under itself. Same pattern as the trip settings.
 * While open, the value is not repeated in the header (the choices underneath already show it); while closed, `short` (e.g. "3 of 4") stands in for a long value,
 * on one line, so the title never wraps (owner, 30 Nov 2026).
 */
export function SummaryRow({ title, value, short, set, open, onToggle, children }: { title: string; value: string; short?: string; set: boolean; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <div className={`ob2-sr${open ? ' open' : ''}`}>
      <button type="button" className="srh" aria-expanded={open} aria-label={`${title}: ${value}`} onClick={onToggle}>
        <b>{title}</b>
        {!open && <span className={`sv${set ? ' set' : ''}`}>{short ?? value}</span>}
        <i aria-hidden="true">{open ? '⌃' : '›'}</i>
      </button>
      {open && <div className="srb">{children}</div>}
    </div>
  );
}
