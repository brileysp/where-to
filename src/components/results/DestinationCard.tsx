import { prefetchPlaceDetail } from './usePlaceDetail';
import { forwardRef, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { matchLabel } from '@/lib/scoring/rank';
import type { ScoredDestination } from '@/lib/scoring/types';
import { StampBadge } from './StampBadge';
import { BookmarkIcon } from './BookmarkIcon';
import { CheckIcon } from './CheckIcon';
import { useSkin } from '@/lib/skin';

// How long the "Visited" chip's checkmark shows green before the chips
// collapse and the real stamp takes over — long enough to read as a
// confirmation, short enough not to feel like a delay.
const CONFIRM_MS = 260;

interface Props {
  dest: ScoredDestination;
  rank: number;
  score: number;
  highlighted: boolean;
  visited: boolean;
  favorited: boolean;
  onOpenDetail: () => void;
  onToggleFavorited: () => void;
  onToggleVisited: () => void;
}


// Small stable (not random-per-render) per-destination nudge for where the
// stamp lands within its zone — real stamps don't land in an identical
// spot every time. Range is deliberately conservative (top always
// negative-but-small, left within the zone's own width) so the stamp
// stays inside the card on every destination and only ever grazes the
// tail of a long name, never covers it.
function stampOffset(destinationId: string): { top: number; left: number } {
  let h = 0;
  for (let i = 0; i < destinationId.length; i++) h = (h * 31 + destinationId.charCodeAt(i)) | 0;
  h = Math.abs(h);
  return {
    top: -4 - (h % 19), // -4..-22
    left: -6 + ((h >> 5) % 17), // -6..10
  };
}

/**
 * A compact, fully-clickable card — nothing here besides rank/name/score
 * on one line and emoji/region/stamp/bookmark on the next. Everything
 * that used to live inline (year strip, badges, monthly blurb, interest
 * breakdown) lives one tap away in DestinationDetailSheet, reached by
 * clicking anywhere on the card. Rank, name, and score share one line so
 * the name gets the full card width up to wherever the score sits,
 * rather than losing space to a fixed-width meta cluster — rank is kept
 * small and gray precisely so it doesn't compete with the name or score
 * for attention despite sharing their line.
 *
 * The bookmark button doesn't toggle anything itself — tapping it opens
 * two chips (Visited / Save) in its place; picking one acts and closes
 * them again, landing back on the stamp+bookmark view. `open` is local,
 * transient UI state, not app state, so it isn't lifted to the parent.
 */
export const DestinationCard = forwardRef<HTMLElement, Props>(function DestinationCard(
  { dest, rank, score, highlighted, visited, favorited, onOpenDetail, onToggleFavorited, onToggleVisited },
  ref,
) {
  const skin = useSkin();
  const match = matchLabel(score);
  const offset = stampOffset(dest.id);
  const [open, setOpen] = useState(false);
  const [justStamped, setJustStamped] = useState(false);

  // The fade only means something when the region pill has actually lost
  // width — measured directly rather than assumed, so a card with a short
  // region name (plenty of room to spare) never gets its trailing edge
  // faded out for no reason. This has to be measured on .card-region
  // itself, not the .card-bottom-left wrapper around it: .card-region
  // clips its own overflow (it needs overflow:hidden for its own
  // now-decorative text-overflow:ellipsis, which never actually fires
  // since ellipsis is a no-op on a flex container), so whatever it clips
  // never shows up as its *parent's* scrollWidth — the wrapper always
  // measures as non-overflowing even when the region text inside it is
  // being cut off mid-word.
  //
  // Watched continuously via ResizeObserver rather than only on `open`
  // change: a long region name can already be too tight for its space on
  // a narrow screen even with the chips closed (the bookmark button alone
  // takes the room), so the fade needs to catch that case too, not just
  // the extra squeeze from the Visited/Save chips opening.
  const bottomLeftRef = useRef<HTMLDivElement>(null);
  const regionRef = useRef<HTMLSpanElement>(null);
  const [squeezed, setSqueezed] = useState(false);
  useLayoutEffect(() => {
    const el = regionRef.current;
    if (!el) return;
    const measure = () => setSqueezed(el.scrollWidth > el.clientWidth + 1);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  function handleMarkVisited(e: React.MouseEvent) {
    e.stopPropagation();
    if (visited) {
      onToggleVisited();
      setOpen(false);
      return;
    }
    // Toggle right away so the chip's own checkmark turns green immediately
    // (via the .active class), then hold the chips open a beat longer so
    // that color change is actually visible before they collapse and the
    // real stamp takes over.
    onToggleVisited();
    setTimeout(() => {
      setJustStamped(true);
      setOpen(false);
      setTimeout(() => setJustStamped(false), 400);
    }, CONFIRM_MS);
  }

  function handleSave(e: React.MouseEvent) {
    e.stopPropagation();
    onToggleFavorited();
    setOpen(false);
  }

  const chips = open ? (
    <>
      {/* Covers the whole viewport so any tap other than the two
          chips below — elsewhere on this card, another card,
          anywhere — just dismisses instead of opening the detail
          sheet underneath. Same scrim pattern as the month dropdown. */}
      <div
        className="month-menu-scrim"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(false);
        }}
      />
      <div className="card-action-chips" onClick={(e) => e.stopPropagation()}>
        <button type="button" className={`card-chip card-chip-visited${visited ? ' active' : ''}`} onClick={handleMarkVisited}>
          <CheckIcon /> Visited
        </button>
        <button type="button" className={`card-chip card-chip-save${favorited ? ' active' : ''}`} onClick={handleSave}>
          <BookmarkIcon filled={favorited} /> Save
        </button>
      </div>
    </>
  ) : null;

  if (skin === 'departures') {
    const rankText = String(rank).padStart(2, '0');
    const scoreText = score.toFixed(1);
    return (
      <article
        ref={ref}
        className={`card card-row dp-ticket${highlighted ? ' card-search-highlight' : ''}`}
        data-dest-id={dest.id}
        onClick={onOpenDetail}
        onPointerDown={() => prefetchPlaceDetail(dest.id)}
        role="button"
        tabIndex={0}
      >
        {/* Option D (owner, 15 Dec 2026, r5-numbers: "we print both the score and the rank on the ticket"; laid out over rounds 7-13):
            the rank is printed top-left, "No." on its own row; the place name's own line sits on the ticket's middle line, the region
            hangs below it, all on one left edge. */}
        <div className="dp-ticket__main">
          <span className="dp-ticket__rank card-rank" aria-label={`Number ${rank}`}>
            <span className="dp-ticket__label" aria-hidden>No.</span>
            <b className="dp-ticket__num" aria-hidden>{rankText}</b>
          </span>
          <div className="dp-ticket__text">
            <div className="dp-ticket__name">{dest.name}</div>
            <div className="dp-ticket__meta">
              <span className="dp-ticket__region">{dest.region}</span>
            </div>
          </div>
        </div>
        <div className="dp-ticket__stub">
          {/* "SCORE" is printed level with "No.", the number the same size as the rank. */}
          <div className="dp-score card-score" aria-label={`Score ${scoreText}`}>
            <span className="dp-ticket__label" aria-hidden>Score</span>
            <span className={`dp-ticket__score score-${match.cls}`} aria-hidden>{scoreText}</span>
          </div>
          {/* Every ticket carries the place's postage stamp; tapping it postmarks it (been here) or takes the postmark off. Each place's
              stamp and postmark sit a little differently, as if stuck on and franked by hand (owner, 16 Dec 2026, rounds 12-13). */}
          <span className="dp-ticket__stampwrap" style={handStampStyle(dest.id)}>
            <button
              type="button"
              className={`dp-pstamp-btn${visited ? ' in' : ''}${justStamped ? ' thump' : ''}`}
              aria-pressed={visited}
              aria-label={visited ? `${dest.name}: you've been here. Tap to unmark` : `Mark ${dest.name} visited`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleVisited();
                if (!visited) {
                  setJustStamped(true);
                  setTimeout(() => setJustStamped(false), 400);
                }
              }}
            >
              <span className="dp-pstamp" aria-hidden>{dest.emoji}</span>
              <span className="dp-pstamp-cancel" aria-hidden />
            </button>
          </span>
          <button
            type="button"
            className="dp-save"
            aria-label={favorited ? `Saved ${dest.name}. Tap to unsave` : `Save ${dest.name}`}
            aria-pressed={favorited}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorited();
            }}
          >
            <BookmarkIcon filled={favorited} />
          </button>
        </div>
      </article>
    );
  }

  return (
    <article
      ref={ref}
      className={`card card-row${highlighted ? ' card-search-highlight' : ''}`}
      data-dest-id={dest.id}
      onClick={onOpenDetail}
      onPointerDown={() => prefetchPlaceDetail(dest.id)}
      role="button"
      tabIndex={0}
    >
      <div className="card-top-row">
        <span className="card-rank">#{rank}</span>
        <div className="card-name">{dest.name}</div>
        <div className={`card-score score-${match.cls}`}>{score.toFixed(1)}</div>
      </div>
      <div className="card-bottom-row">
        <div ref={bottomLeftRef} className={`card-bottom-left${squeezed ? ' card-bottom-left-covered' : ''}`}>
          <span className="card-row-emoji">{dest.emoji}</span>
          <span ref={regionRef} className="card-region">{dest.region}</span>
        </div>
        <div className="card-bottom-right">
          {open ? (
            chips
          ) : (
            <>
              <div className="card-stamp-zone">
                {visited && (
                  <div className="card-stamp-slot" style={{ top: offset.top, left: offset.left }}>
                    <StampBadge destinationId={dest.id} size={34} popping={justStamped} />
                  </div>
                )}
              </div>
              <button
                type="button"
                className="card-bookmark-btn"
                aria-label={favorited ? 'Saved — tap to change' : 'Save or mark visited'}
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(true);
                }}
              >
                <BookmarkIcon filled={favorited} />
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
});

