import { useEffect, useState, type ReactNode } from 'react';

/**
 * One quiet setting: its name, its current value ("Any" until something is chosen), and a chevron. It opens right under itself. Same pattern as the trip settings.
 * While open, the value is not repeated in the header (the choices underneath already show it); while closed, `short` (e.g. "3 of 4") stands in for a long value,
 * on one line, so the title never wraps (owner, 30 Nov 2026).
 */
export function SummaryRow({ title, value, short, set, open, onToggle, children, info }: { title: string; value: string; short?: string; set: boolean; open: boolean; onToggle: () => void; children: ReactNode; /** A small "i" right after the title, from InfoTip (P109). */ info?: ReactNode }) {
  if (info) {
    // The header splits in two around the "i": the title and the rest both open and close the row, and the "i" sits fixed beside the title
    // (owner, 18 Dec 2026: "the tooltip i looks huge and ugly, and it looks janky that it moves as i tap “cold” ... put the i next to the
    // climate header?"). P109.
    return (
      <div className={`ob2-sr has-info${open ? ' open' : ''}`}>
        <div className="srh srh-split">
          <button type="button" className="srh-t" aria-expanded={open} aria-label={`${title}: ${value}`} onClick={onToggle}>
            <b>{title}</b>
          </button>
          {info}
          <button type="button" className="srh-v" tabIndex={-1} aria-hidden="true" onClick={onToggle}>
            {!open && <span className={`sv${set ? ' set' : ''}`}>{short ?? value}</span>}
            <i>{open ? '⌃' : '›'}</i>
          </button>
        </div>
        {open && <div className="srb">{children}</div>}
      </div>
    );
  }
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

/**
 * A small "i" that opens a short explanation over the page, under the row's header, so nothing below it moves; a tap anywhere closes it.
 * How apps do it: a fixed info mark beside the heading, opening a popover (P109).
 */
export function InfoTip({ label, text }: { label: string; text: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!show) return;
    const close = () => setShow(false);
    const t = setTimeout(() => document.addEventListener('click', close), 0);
    return () => { clearTimeout(t); document.removeEventListener('click', close); };
  }, [show]);
  return (
    <>
      <button type="button" className={`ob2-info${show ? ' on' : ''}`} aria-expanded={show} aria-label={label} onClick={() => setShow((v) => !v)}>
        i
      </button>
      {show && <div className="ob2-info-pop" role="note">{text}</div>}
    </>
  );
}
