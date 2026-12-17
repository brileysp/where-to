import { useEffect, useRef, useState, type ReactNode } from 'react';
import { COMPANIONS } from '@/lib/onboarding/care';
import { MONTH_NAMES } from '@/lib/scoring/constants';
import { WhoCard } from '../WhoCard';
import { useSkin } from '@/lib/skin';
import { welcomeSummary, type dnaWelcome } from '@/lib/onboarding/dna-rows';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The returning traveler's two questions (spec 4.12): when, and who’s coming. Everything else comes from the saved Travel DNA. */
export function WelcomeScreen({ name, tags, groups, dna, month, who, ages, lastTime, onUseLast, onMonth, onWho, onAge, onContinue, onEdit, dnaSheet, onCloseDna }: { name: string | null; tags: string[]; groups: { interests: string[]; other: string[] }; dna?: ReturnType<typeof dnaWelcome>; onEdit: (focus: 'all' | 'ints') => void; dnaSheet?: ReactNode | null; onCloseDna?: () => void; month: number | null; who: string[]; ages: string[]; lastTime: { month: number | null; who: string[] } | null; onUseLast: () => void; onMonth: (m: number) => void; onWho: (k: string) => void; onAge: (option: string) => void; onContinue: () => void }) {
  // The month row scrolls sideways, so the chosen month is brought into view (it may be Sep or Oct).
  const row = useRef<HTMLDivElement>(null);
  const [all, setAll] = useState(false);
  const departures = useSkin() === 'departures';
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
        {departures && dna ? (
          <WelcomeDna dna={dna} open={all} onToggle={() => setAll((a) => !a)} onEdit={onEdit} />
        ) : (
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
        )}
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

/**
 * The Travel DNA box as in the welcome-back mockup (owner, 17 Dec 2026, P97): Interests first (one row of icons, Top ones ringed and first,
 * one line naming them and counting the rest, "See all interests" opening one row per interest with a TOP tag and its picks), then a thin
 * rule and Travel style as whole pills. The mockup's reassurance line under them is left out (his words). The P63 edit pencils stay in the open view.
 */
function WelcomeDna({ dna, open, onToggle, onEdit }: { dna: ReturnType<typeof dnaWelcome>; open: boolean; onToggle: () => void; onEdit: (focus: 'all' | 'ints') => void }) {
  const sum = welcomeSummary(dna.interests);
  return (
    <section className={`ob2-dna wb2${open ? ' open' : ''}`} aria-label="Your Travel DNA">
      <div className="ob2-wb-head">
        <div className="ob2-lbl" style={{ margin: 0 }}>Starting from your Travel DNA</div>
        {open && <EditPencil label="Edit your Travel DNA" onClick={() => onEdit('all')} />}
      </div>
      <div className="ob2-wb-head">
        <p className="wb2-sub">Interests</p>
        {open && <EditPencil label="Edit your interests" onClick={() => onEdit('ints')} />}
      </div>
      {dna.interests.length ? (
        <>
          <div className="wb2-ems" aria-hidden="true">
            {dna.interests.map((x) => <span key={x.key} className={`wb2-em${x.top ? ' top' : ''}`}>{x.icon}</span>)}
          </div>
          <p className="wb2-sum"><b>{sum.named}</b>{sum.more > 0 ? ` + ${sum.more} more` : ''}</p>
          {open && (
            <div className="wb2-det" id="wb2-det">
              {dna.interests.map((x) => (
                <div key={x.key} className="wb2-dr">
                  <span className="e" aria-hidden="true">{x.icon}</span>
                  <b>{x.label}{x.top && <i>Top</i>}</b>
                  {x.picks.length > 0 && <small>{x.picks.join(', ')}</small>}
                </div>
              ))}
            </div>
          )}
          <button type="button" className="wb2-more" aria-expanded={open} aria-controls="wb2-det" onClick={onToggle}>
            <span>{open ? 'Hide' : 'See'} all interests</span>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </>
      ) : (
        <p className="wb2-sum">None picked yet</p>
      )}
      {dna.style.length > 0 && (
        <>
          <hr className="wb2-hr" />
          <p className="wb2-sub">Travel style</p>
          <div className="wb2-sty">{dna.style.map((t) => {
            // A leading icon gets its own box so the pill's gap sits between it and the words, as in the mockup.
            const m = /^(\P{L}+?)\s(.+)$/u.exec(t);
            return m ? <span key={t} className="wb2-sc"><span aria-hidden="true">{m[1]}</span>{m[2]}</span> : <span key={t} className="wb2-sc">{t}</span>;
          })}</div>
        </>
      )}
    </section>
  );
}
