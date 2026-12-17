'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePlaceDetail } from './usePlaceDetail';
import { StampBadge } from './StampBadge';
import { BookmarkIcon } from './BookmarkIcon';
import { CheckIcon } from './CheckIcon';
import { MonthChip } from './MonthChip';
import { handStampStyle } from './DestinationCard';
import { useSkin } from '@/lib/skin';
import { MONTH_NAMES } from '@/lib/scoring/constants';
import { ForYouTab } from './ForYouTab';
import { AboutTab } from './AboutTab';
import { CostsTab } from './CostsTab';
import { PLACE_TIPS_SEEN_KEY } from './PlaceCardTips';
import { PingTips, type PingStep } from './PingTips';

import type { InterestFactors, PlaceAdjust, SelectedBands, SelectedStyles } from '@/lib/scoring/rank';
import type { PlaceNote } from '@/lib/onboarding/live-factors';
import type { ScoredDestination } from '@/lib/scoring/types';
import { riseFromCard, RISE_MS } from './riseFromCard';

/**
 * The month for the "Tap a month to compare" tip: the one whose score differs most from the selected month (ties go to the one further away in
 * the year), so tapping it visibly changes the card (owner, 2 Dec 2026: a month next to the selected one "doesn't really work").
 */
function farthestMonth(root: ParentNode): HTMLElement | null {
  const bars = [...root.querySelectorAll<HTMLElement>('.detail-tab-panel.active .months-chart-bar-wrap')];
  const sel = bars.findIndex((b) => b.classList.contains('months-chart-bar-wrap-selected'));
  if (sel < 0 || bars.length < 2) return bars.find((b, i) => i !== sel) ?? null;
  const val = (b: HTMLElement) => parseFloat((b.getAttribute('aria-label') ?? '').split(',').pop() ?? '0') || 0;
  const v0 = val(bars[sel]);
  const gap = (i: number) => Math.min(Math.abs(i - sel), bars.length - Math.abs(i - sel));
  let best = -1;
  bars.forEach((b, i) => {
    if (i === sel) return;
    if (best < 0) { best = i; return; }
    const d = Math.abs(val(b) - v0), db = Math.abs(val(bars[best]) - v0);
    if (d > db + 0.05 || (Math.abs(d - db) <= 0.05 && gap(i) > gap(best))) best = i;
  });
  return best >= 0 ? bars[best] : null;
}

/**
 * The place card's helper tips, shown the first time any card opens (owner, 2 Dec 2026: Ping style, separate from the list tips). The interest
 * tip sits above the interest buttons: below them it covered the month chart (owner, 6 Dec 2026, bug check item 9: tips never cover key info).
 */
export const CARD_TIPS: PingStep[] = [
  { key: 'interest', selector: '.interest-chip-row .ichip:nth-child(2)', accept: '.interest-chip-row .ichip', text: 'Tap an interest to see how this place does for it', place: 'above' },
  { key: 'month', selector: '.detail-tab-panel.active .months-chart-bar-wrap:not(.months-chart-bar-wrap-selected)', pick: farthestMonth, accept: '.detail-tab-panel.active .months-chart-bar-wrap', text: 'Tap a month to compare', place: 'above', clear: ['.detail-tab-panel.active .interest-detail-months-title', '.detail-tab-panel.active .months-chart-labels'] },
];


type DetailTab = 'foryou' | 'about' | 'costs';

// How long the "Visited" chip's checkmark shows green before the chips
// collapse and the real stamp takes over — matches DestinationCard's own.
const CONFIRM_MS = 260;

/**
 * The bottom-sheet shell: backdrop, drag handle, header, tab bar. Owns its
 * own detailTab/selectedCategory/generalMonthIdx state — this is view
 * state local to "looking at this one destination right now," not app
 * state, so it resets each time a different destination is opened (the
 * `key={dest.id}` the caller mounts this with handles that).
 */
