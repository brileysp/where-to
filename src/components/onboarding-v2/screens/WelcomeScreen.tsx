import { useEffect, useRef, useState, type ReactNode } from 'react';
import { COMPANIONS } from '@/lib/onboarding/care';
import { MONTH_NAMES } from '@/lib/scoring/constants';
import { WhoCard } from '../WhoCard';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The returning traveler's two questions (spec 4.12): when, and who’s coming. Everything else comes from the saved Travel DNA. */
export function WelcomeScreen({ name, tags, groups, month, who, ages, lastTime, onUseLast, onMonth, onWho, onAge, onContinue, onEdit, dnaSheet, onCloseDna }: { name: string | null; tags: string[]; groups: { interests: string[]; other: string[] }; onEdit: (focus: 'all' | 'ints') => void; dnaSheet?: ReactNode | null; onCloseDna?: () => void; month: number | null; who: string[]; ages: string[]; lastTime: { month: number | null; who: string[] } | null; onUseLast: () => void; onMonth: (m: number) => void; onWho: (k: string) => void; onAge: (option: string) => void; onContinue: () => void }) {
  // The month row scrolls sideways, so the chosen month is brought into view (it may be Sep or Oct).
  const row = useRef<HTMLDivElement>(null);
  const [all, setAll] = useState(false);
  useEffect(() => {
    const el = row.current;
    const on = el?.querySelector<HTMLElement>('.on');
    if (el && on) el.scrollLeft = on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2;
  }, [month]);
  const lastText = lastTime && lastTime.month != null ? `${MONTH_NAMES[lastTime.month]} · ${lastTime.who.length ? lastTime.who.map((k) => COMPANIONS.find((c) => c.key === k)?.label ?? k).join(', ') : 'Anyone'}` : null;
  return (
    <>
      <div className="ob2-scr">
        <div className="ob2-brand">Where To?</div>
        <h2>{name ? `Welcome back, ${name}. Planning something?` : 'Welcome back. Planning something?'}</h2>
        <div className="ob2-dna">
          <div className="ob2-wb-head">
            <div className="ob2-lbl" style={{ margin: 0 }}>Starting from your Travel DNA</div>
            {all && <EditPencil label="Edit your Travel DNA" onClick={() => onEdit('all')} />}
          </div>
          {/* Owner, 16 Dec 2026 (P63): the old reassurance line is gone; a way to show everything instead, and in that view an edit pencil
              for the whole Travel DNA and one for the interests. */}
          {all ? (
            <>
              <div className="ob2-wb-grp">
                <div className="ob2-wb-head">
                  <h4>Interests</h4>
                  <EditPencil label="Edit your interests" onClick={() => onEdit('ints')} />
                </div>
                <div className="ob2-why">
                  {groups.interests.length ? groups.interests.map((t) => <span key={t} className="b">{t}</span>) : <span className="ob2-fine">None picked yet</span>}
                </div>
              </div>
              {groups.other.length > 0 && (
                <div className="ob2-wb-grp">
                  <h4>Preferences</h4>
                  <div className="ob2-why">
                    {groups.other.map((t) => <span key={t} className="b">{t}</span>)}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="ob2-why">
              {tags.map((t) => (
                <span key={t} className="b">{t}</span>
              ))}
            </div>
          )}
          <button type="button" className="ob2-wb-more" aria-expanded={all} onClick={() => setAll((a) => !a)}>
            {all ? 'Show less ▴' : 'Show all ▾'}
          </button>
        </div>
        {lastText && (
          <button type="button" className="ob2-last" onClick={onUseLast}>
            <span aria-hidden="true">↺</span>
            <span className="tx">
              <b>Same as last time?</b>
              <small>{lastText}</small>
            </span>
            <b className="use">Use ›</b>
          </button>
        )}
        <div className="ob2-card2">
          <h3>When?</h3>
          <div className="ob2-otp ob2-mrow" ref={row}>
            {MONTHS.map((m, j) => (
              <button key={m} type="button" className={`ob2-opill ${month === j ? 'on' : ''}`} aria-pressed={month === j} onClick={() => onMonth(j)}>
                {m}
              </button>
            ))}
          </div>
        </div>
        <WhoCard title="Who’s going this time?" sub="Select all that apply." who={who} onToggle={onWho} ages={ages} onAge={onAge} />
      </div>
      <div className="ob2-foot">
        <button type="button" className="ob2-btn" onClick={onContinue}>
          Show my shortlist
        </button>
      </div>
      {dnaSheet && (
        <div className="ob2-sbg" onClick={(e) => e.target === e.currentTarget && onCloseDna?.()}>
          <div className="ob2-sheet lq-dnasheet" role="dialog" aria-modal="true" aria-label="Your Travel DNA">
            {dnaSheet}
          </div>
        </div>
      )}
    </>
  );
}

function EditPencil({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="ob2-wb-edit" aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11.2 2.3l2.5 2.5L5.4 13.1 2.3 13.7l.6-3.1z" />
        <path d="M9.6 3.9l2.5 2.5" />
      </svg>
    </button>
  );
}
