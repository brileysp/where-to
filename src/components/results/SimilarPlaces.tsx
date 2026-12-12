'use client';

import { useMemo, useRef, useState } from 'react';
import { MONTH_NAMES, VISIBLE_SLIDERS } from '@/lib/scoring/constants';
import { compareSimilar, priceLine, shortPlaceName, similarPlaceIds, type SimilarItem, myInterestKeys } from '@/lib/scoring/similar-places';
import type { ScoredDestination } from '@/lib/scoring/types';

/**
 * "Similar places in <month>" at the bottom of the About tab (owner, 11 Dec 2026; styling settled on the phone mockups that day): a swipeable
 * carousel of three cards, the next card peeking in. Each card names the place that wins each row, shows interests as icons (tap or hover
 * for the name and both scores), then the price line. Tapping the name opens that place (no button: the owner turned down an arrow, a bottom link and a View button, 11 Dec 2026). Never shown in the results list.
 */
export function SimilarPlaces({
  dest,
  monthIdx,
  places,
  emojiOverrides,
  onOpenPlace,
  weights,
}: {
  dest: ScoredDestination;
  monthIdx: number;
  places: ScoredDestination[];
  emojiOverrides: Record<string, string>;
  onOpenPlace?: (id: string, card?: HTMLElement) => void;
  /** The traveler's weights: cards compare only their own interests, highest first. */
  weights?: Record<string, number>;
}) {
  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const picks = similarPlaceIds(dest.id).map((id) => byId.get(id)).filter((p): p is ScoredDestination => !!p);
  const keys = useMemo(() => VISIBLE_SLIDERS.map((s) => s.key), []);
  const mine = useMemo(() => myInterestKeys(weights ?? {}, keys), [weights, keys]);
  const [active, setActive] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  if (picks.length === 0) return null;

  function onScroll() {
    const t = trackRef.current;
    const first = t?.firstElementChild as HTMLElement | null;
    if (!t || !first) return;
    setActive(Math.round(t.scrollLeft / (first.offsetWidth + 8)));
  }

  return (
    <div className="detail-plain">
      <div className="detail-section-title">Similar places in {MONTH_NAMES[monthIdx]}</div>
      <div className="sim-track" ref={trackRef} onScroll={onScroll}>
        {picks.map((p) => (
          <SimilarCard key={p.id} here={dest} there={p} monthIdx={monthIdx} keys={keys} mine={mine} emojiOverrides={emojiOverrides} onOpen={onOpenPlace ? (card) => onOpenPlace(p.id, card) : undefined} />
        ))}
      </div>
      {picks.length > 1 && (
        <div className="sim-dots" aria-hidden="true">
          {picks.map((p, i) => <i key={p.id} className={i === active ? 'on' : ''} />)}
        </div>
      )}
    </div>
  );
}

function SimilarCard({ here, there, monthIdx, keys, mine, emojiOverrides, onOpen }: {
  here: ScoredDestination;
  there: ScoredDestination;
  monthIdx: number;
  keys: string[];
  mine: string[];
  emojiOverrides: Record<string, string>;
  onOpen?: (card?: HTMLElement) => void;
}) {
  const c = compareSimilar(here, there, monthIdx, keys, mine);
  const [picked, setPicked] = useState<SimilarItem | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const hereShort = shortPlaceName(here.name);
  const thereShort = shortPlaceName(there.name);
  const slider = (k: string) => VISIBLE_SLIDERS.find((s) => s.key === k);
  const icon = (k: string) => emojiOverrides[k] ?? slider(k)?.icon ?? '';
  const label = (k: string) => slider(k)?.label ?? k;
  const sel = picked && [...c.theirs, ...c.ours, ...c.tie].find((x) => x.key === picked.key) ? picked : null;

  const row = (lead: string | null, text: string, items: SimilarItem[]) =>
    items.length > 0 && (
      <div className="sim-row">
        <span>{lead && <b>{lead}</b>}{lead ? ' ' : ''}{text}</span>
        <span className="sim-icons">
          {items.map((x) => (
            <button
              key={x.key}
              type="button"
              className={`sim-chip${sel?.key === x.key ? ' sel' : ''}`}
              title={label(x.key)}
              aria-label={label(x.key)}
              aria-pressed={sel?.key === x.key}
              onClick={() => setPicked(sel?.key === x.key ? null : x)}
            >
              {icon(x.key)}
            </button>
          ))}
        </span>
      </div>
    );
  const price = c.price ? priceLine(c.price, thereShort) : null;

  return (
    <div className="sim-card" ref={cardRef}>
      <button type="button" className="sim-head" onClick={onOpen ? () => onOpen(cardRef.current ?? undefined) : undefined} disabled={!onOpen} aria-label={onOpen ? `Open ${there.name}` : undefined}>
        <span className="sim-head-text">
          <b>
            {there.name}
            {c.offSeason && <span className="sim-off">Off season</span>}
          </b>
          <small>📍 {there.region}</small>
        </span>
      </button>
      {row(thereShort, 'wins for', c.theirs)}
      {row(hereShort, 'wins for', c.ours)}
      {row(null, 'Tie for', c.tie)}
      {mine.length > 0 && c.theirs.length + c.ours.length + c.tie.length === 0 && <div className="sim-row"><span>Similar for your interests</span></div>}
      {price && (
        <div className="sim-row">
          <span>💲 {price.lead && <b>{price.lead}</b>}{price.lead ? ' ' : ''}{price.text}</span>
        </div>
      )}
      {sel && (
        <div className="sim-detail">
          <div className="sim-detail-top">
            <span className="sim-detail-icon">{icon(sel.key)}</span>
            <b>{label(sel.key)}</b>
          </div>
          <small>{sel.there.toFixed(1)} at {thereShort} · {sel.here.toFixed(1)} at {hereShort}</small>
        </div>
      )}
    </div>
  );
}