/** Small well-mixed hash of a place id, so each place's hand placement is fixed (the same every time the list opens). */
function mix(id: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
}

/** A value between lo and hi, fixed per place. */
function pick(id: string, salt: number, lo: number, hi: number): number {
  return lo + (mix(id, salt) % 1000) / 999 * (hi - lo);
}

/**
 * Trial Departures look: where this place's postage stamp is stuck on the stub and how its postmark landed, fixed per place
 * (owner, 16 Dec 2026, round 12: "make it look like real stamps added imperfectly by a human"; round 13: half the left-right wander).
 * Left-right stays within 5.5px around 4px left of the stub's edge; a few px higher or lower; about one stamp in four straight.
 * The postmark lands at its own angle, size, spot and ink strength, never blurred: a hand stamp smudges, it doesn't blur (owner, 16 Dec 2026:
 * "stamps do not get blurry. They get smudged ... extra thick edges on one side vs the other due to the way someone stamped it. Also, the
 * orientation and placement for the sent stamps should all be slightly different"). The smudge is a crisp second strike of the same mark,
 * pushed 0.5-1.2 px towards the side the stamp was rocked onto, so that side's edges print thick.
 */
export function handStampStyle(id: string): CSSProperties {
  const straight = mix(id, 5) % 4 === 0;
  const r = (n: number) => Math.round(n * 10) / 10;
  const heavy = (pick(id, 10, 0, 360) * Math.PI) / 180;
  const push = pick(id, 11, 0.5, 1.2);
  return {
    '--dp-st-x': `${r(pick(id, 1, -7, -1.5))}px`,
    '--dp-st-y': `${r(pick(id, 2, 2, 8))}px`,
    '--dp-st-r': `${straight ? 0 : r(pick(id, 3, -4, 3))}deg`,
    '--dp-pm-r': `${r(pick(id, 4, -30, 8))}deg`,
    '--dp-pm-ink': `${Math.round(pick(id, 6, 0.62, 0.9) * 100) / 100}`,
    '--dp-pm-x': `${r(pick(id, 8, -13, -3))}px`,
    '--dp-pm-y': `${r(pick(id, 9, -2, 8))}px`,
    '--dp-pm-s': `${Math.round(pick(id, 7, 0.9, 1.1) * 100) / 100}`,
    '--dp-pm-sx': `${r(Math.cos(heavy) * push)}px`,
    '--dp-pm-sy': `${r(Math.sin(heavy) * push)}px`,
  } as CSSProperties;
}
