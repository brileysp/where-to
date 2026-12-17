import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { lensChanged } from '@/lib/results/lens';
import type { RankedDestination } from '@/lib/scoring/rank';
import { DestinationCard } from './DestinationCard';
import { prefersReducedMotion } from './useResortDemo';

const RESULTS_PAGE_SIZE = 20;

interface Props {
  ranked: RankedDestination[];
  visibleCount: number;
  onShowMore: () => void;
  highlightedId: string | null;
  cardRefs: React.MutableRefObject<Map<string, HTMLElement>>;
  visited: Record<string, boolean>;
  favorited: Record<string, boolean>;
  onOpenDetail: (destId: string) => void;
  onToggleFavorited: (destId: string) => void;
  onToggleVisited: (destId: string) => void;
  /** Changes exactly when "Hide visited" or "Show wishlist" is toggled —
   * see the forceResort comment below for why this exists. */
  filterKey: string;
  /** False for the brief window right after a fresh list first appears —
   * see ResultsApp's revealStage. Cards mount hidden and rise into place
   * the instant this flips true; a card that mounts after it's already
   * true (e.g. "Show more", or the FIRST render for a returning visitor)
   * just plays the same rise immediately, which reads fine either way. */
  cardsRevealed: boolean;
  /** Something to show between two cards (the onboarding's practice card): rendered after the card at this 1-based position, when that many are shown. */
  inserted?: { after: number; node: React.ReactNode };
}

export { RESULTS_PAGE_SIZE };

// Cards whose rank changed keep the design's "extra bold for a beat" cue on
// their #N and score instead of a separate badge (see .rank-flash in css).
const FLASH_MS = 650;
const TRAVEL_CAP = 600;
// Caps the entrance stagger so a long list doesn't turn into a slow
// cascade — everything past the 9th card rises together with the 9th.
const REVEAL_STAGGER_CAP = 8;
// Trial Departures look: how long the score boards spin before the tickets move, and the gap between one ticket's board locking and
// the next one's, top to bottom.
const DP_SPIN_LEAD = 90;
const DP_LOCK_STAGGER = 35;

interface Layout {
  ids: string[];
  /** Card tops relative to the list, so page scrolling never reads as movement. */
  tops: Map<string, number>;
}

