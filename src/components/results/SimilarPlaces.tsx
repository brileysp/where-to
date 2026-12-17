'use client';

import { useMemo, useRef, useState } from 'react';
import { MONTH_NAMES, VISIBLE_SLIDERS } from '@/lib/scoring/constants';
import { compareSimilar, pricierSide, similarPlaceIds, type SimilarItem, myInterestKeys, DEFAULT_SIMILAR_TIE_GAP } from '@/lib/scoring/similar-places';
import type { ScoredDestination } from '@/lib/scoring/types';
import { isVisibleForWeights } from '@/lib/scoring/gating';
import { StampBadge } from './StampBadge';

/**
 * "Similar places in <month>" at the bottom of the About tab (owner, 11 Dec 2026): a swipeable carousel of three cards, the next card
 * peeking in. Each card (owner, 12 Dec 2026 mockups) gives the other place's name, 📍 line and "Wins for" icons, then this place's, then
 * "About even". Icons can be tapped for the name and both scores. Only the place that costs more gets a price tag; Off season sits in the
 * other place's section. Tapping the other place's name opens it (no button: the owner turned down an arrow, a bottom link and a View
 * button, 11 Dec 2026). Never shown in the results list.
 */
export function SimilarPlaces({
  dest,
  monthIdx,
  places,
  emojiOverrides,
  onOpenPlace,
  weights,
  tieGap = DEFAULT_SIMILAR_TIE_GAP,
  visitedIds,
}: {
  dest: ScoredDestination;
  monthIdx: number;
  places: ScoredDestination[];
  emojiOverrides: Record<string, string>;
  onOpenPlace?: (id: string, card?: HTMLElement) => void;
  /** The traveler's weights: cards compare only their own interests, highest first. */
  weights?: Record<string, number>;
  /** The admin's tie gap (Matching tab): a gap this small or smaller is about even. */
  tieGap?: number;
  /** Places the traveler has been to: their postcard's stamp is postmarked (trial Departures look). */
  visitedIds?: Record<string, boolean>;
}) {
  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  // Only places this traveler's list can open: a specialist (gated) place their interests don't unlock is left out here too, the same
  // rule the list uses, so a card never rises and then snaps back (whole-app review, 12 Dec 2026; no place is gated today).
  const picks = similarPlaceIds(dest.id)
    .map((id) => byId.get(id))
    .filter((p): p is ScoredDestination => !!p && isVisibleForWeights(p, weights ?? {}));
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
          <SimilarCard key={p.id} here={dest} there={p} monthIdx={monthIdx} keys={keys} mine={mine} tieGap={tieGap} been={!!visitedIds?.[p.id]} emojiOverrides={emojiOverrides} onOpen={onOpenPlace ? (card) => onOpenPlace(p.id, card) : undefined} />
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

/** A steady tilt and nudge for each place's postage stamp, from its id, so no two postcards are stuck on the same way. */
function stampLook(id: string): React.CSSProperties {
  // A well-mixed hash: keys differ only in their last digits (p0101, p0102...), which a plain *31 hash barely spreads.
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  const tilts = [-7, -4, -2, 2, 4, 7];
  return {
    '--sim-tilt': `${tilts[h % 6] + ((h >>> 3) % 3) - 1}deg`,
    '--sim-dx': `${(h >>> 6) % 10}px`,
    '--sim-dy': `${(h >>> 10) % 8}px`,
  } as React.CSSProperties;
}

function SimilarCard({ here, there, monthIdx, keys, mine, tieGap, been, emojiOverrides, onOpen }: {
  here: ScoredDestination;
  there: ScoredDestination;
  monthIdx: number;
  keys: string[];
  mine: string[];
  tieGap: number;
  been: boolean;
  emojiOverrides: Record<string, string>;
  onOpen?: (card?: HTMLElement) => void;
}) {
  const c = compareSimilar(here, there, monthIdx, keys, mine, { tieGap });
  const [picked, setPicked] = useState<SimilarItem | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const slider = (k: string) => VISIBLE_SLIDERS.find((s) => s.key === k);
  const icon = (k: string) => emojiOverrides[k] ?? slider(k)?.icon ?? '';
  const label = (k: string) => slider(k)?.label ?? k;
  const sel = picked && [...c.theirs, ...c.ours, ...c.tie].find((x) => x.key === picked.key) ? picked : null;
  const pricier = pricierSide(c.price);
  const none = mine.length > 0 ? 'none of your interests' : 'nothing';

  const icons = (items: SimilarItem[]) => (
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
  );
  const wins = (items: SimilarItem[]) => (
    <div className="sim-row">
      <span className="sim-label">Wins for</span>
      {items.length > 0 ? icons(items) : <span className="sim-none">{none}</span>}
    </div>
  );
  const priceTag = (side: 'here' | 'there') =>
    pricier?.side === side ? <span className="sim-tag sim-tag-price">{pricier.much ? 'Much more expensive' : 'More expensive'}</span> : null;
  const tags = (a: React.ReactNode, b: React.ReactNode = null) => (a || b ? <div className="sim-tags">{a}{b}</div> : null);

  return (
    <div className="sim-card" ref={cardRef}>
      {/* Trial Departures look (owner, 13 Dec 2026): each card is a postcard with the place's own emoji on a postage stamp. No postmark
          and no stamping motion here: stamping is kept for "I've been here". Hidden in the normal look. */}
      {/* Stamps sit at a slightly different angle and spot on each card; a place the traveler has been to has its stamp postmarked
          (owner, 14 Dec 2026). */}
      {/* The month, written in script at the top of the postcard (Departures look; owner, 14 Dec 2026: "We need to make it somehow more
          obvious this is for the chosen month ... Maybe show the month in the cursive font at the top?"). Hidden in the normal look. */}
      <span className="sim-month" aria-hidden="true">{MONTH_NAMES[monthIdx]}</span>
      <span className={`sim-post${been ? ' been' : ''}`} style={stampLook(there.id)} aria-hidden="true">
        <span className="sim-post-stamp">{there.emoji}</span>
        {been && <span className="sim-post-cancel" />}
      </span>
      {been && (
        <span className="sim-been" aria-label="You have been here">
          <StampBadge destinationId={there.id} size={30} />
        </span>
      )}
      <button type="button" className="sim-head" onClick={onOpen ? () => onOpen(cardRef.current ?? undefined) : undefined} disabled={!onOpen} aria-label={onOpen ? `Open ${there.name}` : undefined}>
        <span className="sim-head-text">
          <b>{there.name}</b>
          <small>📍 {there.region}</small>
        </span>
      </button>
      {wins(c.theirs)}
      {tags(priceTag('there'), c.offSeason ? <span className="sim-tag sim-tag-off">Off season in {MONTH_NAMES[monthIdx]}</span> : null)}
      <div className="sim-head sim-head-here">
        <span className="sim-head-text">
          <b>{here.name}</b>
          <small>📍 {here.region}</small>
        </span>
      </div>
      {wins(c.ours)}
      {tags(priceTag('here'))}
      {c.tie.length > 0 && (
        <div className="sim-row sim-even">
          <span className="sim-label">About even</span>
          {icons(c.tie)}
        </div>
      )}
      {/* In the Departures look this slides out from under the postcard like an envelope, so the card itself never grows (owner, 14 Dec
          2026: "postcards don't expand. Maybe that shows up from underneath, like an envelope of a different color being slid below"). */}
      {sel && (
        <div className="sim-detail" key={sel.key}>
          <div className="sim-detail-top">
            <span className="sim-detail-icon">{icon(sel.key)}</span>
            <b>{label(sel.key)}</b>
          </div>
          <small>{sel.there.toFixed(1)} at {there.name} · {sel.here.toFixed(1)} at {here.name}<span className="sim-detail-month"> in {MONTH_NAMES[monthIdx]}</span></small>
        </div>
      )}
    </div>
  );
}
