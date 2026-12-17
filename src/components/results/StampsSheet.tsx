'use client';

import { useState, type CSSProperties } from 'react';
import { StampBadge } from './StampBadge';
import { CheckIcon } from './CheckIcon';
import { handStampStyle } from './DestinationCard';
import { StampsMap } from './StampsMap';
import { useDpFlag, useSkin } from '@/lib/skin';
import { stampsRegionFor, type StampsRegion } from '@/lib/scoring/continents';
import { BEEN_REGIONS, openPassportPages } from '@/lib/onboarding/been';
import { REGION_KEYS, type RegionKey } from '@/lib/onboarding/regions';
import { entryLayout, entryStampsFor, type EntryInk } from '@/lib/places/entry-stamps';
import type { ScoredDestination } from '@/lib/scoring/types';

// Same beat as the tile/detail-sheet "Visited" chip: let the checkmark
// turn green before the real stamp takes its place.
const CONFIRM_MS = 260;

/**
 * The stamps pages are the nine regions of the Regions map and "Where have you been?", in the map's order, with the same names (owner,
 * 17 Dec 2026: "Stamps page does not match the 'been to' page and place picker map. Oceania for example. Also Antarctica is missing").
 * A page's key stays the been-page key, so the been picks still decide which pages open.
 */
export const STAMP_PAGE_OF: Record<RegionKey, StampsRegion> = {
  can: 'Canada', us: 'US', mca: 'Mexico, Central America and Caribbean', sa: 'South America', eu: 'Europe', af: 'Africa', as: 'Asia', oc: 'Oceania', an: 'Antarctica',
};
export const STAMP_PAGE_ORDER: StampsRegion[] = REGION_KEYS.map((k) => STAMP_PAGE_OF[k]);
const PAGE_LABEL = new Map<string, string>(BEEN_REGIONS.map((r) => [r.key, r.label]));
/** A page's heading: the label the been page and the Regions pills use ("Australia & the Pacific", "Mexico, Central America & Caribbean"). */
export const stampPageLabel = (page: string): string => PAGE_LABEL.get(page) ?? page;
/** The page a place goes on: its region from the Regions map when known, else the older country-code grouping. */
export function stampPageFor(id: string, regions?: Record<string, RegionKey | null>): StampsRegion {
  const k = regions?.[id];
  return k ? STAMP_PAGE_OF[k] : stampsRegionFor(id);
}

/** A steady look for each place's stamp in the trial Departures passport: shape, ink and tilt come from its id, so they never change between visits. */
function passportLook(id: string): { shape: 'round' | 'rect'; ink: 'red' | 'blue' | 'maroon'; tilt: number } {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  const inks = ['red', 'blue', 'maroon'] as const;
  return { shape: h % 2 ? 'round' : 'rect', ink: inks[(h >> 1) % 3], tilt: ((h >> 3) % 15) - 7 };
}

/**
 * One collection row. Its own component (not inlined in the list map)
 * so the confirm-then-stamp delay below can be local state per row
 * instead of a parent-level map of timers.
 */