export function ResultsList({
  ranked,
  visibleCount,
  onShowMore,
  highlightedId,
  cardRefs,
  visited,
  favorited,
  onOpenDetail,
  onToggleFavorited,
  onToggleVisited,
  filterKey,
  cardsRevealed,
  inserted,
}: Props) {
  const visible = ranked.slice(0, visibleCount);
  const remaining = ranked.length - visibleCount;

  // Cards that fall out of the rendered window on a re-sort are kept mounted
  // for a moment as "ghosts" so they can drop down the list. Derived while
  // rendering (React's sanctioned prop-change pattern) from the id lists
  // alone — filterKey rides along in the SAME state object (rather than a
  // separately-mutated ref) so the "did it just change" check stays correct
  // even if React invokes this render body more than once for one commit
  // (StrictMode's dev-only double-render): a raw ref write during render
  // isn't idempotent under that, and the very first version of this used
  // one — it flipped back to "unchanged" on the throwaway extra invocation,
  // which is why "Show wishlist" alone (no organic backfill to fall back
  // on) silently stopped animating while "Hide visited" still happened to.
  const idsKey = visible.map(({ d }) => d.id).join('|');
  const [seen, setSeen] = useState({ key: idsKey, entries: visible, filterKey });
  const [ghosts, setGhosts] = useState<{ entry: RankedDestination; rank: number }[]>([]);
  // Once the first rise has played, a ticket that joins the list later comes in by the slide alone: the rise would play again and,
  // in the classic look, fade it in (Departures, owner 17 Dec 2026: "Tickets should never show up as half transparent", P75).
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!cardsRevealed || settled) return;
    const t = setTimeout(() => setSettled(true), 1600);
    return () => clearTimeout(t);
  }, [cardsRevealed, settled]);
  const filterJustChanged = seen.filterKey !== filterKey;
  if (seen.key !== idsKey || filterJustChanged) {
    const nowIds = new Set(visible.map(({ d }) => d.id));
    const prevIds = new Set(seen.entries.map(({ d }) => d.id));
    const leaving = seen.entries.filter(({ d }) => !nowIds.has(d.id));
    const entering = visible.filter(({ d }) => !prevIds.has(d.id));
    const prevShared = seen.entries.filter(({ d }) => nowIds.has(d.id));
    const nowShared = visible.filter(({ d }) => prevIds.has(d.id));
    const reordered = prevShared.some(({ d }, i) => d.id !== nowShared[i].d.id);
    // Entering + leaving together is a re-sort; entering alone is "show
    // more" and leaving alone is a filter — neither should animate, unless
    // a filter toggle just fired (see filterJustChanged above).
    const isResort = reordered || (leaving.length > 0 && entering.length > 0) || filterJustChanged;
    setGhosts(isResort ? leaving.map((entry) => ({ entry, rank: seen.entries.findIndex(({ d }) => d.id === entry.d.id) + 1 })) : []);
    setSeen({ key: idsKey, entries: visible, filterKey });
  }

  const listRef = useRef<HTMLDivElement>(null);
  const ghostEls = useRef<Map<string, HTMLElement>>(new Map());
  const ghostToken = useRef(0);
  const prevLayout = useRef<Layout | null>(null);
  const flipCounter = useRef(0);
  const lastFilterKey = useRef(filterKey);
  /** Every ranked place's score at the last commit, to tell a new lens (interest, month) from a filter (P20). */
  const lastScores = useRef<Map<string, number> | null>(null);

  // Re-sort animation (design "2a"): when the order of cards that stay on
  // screen changes, each one is snapped back to where it was and then slides
  // to its new slot with a slight overshoot; cards travelling farther start a
  // touch later. Runs after every commit so the recorded tops never go stale;
  // a card entering or leaving (show more, filters) is not a re-sort.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const listTop = list.getBoundingClientRect().top;
    const ids = visible.map(({ d }) => d.id);
    const tops = new Map<string, number>();
    ids.forEach((id) => {
      const el = cardRefs.current.get(id);
      if (el) tops.set(id, el.getBoundingClientRect().top - listTop);
    });
    const prev = prevLayout.current;
    prevLayout.current = { ids, tops };
    const nowScores = new Map(ranked.map(({ d, s }) => [d.id, s]));
    const scoresBefore = lastScores.current ?? nowScores;
    lastScores.current = nowScores;
    // The render-phase `filterJustChanged` above is already false by the time
    // this commit's effect runs (React re-renders right after the state
    // update), so a filter that only removes cards ("Show saved") would never
    // animate. Remember the key here instead.
    const filterChanged = lastFilterKey.current !== filterKey;
    lastFilterKey.current = filterKey;
    if (!prev || prefersReducedMotion()) return;

    const nowSet = new Set(ids);
    const prevSet = new Set(prev.ids);
    const prevShared = prev.ids.filter((id) => nowSet.has(id));
    const nowShared = ids.filter((id) => prevSet.has(id));
    const entering = ids.filter((id) => !prevSet.has(id));
    const leaving = prev.ids.filter((id) => !nowSet.has(id));
    if (!prevShared.some((id, i) => id !== nowShared[i]) && !(entering.length > 0 && leaving.length > 0) && !filterChanged) return;
    const listHeight = list.getBoundingClientRect().height;

    const token = String(++flipCounter.current);
    const isDepartures = document.documentElement.getAttribute('data-skin') === 'departures';
    // Trial Departures look (owner, 17 Dec 2026): "Tickets should never show up as half transparent." A ticket coming in or going out
    // slides behind the others at full ink, and one leaving disappears the moment it is hidden behind another ticket (P75). Then, from the
    // mockups (owner, 17 Dec 2026: "sure, let's try ticket animation B"): "tuck under". A ticket leaving tucks under the one just below it and
    // is gone; a newcomer slides out from under the ticket above its slot, like a card pulled from a deck (P78).
    const solid = isDepartures;
    const pitch = (() => {
      const t = ids.map((id) => tops.get(id)).filter((v): v is number => v != null).sort((a, b) => a - b);
      return t.length > 1 ? t[1] - t[0] : 0;
    })();
    const moving: { el: HTMLElement; rankDelta: number }[] = [];
    nowShared.forEach((id) => {
      const el = cardRefs.current.get(id);
      const from = prev.tops.get(id);
      const to = tops.get(id);
      if (!el || from == null || to == null) return;
      // Capped so a card that jumped many places reads as a clear ride, not
      // a blur across the whole page.
      const delta = Math.max(-TRAVEL_CAP, Math.min(TRAVEL_CAP, from - to));
      const rankDelta = prev.ids.indexOf(id) - ids.indexOf(id);
      if (Math.abs(delta) < 0.5 && rankDelta === 0) return;
      if (Math.abs(delta) >= 0.5) {
        el.style.transition = 'none';
        el.style.transform = `translateY(${delta}px)`;
        el.style.zIndex = '5';
      }
      el.dataset.flip = token;
      moving.push({ el, rankDelta });
    });

    // Newcomers ride up from below the list, fading in.
    const arriving: HTMLElement[] = [];
    entering.forEach((id) => {
      const el = cardRefs.current.get(id);
      const to = tops.get(id);
      if (!el || to == null) return;
      const offset = solid ? -Math.round((pitch || 120) * 0.9) : Math.max(160, Math.min(TRAVEL_CAP, listHeight - to + 60));
      el.style.transition = 'none';
      el.style.transform = `translateY(${offset}px)`;
      el.style.opacity = solid ? '1' : '0';
      el.style.zIndex = solid ? '-1' : '5';
      el.dataset.flip = token;
      arriving.push(el);
    });
    // Leavers (ghosts, rendered below) drop down the list and off the page.
    const ghostIds = [...ghostEls.current.keys()];
    ghostIds.forEach((id) => {
      const el = ghostEls.current.get(id);
      const from = prev.tops.get(id);
      if (!el || from == null) return;
      el.style.top = `${from}px`;
      el.style.transition = 'none';
      el.style.transform = 'translateY(0)';
      el.style.opacity = '1';
      el.style.visibility = 'visible';
      if (solid) el.style.zIndex = '-1';
    });

    // Trial Departures look (owner, 13 Dec 2026, second take: "they just spun for way too long"): the score boards only just start
    // flapping and the receipts lift as the tickets set off; each ticket's board locks onto its new score the moment it lands, top
    // to bottom, and its receipt drops back on. The numbers shown are the same ones the normal look shows.
    // Only a new lens spins the boards; Hide visited, Show saved and other filters just move tickets (P20).
    const departures = isDepartures && lensChanged(scoresBefore, nowScores);
    const lead = departures ? DP_SPIN_LEAD : 0;
    let dpLocks: (() => void) | null = null;
    if (departures) {
      const all = ids.map((id) => cardRefs.current.get(id)).filter((el): el is HTMLElement => !!el);
      const leavingTickets = [...ghostEls.current.values()].map((g) => g.querySelector<HTMLElement>('.dp-ticket')).filter((el): el is HTMLElement => !!el);
      [...all, ...leavingTickets].forEach((el) => {
        el.classList.remove('dp-lock');
        el.classList.add('dp-spin');
        el.dataset.spin = token;
        el.style.setProperty('--dp-spin-offset', `${-Math.round(Math.random() * 900)}ms`);
      });
      // The locks are timed from the moment the tickets actually set off (see startMove), not from here: re-ranking the list can keep
      // the page busy for a while, and a board must never lock before its ticket has moved.
      dpLocks = () =>
        all.forEach((el, i) => {
          const rankDelta = moving.find((m) => m.el === el)?.rankDelta ?? 0;
          // When this ticket's ride ends (same delay as the ride itself below), plus a short top-to-bottom stagger.
          const landsAt = 400 + Math.min(Math.abs(rankDelta) * 18, 70) - 120 + Math.min(i, 8) * DP_LOCK_STAGGER;
          setTimeout(() => {
            if (el.dataset.spin !== token) return;
            el.classList.remove('dp-spin');
            el.classList.add('dp-lock');
            setTimeout(() => el.classList.remove('dp-lock'), 300);
          }, landsAt);
        });
    }

    const startMove = () => requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        dpLocks?.();
        arriving.forEach((el) => {
          el.style.transition = solid ? 'transform 340ms cubic-bezier(0.28,1.2,0.4,1) 120ms' : 'transform 450ms cubic-bezier(0.28,1.2,0.4,1) 60ms, opacity 300ms ease 60ms';
          el.style.transform = '';
          el.style.opacity = '1';
        });
        ghostIds.forEach((id) => {
          const el = ghostEls.current.get(id);
          const from = prev.tops.get(id);
          if (!el || from == null) return;
          if (solid) {
            // Tucks under the ticket just below it, then gone.
            const drop = Math.round((pitch || 120) * 0.9);
            el.style.transition = 'transform 300ms cubic-bezier(0.5,0,0.9,0.6)';
            el.style.transform = `translateY(${drop}px)`;
            setTimeout(() => { el.style.visibility = 'hidden'; }, 310);
            return;
          }
          const drop = Math.max(160, Math.min(TRAVEL_CAP, listHeight - from + 60));
          el.style.transition = 'transform 450ms cubic-bezier(0.5,0,0.9,0.6), opacity 450ms ease-in';
          el.style.transform = `translateY(${drop}px)`;
          el.style.opacity = '0';
        });
        moving.forEach(({ el, rankDelta }) => {
          const delay = Math.min(Math.abs(rankDelta) * 18, 70);
          el.style.transition = `transform 400ms cubic-bezier(0.28,1.2,0.4,1) ${delay}ms`;
          el.style.transform = '';
          if (rankDelta !== 0) el.classList.add('rank-flash');
        });
      });
    });
    if (lead) setTimeout(startMove, lead);
    else startMove();
    // Not cancelled by the next render (this effect runs after every one) —
    // instead each card only cleans up if no newer re-sort has claimed it.
    const ghostRun = ++ghostToken.current;
    setTimeout(() => {
      if (ghostToken.current === ghostRun) setGhosts([]);
      arriving.forEach((el) => {
        if (el.dataset.flip !== token) return;
        el.style.transition = '';
        el.style.transform = '';
        el.style.opacity = '';
        el.style.zIndex = '';
        delete el.dataset.flip;
      });
      moving.forEach(({ el }) => {
        if (el.dataset.flip !== token) return;
        el.style.transition = '';
        el.style.zIndex = '';
        el.classList.remove('rank-flash');
        delete el.dataset.flip;
      });
    }, lead + 400 + 70 + FLASH_MS);
  });

  return (
    <>
      <div className={`results-list${settled ? ' settled' : ''}`} ref={listRef}>
        {ghosts.map(({ entry, rank }) => (
          <div
            key={`ghost-${entry.d.id}`}
            className="results-ghost"
            aria-hidden
            ref={(el) => {
              if (el) ghostEls.current.set(entry.d.id, el);
              else ghostEls.current.delete(entry.d.id);
            }}
          >
            <DestinationCard
              dest={entry.d}
              rank={rank}
              score={entry.s}
              highlighted={false}
              visited={!!visited[entry.d.id]}
              favorited={!!favorited[entry.d.id]}
              onOpenDetail={() => {}}
              onToggleFavorited={() => {}}
              onToggleVisited={() => {}}
            />
          </div>
        ))}
        {visible.map(({ d, s }, i) => (
          <Fragment key={d.id}>
          <div
            className={`card-reveal${cardsRevealed ? ' in' : ''}`}
            style={{ '--i': Math.min(i, REVEAL_STAGGER_CAP) } as React.CSSProperties}
          >
            <DestinationCard
              ref={(el) => {
                if (el) cardRefs.current.set(d.id, el);
                else cardRefs.current.delete(d.id);
              }}
              dest={d}
              rank={i + 1}
              score={s}
              highlighted={highlightedId === d.id}
              visited={!!visited[d.id]}
              favorited={!!favorited[d.id]}
              onOpenDetail={() => onOpenDetail(d.id)}
              onToggleFavorited={() => onToggleFavorited(d.id)}
              onToggleVisited={() => onToggleVisited(d.id)}
            />
          </div>
          {inserted && inserted.after === i + 1 ? inserted.node : null}
          </Fragment>
        ))}
      </div>
      {remaining > 0 && (
        <button type="button" className="btn-secondary results-show-more" style={{ marginTop: 16 }} onClick={onShowMore}>
          Show {Math.min(remaining, RESULTS_PAGE_SIZE)} more ({remaining} left)
        </button>
      )}
    </>
  );
}