export function DestinationDetailSheet({
  dest,
  weights,
  emojiOverrides,
  shortNames,
  bands,
  selectedStyles,
  month,
  visited,
  onToggleVisited,
  favorited,
  onToggleFavorited,
  onClose,
  factors,
  adjust,
  notes,
  interestKeys,
  places,
  visitedIds,
  onOpenPlace,
  arrived,
  similarTieGap,
}: {
  dest: ScoredDestination;
  weights: Record<string, number>;
  /** Admin-set emoji overrides, keyed by slider key — falls back to the slider's own code-defined icon. */
  emojiOverrides: Record<string, string>;
  /** Admin-set pill names, keyed by slider key — falls back to the automatic short name. */
  shortNames: Record<string, string>;
  bands: SelectedBands;
  selectedStyles?: SelectedStyles;
  /** The app's search month (1-12). Never changed from in here: the sheet only previews other months. */
  month: number;
  visited: boolean;
  onToggleVisited: () => void;
  favorited: boolean;
  onToggleFavorited: () => void;
  onClose: () => void;
  /** What the traveler's chips and answers keep of each place's score (onboarding's live questions), and this place's reasons. */
  factors?: InterestFactors;
  /** What the list does to this place beyond the month's own score (season leaning, trip length, what else matters), so the card shows the list's number. */
  adjust?: PlaceAdjust;
  notes?: Record<string, PlaceNote>;
  /** Show exactly these interests as chips (the ones the traveler picked). */
  interestKeys?: string[];
  /** Every place, for the About tab's Similar places cards. */
  places?: ScoredDestination[];
  /** The places this traveler has been to: a postcard for one of them gets a postmark in the trial Departures look. */
  visitedIds?: Record<string, boolean>;
  /** Opens another place in this sheet (from a Similar places card), keeping the month being looked at. */
  /** Returns false when the place can't be opened, so the card goes back. */
  onOpenPlace?: (id: string, monthIdx: number) => boolean | void;
  /** Set when this place was opened from another place's Similar places card: start on About, in that month. */
  arrived?: { monthIdx: number };
  /** The admin's Similar places tie gap (Matching tab); the built-in 0.7 when not given. */
  similarTieGap?: number;
}) {
  // The ranked list carries scores only; this place's text (overview, monthly blurbs, cost notes) is fetched now and merged in.
  const { detail, loading: detailLoading } = usePlaceDetail(dest.id);
  const withText = useMemo(() => (detail ? { ...dest, ...detail } : dest), [dest, detail]);
  const [tab, setTab] = useState<DetailTab>(arrived ? 'about' : 'foryou');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  // The month being previewed inside this sheet. It starts at the search month and moves with the
  // month chip and every month bar, on every tab. The results list behind the sheet is never re-sorted.
  const [previewOverride, setPreviewOverride] = useState<{ forMonth: number; idx: number } | null>(() =>
    arrived && arrived.monthIdx !== month - 1 ? { forMonth: month - 1, idx: arrived.monthIdx } : null,
  );
  // Going to a similar place: the tapped card rises into the new place while this sheet drops away (riseFromCard, owner 12 Dec 2026).
  const [leaving, setLeaving] = useState(false);
  // The pending switch and the flying card, so closing the sheet mid-way cancels both: without this, a sheet closed during the
  // animation opened the new place anyway half a second later (whole-app review, 12 Dec 2026).
  const pendingOpen = useRef<{ timer: ReturnType<typeof setTimeout>; fly: { cancel: () => void } | null } | null>(null);
  useEffect(() => () => {
    if (pendingOpen.current) { clearTimeout(pendingOpen.current.timer); pendingOpen.current.fly?.cancel(); pendingOpen.current = null; }
  }, []);
  const [justStamped, setJustStamped] = useState(false);
  const departures = useSkin() === 'departures';
  // Mirrors the results tile's own bookmark trigger — tapping it reveals
  // the Visited/Save chips in its place instead of toggling anything itself.
  const [actionOpen, setActionOpen] = useState(false);
  const monthIdx = month - 1;
  // An override only counts for the search month it was made under, so if the app's month changes
  // while the sheet is open the preview snaps back to it without an effect.
  const previewIdx = previewOverride && previewOverride.forMonth === monthIdx ? previewOverride.idx : monthIdx;
  const setPreviewIdx = (idx: number) => setPreviewOverride(idx === monthIdx ? null : { forMonth: monthIdx, idx });
  // The first time any place card opens, a short demo shows how the For You tab works (see PlaceCardTips).
  const [tipsOpen, setTipsOpen] = useState(() => {
    try { return window.localStorage.getItem(PLACE_TIPS_SEEN_KEY) !== '1'; } catch { return false; }
  });
  const [tipsReady, setTipsReady] = useState(false);
  useEffect(() => {
    if (!tipsOpen) return;
    const t = setTimeout(() => setTipsReady(true), 0); // the tips wait their own 2 seconds (PingTips)
    return () => clearTimeout(t);
  }, [tipsOpen]);
  function closeTips() {
    try { window.localStorage.setItem(PLACE_TIPS_SEEN_KEY, '1'); } catch { /* storage blocked */ }
    setTipsOpen(false);
  }
  const bodyRef = useRef<HTMLDivElement>(null);
  // P94 (owner, 17 Dec 2026: "tapping different months on the for you tab is causing the page to jump up and down slightly"): the three tabs
  // share one cell sized by the tallest, and a month changes the other tabs too (About's month text, the Similar places postcards). When
  // the sheet got shorter while scrolled near the bottom, the page snapped up. So while a place is open its length only ever grows.
  useEffect(() => {
    const body = bodyRef.current;
    if (!body || !departures || typeof ResizeObserver === 'undefined') return;
    let floor = 0;
    body.style.removeProperty('--dp-floor');
    // Each tab's full height, overhanging parts included (the Similar places postcards hang past their section).
    const measure = () => {
      const h = Math.max(0, ...[...body.children].map((c) => Math.max((c.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0, c.scrollHeight)));
      if (h > floor) { floor = h; body.style.setProperty('--dp-floor', `${h}px`); }
    };
    const ro = new ResizeObserver(measure);
    [...body.children].forEach((c) => { if (c.firstElementChild) ro.observe(c.firstElementChild); });
    // A tap can change what a tab shows without changing its box (the postcards); measure again once it has drawn.
    let t = 0;
    const onTap = () => { window.clearTimeout(t); t = window.setTimeout(measure, 60); };
    body.addEventListener('click', onTap, true);
    return () => { ro.disconnect(); body.removeEventListener('click', onTap, true); window.clearTimeout(t); };
  }, [departures, dest.id]);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [lockedHeight, setLockedHeight] = useState<number | null>(null);

  // All three tabs share one scroll container (see the CSS grid-stack
  // comment below) — switching tabs must start the newly-visible one at
  // the top, not wherever the previous tab happened to be scrolled to.
  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0);
  }, [tab]);

  // Lock the sheet's outer height to its as-opened size (explainer still
  // collapsed at this point) so later in-tab content changes — the match
  // explainer expanding being the main one — can't resize the sheet itself.
  // Without this, the sheet has no fixed height (just a max-height cap), so
  // it's sized to its content; since it's bottom-anchored on mobile, taller
  // content pushes the *top* edge up instead of the bottom edge down. Once
  // locked, any extra content just scrolls inside .detail-sheet-body.
  useLayoutEffect(() => {
    if (sheetRef.current) setLockedHeight(sheetRef.current.getBoundingClientRect().height);
  }, []);

  function handleMarkVisited() {
    if (visited) {
      onToggleVisited();
      setActionOpen(false);
      return;
    }
    // Same beat as the results tile: let the checkmark turn green (the
    // .active class follows `visited` immediately) before collapsing the
    // chips and revealing the real stamp.
    onToggleVisited();
    setTimeout(() => {
      setJustStamped(true);
      setActionOpen(false);
      setTimeout(() => setJustStamped(false), 400);
    }, CONFIRM_MS);
  }

  function openSimilar(id: string, card?: HTMLElement) {
    if (leaving || !onOpenPlace) return;
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const sheet = sheetRef.current;
    if (reduce || !card || !sheet) { onOpenPlace(id, previewIdx); return; }
    // The card rises into the new place while this sheet drops away (see riseFromCard).
    const fly = riseFromCard(card, sheet);
    setLeaving(true);
    const timer = setTimeout(() => {
      pendingOpen.current = null;
      if (onOpenPlace(id, previewIdx) === false) { setLeaving(false); fly.cancel(); } else fly.land();
    }, RISE_MS);
    pendingOpen.current = { timer, fly };
  }

  function handleSave() {
    onToggleFavorited();
    setActionOpen(false);
  }

  return (
    <>
      <div className={`detail-backdrop${arrived ? ' detail-backdrop-still' : ''}`} onClick={onClose} />
      <div
        className={`detail-sheet${leaving ? ' detail-sheet-drop' : arrived ? ' detail-sheet-arrive' : ''}`}
        role="dialog"
        aria-label={`${dest.name} details`}
        ref={sheetRef}
        style={lockedHeight != null ? { height: lockedHeight } : undefined}
      >
        <div className="detail-sheet-handle-wrap">
          <div className="detail-sheet-handle" />
        </div>
        <div className="detail-sheet-header">
          {departures ? (
            // The same stamp and bookmark as the place's ticket (owner, 16 Dec 2026: "the new way we do saves and been to stamps was not
            // propagated everywhere it needs to be"): the place's postage stamp, tap to postmark it (been here) or take the postmark off,
            // and a bookmark that saves at once. No Visited / Save pop-up in this look.
            <span className="dp-detail-stamp" style={handStampStyle(dest.id)}>
              <button
                type="button"
                className={`dp-pstamp-btn${visited ? ' in' : ''}${justStamped ? ' thump' : ''}`}
                aria-pressed={visited}
                aria-label={visited ? `${dest.name}: you've been here. Tap to unmark` : `Mark ${dest.name} visited`}
                onClick={() => {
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
          ) : (
            <span className="detail-sheet-emoji">{dest.emoji}</span>
          )}
          <div className="detail-sheet-title-wrap">
            <div className="detail-sheet-name">{dest.name}</div>
            <div className="detail-sheet-region">
              {/* One line whatever the month (P94): the place line gives way with "…" rather than wrapping and moving the page. */}
              <span className="detail-sheet-place">{dest.region}</span>
              {' · '}
              <span className="detail-sheet-month-group">
                <MonthChip month={previewIdx + 1} onChangeMonth={(m) => setPreviewIdx(m - 1)} />
                {previewIdx !== monthIdx && (
                  <button type="button" className="detail-sheet-month-reset" onClick={() => setPreviewIdx(monthIdx)} aria-label={`Back to ${MONTH_NAMES[monthIdx]}`}>
                    <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 7.5a5 5 0 1 1 1.6 3.7" />
                      <path d="M3 3.2v4.3h4.3" />
                    </svg>
                    {departures ? MONTH_NAMES[monthIdx].slice(0, 3) : MONTH_NAMES[monthIdx]}
                  </button>
                )}
              </span>
            </div>
          </div>
          {departures ? (
            <button
              type="button"
              className="dp-save"
              aria-label={favorited ? `Saved ${dest.name}. Tap to unsave` : `Save ${dest.name}`}
              aria-pressed={favorited}
              onClick={onToggleFavorited}
            >
              <BookmarkIcon filled={favorited} />
            </button>
          ) : (
            <div className="detail-sheet-action-group">
              {visited && <StampBadge destinationId={dest.id} size={30} popping={justStamped} />}
              <button
                type="button"
                className="card-bookmark-btn"
                aria-label={favorited ? 'Saved — tap to change' : 'Save or mark visited'}
                onClick={() => setActionOpen(true)}
              >
                <BookmarkIcon filled={favorited} />
              </button>
            </div>
          )}
          <button type="button" className="detail-close-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        {actionOpen && !departures && (
          <div className="detail-sheet-subheader">
            <div className="month-menu-scrim" onClick={() => setActionOpen(false)} />
            <div className="card-action-chips">
              <button type="button" className={`card-chip card-chip-visited${visited ? ' active' : ''}`} onClick={handleMarkVisited}>
                <CheckIcon /> Visited
              </button>
              <button type="button" className={`card-chip card-chip-save${favorited ? ' active' : ''}`} onClick={handleSave}>
                <BookmarkIcon filled={favorited} /> Save
              </button>
            </div>
          </div>
        )}

        <div className="detail-tabs">
          <button type="button" className={`detail-tab-btn${tab === 'foryou' ? ' active' : ''}`} onClick={() => setTab('foryou')}>
            For You
          </button>
          <button type="button" className={`detail-tab-btn${tab === 'about' ? ' active' : ''}`} onClick={() => setTab('about')}>
            About
          </button>
          <button type="button" className={`detail-tab-btn${tab === 'costs' ? ' active' : ''}`} onClick={() => setTab('costs')}>
            Costs
          </button>
          {detailLoading && <span aria-live="polite" style={{ marginLeft: 'auto', alignSelf: 'center', fontSize: 12, opacity: 0.55 }}>Loading details…</span>}
        </div>

        <div className="detail-sheet-body" ref={bodyRef}>
          {/* All three panels stay mounted and stacked in the same grid
              cell — the container sizes itself to the tallest one (always
              For You, in practice), and switching tabs just swaps which
              panel is visible instead of resizing the whole sheet. */}
          <div className={`detail-tab-panel${tab === 'foryou' ? ' active' : ''}`} aria-hidden={tab !== 'foryou'}>
            <ForYouTab
              dest={withText}
              weights={weights}
              emojiOverrides={emojiOverrides}
              shortNames={shortNames}
              bands={bands}
              selectedStyles={selectedStyles}
              previewIdx={previewIdx}
              onChangeMonth={setPreviewIdx}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              factors={factors}
              adjust={adjust}
              searchIdx={monthIdx}
              notes={notes}
              interestKeys={interestKeys}
            />
          </div>
          <div className={`detail-tab-panel${tab === 'about' ? ' active' : ''}`} aria-hidden={tab !== 'about'}>
            <AboutTab dest={withText} generalMonthIdx={previewIdx} onSelectGeneralMonth={setPreviewIdx} places={places} visitedIds={visitedIds} emojiOverrides={emojiOverrides} weights={weights} onOpenPlace={onOpenPlace ? openSimilar : undefined} similarTieGap={similarTieGap} />
          </div>
          <div className={`detail-tab-panel${tab === 'costs' ? ' active' : ''}`} aria-hidden={tab !== 'costs'}>
            <CostsTab dest={withText} />
          </div>
        </div>
      </div>
      {tipsOpen && tipsReady && <PingTips steps={CARD_TIPS} scope={sheetRef} onDone={closeTips} />}
    </>
  );
}