function StampRow({
  dest,
  isVisited,
  onToggleVisited,
}: {
  dest: ScoredDestination;
  isVisited: boolean;
  onToggleVisited: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [popping, setPopping] = useState(false);

  function handleClick() {
    if (confirming) return;
    if (isVisited) {
      onToggleVisited();
      return;
    }
    setConfirming(true);
    setTimeout(() => {
      onToggleVisited();
      setConfirming(false);
      setPopping(true);
      setTimeout(() => setPopping(false), 400);
    }, CONFIRM_MS);
  }

  const passport = useDpFlag('passport');
  const post = useSkin() === 'departures' && !passport;
  // The trial Departures look's My Stamps page (owner, 13 Dec 2026 mockup; made the design 14 Dec 2026): a stamp album. Each place is a postage stamp with its own emoji;
  // a place visited has its stamp in, cancelled with a postmark that thumps on when you mark it; a place not yet visited is the empty
  // printed space waiting for its stamp. Stamping stays the "I've been here" moment, as on the tickets.
  if (post) {
    return (
      <button
        type="button"
        className={`dp-album${isVisited ? ' in' : ''}${confirming ? ' is-confirming' : ''}${popping ? ' is-pressing' : ''}`}
        onClick={handleClick}
        aria-pressed={isVisited}
        aria-label={isVisited ? `Mark ${dest.name} not visited` : `Mark ${dest.name} visited`}
        // Each stamp stuck on and postmarked a little differently, the same per place as on its ticket (owner, 17 Dec 2026: "Same for the
        // sent stamp on the postage stamp. Do the same thing you did with the main page: slight rotation and position change, slight smudge").
        style={handStampStyle(dest.id)}
      >
        <span className="dp-album__space" aria-hidden="true">
          <span className="dp-album__stamp">
            <span className="dp-album__emoji">{dest.emoji}</span>
          </span>
          <span className="dp-album__cancel" />
        </span>
        <span className="dp-album__name">{dest.name}</span>
        <span className="dp-album__region">📍 {dest.region}</span>
      </button>
    );
  }
  // Alternate idea in the trial Departures look (?passport=1): the place is a rubber stamp on a visa page; not yet visited is a
  // dashed outline of the stamp to come. Off by default: the owner's pick is the existing stamps page restyled (13 Dec 2026).
  if (passport) {
    const look = passportLook(dest.id);
    return (
      <button
        type="button"
        className={`dp-pstamp dp-pstamp--${look.shape} dp-pstamp--${look.ink}${isVisited ? '' : ' dp-pstamp--pending'}${confirming ? ' is-confirming' : ''}${popping ? ' is-pressing' : ''}`}
        style={{ '--dp-tilt': `${isVisited ? look.tilt : 0}deg` } as CSSProperties}
        onClick={handleClick}
        aria-pressed={isVisited}
        aria-label={isVisited ? `Mark ${dest.name} not visited` : `Mark ${dest.name} visited`}
      >
        <span className="dp-pstamp__name">{dest.name}</span>
        <span className="dp-pstamp__region">{dest.region}</span>
      </button>
    );
  }

  // The whole row is the button (owner, 29 Nov 2026: in "Show all" you should be able to tap anywhere in the row to stamp).
  return (
    <button
      type="button"
      className="stamps-row stamps-row-btn"
      onClick={handleClick}
      aria-pressed={isVisited}
      aria-label={isVisited ? `Mark ${dest.name} not visited` : `Mark ${dest.name} visited`}
    >
      <span className="stamps-stamp-btn" aria-hidden="true">
        {isVisited ? (
          <StampBadge destinationId={dest.id} size={34} popping={popping} />
        ) : (
          <span className={`stamp-ghost-circle${confirming ? ' confirmed' : ''}`}>
            <CheckIcon />
          </span>
        )}
      </span>
      <span className="stamps-row-name-wrap">
        <span className={`stamps-row-name${isVisited ? '' : ' stamps-row-name-ghost'}`}>{dest.name}</span>
        <span className="stamps-row-region">{dest.region}</span>
      </span>
    </button>
  );
}

/**
 * The passport entry stamps across the top of a Departures My stamps page (owner, 15 Dec 2026, rounds 2 and 3; built 16 Dec 2026): one per
 * state or country you have a stamped place in, overlapping each other and the page title. A spacer under the title makes room for them, so
 * they stay off the place names. Decoration only: hidden from screen readers, never in the way of a tap.
 */
/** Ink colours for the entry stamps: the dull, slightly greyed inks of real stamp pads. */
const ENTRY_INK: Record<EntryInk, string> = { violet: '#5b4b8a', red: '#a83a2c', green: '#2f6b4f', blue: '#1f4e8c', orange: '#a8601a', black: '#2a2c33', magenta: '#a3306b', teal: '#1f6f73' };
/** Outlines drawn as lines, never filled (Indonesia's triangle, Tanzania's clipped box, the Arab states' six-sided frame). */
const OUTLINES = { tri: '50,3 97,96 3,96', oct: '14,2 86,2 98,20 98,80 86,98 14,98 2,80 2,20', hex: '10,2 90,2 99,50 90,98 10,98 1,50' } as const;

function EntryStamps({ placeIds, page }: { placeIds: string[]; page?: number }) {
  const { stamps, height } = entryLayout(entryStampsFor(placeIds));
  if (!stamps.length) return null;
  return (
    <>
      {/* The page the stamps land on: a visa page, with its thin double rule, faint wave pattern, "VISAS" and a page number along the
          bottom edge (owner, 17 Dec 2026, artifact "Passport area, list tips and the 10.0 lift": "let's do A since we want the boxes to be
          pretty thin when they're empty"). A region with no stamps draws no page at all. P84. */}
      <div className="dp-entry dp-visa" style={{ height }} aria-hidden="true">
        <span className="dp-visa__lbl">VISAS</span>
        {page != null && <span className="dp-visa__pg">{String(page).padStart(2, '0')}</span>}
        {stamps.map((s) => {
          const d = s.design;
          const rock = (s.heavy * Math.PI) / 180;
          return (
            <span
              key={s.code}
              className={`dp-entry__stamp dp-entry--${d.shape} dp-ef--${d.font} dp-ea--${d.align} dp-fam--${d.family.replace(/[^a-z0-9-]/gi, '').toLowerCase()}${d.deco ? ` dp-deco--${d.deco}` : ''}`}
              style={{ left: `${(s.x / 320) * 100}%`, top: s.y, width: d.w, height: d.h, transform: `rotate(${s.tilt}deg)`, '--dp-entry-ink': ENTRY_INK[d.ink], '--dp-entry-ink2': ENTRY_INK[d.ink2 ?? d.ink], '--dp-ent-heavy': `${s.heavy}deg`, '--dp-ent-fade': s.fade, '--dp-ent-sx': `${Math.round(Math.cos(rock) * 7) / 10}px`, '--dp-ent-sy': `${Math.round(Math.sin(rock) * 7) / 10}px` } as CSSProperties}
            >
              {(d.shape === 'tri' || d.shape === 'oct' || d.shape === 'hex') && (
                <svg className="dp-entry__outline" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                  <polygon points={OUTLINES[d.shape]} />
                </svg>
              )}
              {d.ring && <span className="dp-entry__ring">{d.ring}</span>}
              {d.deco === 'schengen' && <span className="dp-entry__plane">✈</span>}
              {d.side && <span className="dp-entry__side">{d.side}</span>}
              {d.top && <small className="dp-entry__top" style={d.topPx ? { fontSize: d.topPx } : undefined}>{d.deco === 'canada' ? <><b className="dp-entry__flag">✚</b> {d.top}</> : d.top}</small>}
              <span className="dp-entry__main" style={{ fontSize: d.mainPx }}>{d.main}</span>
              {d.foot && <small className="dp-entry__foot" style={d.footPx ? { fontSize: d.footPx } : undefined}>{d.deco === 'schengen' ? <><b className="dp-entry__arrow">→▯</b> {d.foot}</> : d.foot}</small>}
              {d.num && <small className="dp-entry__num">{d.num}</small>}
            </span>
          );
        })}
      </div>
      {/* Room under the title for the visa page, so the album starts just below it (the page is a box now, so nothing sits under it). */}
      <div className="dp-entry-room" style={{ height: height + 2 }} aria-hidden="true" />
    </>
  );
}

/**
 * "My Stamps" — visited-tracking collection, grouped by region (derived
 * from each destination's own country code, not a hand-authored field —
 * see stampsRegionFor; a stamps-specific split of getContinent's own North
 * America grouping into "Canada", "US" and "Mexico, Central America and
 * Caribbean", alongside its own separate "South America"). Rendered in
 * REGION_DISPLAY_ORDER, not alphabetically — alphabetical order would
 * scatter that deliberate four-region sequence apart from itself. Each
 * region header carries its own "collected of
 * total" count against the FULL catalogue for that region, independent
 * of the current visited-only/show-all filter, so it always reads as real
 * progress rather than a count of whatever happens to be on screen. The
 * world map is kept as an inert placeholder, matching the source design's
 * own scope — it's a stub there too, not a cut real feature.
 */
export function StampsSheet({
  destinations,
  visited,
  coords,
  been,
  regions,
  onToggleVisited,
  onClose,
}: {
  destinations: ScoredDestination[];
  /** Places marked visited, in the order they were stamped (the entry stamps are laid in that order, so new ones never move old ones: P91). */
  visited: Record<string, boolean>;
  /** Latitude and longitude for each place; with them the map shows a pin for every place visited. */
  coords?: Record<string, { lat: number; lon: number }>;
  /** "Where have you been?" picks (owner, 15 Dec 2026). With them, only picked or stamped regions open; the rest fold to one line. */
  been?: string[];
  /** Each place's region on the Regions map, so the pages match it. */
  regions?: Record<string, RegionKey | null>;
  onToggleVisited: (id: string) => void;
  onClose: () => void;
}) {
  const skin = useSkin();
  const passportPage = useDpFlag('passport');
  const post = skin === 'departures' && !passportPage;
  // The stamp album opens on every space, stamped or empty (it is a set to fill). The plain list opens on places visited, except when
  // there are none yet: then it opens on every place, so there is something to stamp (owner, 15 Dec 2026, review B1: "ok"). Decided once
  // when the page opens, so the list never collapses while you stamp.
  const [showAll, setShowAll] = useState(() => post || !destinations.some((d) => visited[d.id]));

  const visitedCount = destinations.filter((d) => visited[d.id]).length;
  const totalCount = destinations.length;

  const list = (showAll ? destinations : destinations.filter((d) => visited[d.id]))
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name));

  const continentTotals = new Map<StampsRegion, number>();
  const continentVisited = new Map<StampsRegion, number>();
  for (const d of destinations) {
    const c = stampPageFor(d.id, regions);
    continentTotals.set(c, (continentTotals.get(c) ?? 0) + 1);
    if (visited[d.id]) continentVisited.set(c, (continentVisited.get(c) ?? 0) + 1);
  }

  const groups = new Map<StampsRegion, ScoredDestination[]>();
  for (const d of list) {
    const c = stampPageFor(d.id, regions);
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c)!.push(d);
  }
  // Which pages start open (owner, 15 Dec 2026, round 4: collapse "continents they have not been to ... so they don't have to do a ton of
  // scrolling"): picked on "Where have you been?" or holding a stamp. Decided once when the sheet opens, so stamping never folds a page shut;
  // a folded page opens with a tap. Only while every place is shown: the visited-only list is short already.
  const [openPages, setOpenPages] = useState<Set<string> | null>(() => openPassportPages(been, [...continentVisited.keys()]));
  const isOpen = (r: string) => !showAll || !openPages || openPages.has(r);
  const togglePage = (r: string) => setOpenPages((o) => { const n = new Set(o ?? []); if (n.has(r)) n.delete(r); else n.add(r); return n; });
  const continentOrder = [...groups.keys()].sort((a, b) => STAMP_PAGE_ORDER.indexOf(a) - STAMP_PAGE_ORDER.indexOf(b));

  return (
    <>
      <div className="detail-backdrop" onClick={onClose} />
      <div className="detail-sheet stamps-sheet" role="dialog" aria-label="My Stamps">
        <div className="detail-sheet-handle-wrap">
          <div className="detail-sheet-handle" />
        </div>
        <div className="detail-sheet-header">
          <div className="detail-sheet-title-wrap" style={{ flex: 1 }}>
            <div className="detail-sheet-name">My Stamps</div>
            <div className="detail-sheet-region">
              {visitedCount} of {totalCount} collected
            </div>
          </div>
          <button type="button" className="detail-close-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="detail-sheet-body">
          <div className="stamps-body-content">
            {coords ? (
              <StampsMap pins={destinations.filter((d) => visited[d.id] && coords[d.id]).map((d) => ({ id: d.id, name: d.name, lat: coords[d.id].lat, lon: coords[d.id].lon }))} />
            ) : (
              <div className="stamps-map-placeholder">
                WORLD MAP PLACEHOLDER
                <br />
                countries &amp; states colored in as visited
              </div>
            )}

            <div className="stamps-collection-head">
              <div className="detail-section-title stamps-collection-title">Collection</div>
              {/* The same switch as Hide visited on the results page (owner, 17 Dec 2026: "Make the show visited only match the styling of the
                  'hide visited' on the main results page. Call it 'only visited'"). */}
              <label className={`lq-hidev stamps-onlyv${visitedCount === 0 && showAll ? ' off' : ''}`}>
                Only visited
                <button type="button" role="switch" className="lq-vtoggle" aria-checked={!showAll} aria-label="Only visited" disabled={visitedCount === 0 && showAll} onClick={() => setShowAll(!showAll)} />
              </label>
            </div>

            {!showAll && visitedCount === 0 && (
              <p className="stamps-empty">
                No stamps yet — mark a destination visited, or switch off Only visited to add your first ones.
              </p>
            )}

            <div className="stamps-list">
              {continentOrder.map((continent) => (
                <div key={continent} className={`stamps-region${isOpen(continent) ? '' : ' folded'}`}>
                  {showAll && openPages ? (
                    <button type="button" className="stamps-continent-header stamps-continent-toggle" aria-expanded={isOpen(continent)} onClick={() => togglePage(continent)}>
                      <span>{stampPageLabel(continent)}</span>
                      <span className="stamps-continent-count">
                        {continentVisited.get(continent) ?? 0} of {continentTotals.get(continent) ?? 0}
                        <span className="stamps-fold-chevron" aria-hidden="true">›</span>
                      </span>
                    </button>
                  ) : (
                    <div className="stamps-continent-header">
                      <span>{stampPageLabel(continent)}</span>
                      <span className="stamps-continent-count">
                        {continentVisited.get(continent) ?? 0} of {continentTotals.get(continent) ?? 0}
                      </span>
                    </div>
                  )}
                  {post && isOpen(continent) && (
                    <EntryStamps placeIds={Object.keys(visited).filter((id) => visited[id] && stampPageFor(id, regions) === continent)} page={STAMP_PAGE_ORDER.indexOf(continent) + 3} />
                  )}
                  {isOpen(continent) && (
                    <div className={`stamps-region-items${post ? ' dp-album-page' : ''}`}>
                      {groups.get(continent)!.map((d) => (
                        <StampRow key={d.id} dest={d} isVisited={!!visited[d.id]} onToggleVisited={() => onToggleVisited(d.id)} />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
