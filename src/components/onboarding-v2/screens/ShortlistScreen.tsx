import { setMark, type Marks } from '@/app/onboarding-v2/marks-actions';
import { DnaFigure } from '../DnaBadge';
import { useSkin } from '@/lib/skin';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ResultsList } from '@/components/results/ResultsList';
import { InterestChip, shortInterestLabel } from '@/components/results/InterestChip';
import { SearchBox } from '@/components/results/SearchBox';
import { StampsSheet } from '@/components/results/StampsSheet';
import { ONBOARDING_SEEN_KEY } from '@/components/results/useResortDemo';
import { PLACE_TIPS_SEEN_KEY } from '@/components/results/PlaceCardTips';
import { SLIDERS } from '@/lib/scoring/constants';
import { sortByInterest } from '@/lib/scoring/interestSort';
import { orderedByLevel } from '@/lib/onboarding/levels';
import { DestinationDetailSheet } from '@/components/results/DestinationDetailSheet';
import '@/components/results/results.css';
import { computeDisplayCalibrationPercent } from '@/lib/dna/calibration-feedback';
import { chooseNextCard } from '@/lib/dna/selection';
import type { DnaCard, SwipeType } from '@/lib/dna/types';
import { BAND_DIMENSIONS } from '@/lib/scoring/constants';
import { airportByCode } from '@/lib/onboarding/airports';
import { dnaStateFor, weightsFor, type Answer, type ProfileInput } from '@/lib/onboarding/bridge';
import { COMPANIONS, careCount, isNarrowed, type Bands } from '@/lib/onboarding/care';
import { answerMessage, isShortlistLocked, questionsToUnlock } from '@/lib/onboarding/lock';
import { pickQuestion } from '@/lib/onboarding/questions';
import { applyFlightLimitFrom, rankPlaces, rankingMonth } from '@/lib/onboarding/shortlist';
import { tripAdjust } from '@/lib/onboarding/trip-adjust';
import { HiddenPlaces } from '@/components/results/HiddenPlaces';
import { HIDDEN_WHY } from '@/lib/onboarding/hidden-why';
import { ALL_PLACE_TYPES, PLACE_TYPES, kindsOrAll } from '@/lib/onboarding/place-types';
import { tripMonthShares } from '@/lib/onboarding/trip-span';
import type { TripLength } from '@/lib/onboarding/trip-length';
import type { RegionKey } from '@/lib/onboarding/regions';
import { getOnboardingSettings } from '@/lib/onboarding/settings';
import type { FlowData } from '../FlowData';
import { interestByKey } from '@/lib/onboarding/interests';
import type { Levels } from '@/lib/onboarding/levels';
import type { InterestAnswers } from '@/lib/onboarding/profile';
import type { LiveItem } from '@/lib/onboarding/live-questions';
import { liveMatch, type MatchFitsByInterest } from '@/lib/onboarding/live-factors';
import { useLiveFlow } from '../live/useLiveFlow';
import { OPEN_LOCK, QuestionBox } from '../live/QuestionBox';
import { PingTips, type PingStep } from '@/components/results/PingTips';
import { BlurredPreview } from '../live/BlurredPreview';
import { peakGain } from '@/lib/onboarding/peak';
import { careMatch } from '@/lib/onboarding/care-match';
import { TripSheet, originOf, tripSetCount } from '../live/TripSheet';
import { rankedForLabel, tripLineNeeded, tripSummary } from '@/lib/onboarding/trips';
import { TRIP_LENGTHS, farForLabel } from '@/lib/onboarding/trip-length';
import { REGION_LABELS } from '@/lib/onboarding/regions';
import type { TripsApi } from '../live/useTrips';
import { Sheet } from '../Sheet';
import { SharpenCard } from '../SharpenCard';
import { TasteCard } from '../TasteCard';
import { OpenToCard } from '../OpenToCard';
import { CareAccordion } from '../CareAccordion';
import { HomeLocation, type HomeBundle } from '../HomeLocation';
import type { CareHandlers } from './EssentialsScreen';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKS = ['Any week', 'Week 1', 'Week 2', 'Week 3', 'Week 4'];

/** The "Teach us your taste" swipe button under the list. Off for now (owner, 30 Nov 2026). */
const SHOW_TASTE_SWIPES = false;

type SheetId = 'who' | 'when' | 'care' | 'bands' | 'limits' | 'aside' | 'swipe' | null;

export interface ShortlistProps {
  data: FlowData;
  /** What the Travel DNA says for the choices a trip can change, and the way to save a trip's choice as the new default. */
  defaults: { who: string[]; bands: Bands; peak: number };
  onMakeDefault: (part: 'budget' | 'weather' | 'peak' | 'who') => void;
  input: ProfileInput;
  /** Taste-card swipes and sharpen answers kept apart: only sharpen answers count toward the unlock. */
  sharpenAnswered: number;
  seenCardIds: string[];
  /** The cards answered in the question step so far, with the skipped ones in seenCardIds: what the grouped questions count. */
  sharpenCardIds: string[];
  month: number | null;
  week: number;
  who: string[];
  bands: Bands;
  home: string | null;
  maxHours: number;
  careProps: CareHandlers;
  returning: boolean;
  /** The live questions (docs/matching-model.md): what the traveler picked, ticked and answered, and how to change it. */
  levels: Levels;
  /** The saved trips and what can be done with them. */
  trips: TripsApi;
  /** How each place does for each interest's chips and answers (loaded by the flow). */
  fits: MatchFitsByInterest;
  /** Opened with ?fresh=1: the one-time lessons play again. */
  fresh: boolean;
  /** "Where have you been?" picks: My stamps opens these regions' pages and folds the rest. Undefined = never asked. */
  been?: string[];
  /** The traveler's saved places and stamps, kept across trips; each tap is saved (except in a ?fresh=1 preview). */
  marks?: Marks;
  subs: Record<string, string[]>;
  qa: InterestAnswers;
  onAnswer: (interest: string, questionKey: string, picks: number[]) => void;
  onTick: (interest: string, chip: string) => void;
  /** The bar's Travel DNA percent, so the Travel DNA page shows the same number. */
  onMeter?: (percent: number) => void;
  onAddInterest: (interest: string) => void;
  onRemoveInterest: (interest: string) => void;
  onSharpenAnswer: (card: DnaCard, type: SwipeType) => void;
  onSharpenSkip: (card: DnaCard) => void;
  onSwipe: (card: DnaCard, type: SwipeType) => void;
  onWho: (k: string) => void;
  onBandPill: (dim: string, band: string) => void;
  onMonth: (m: number) => void;
  onWeek: (w: number) => void;
  /** Where you live (country, state or province, airport), how long the trip is, and the continents left in. */
  loc: HomeBundle;
  length: TripLength | null;
  continents: RegionKey[];
  /** The kinds of place left on (all of them when nothing is left out) and how to change them. */
  placeTypes: string[];
  onPlaceTypes: (next: string[]) => void;
  onLength: (l: TripLength | null) => void;
  onContinents: (next: RegionKey[]) => void;
  onMaxHours: (h: number) => void;
  /** Peak or off peak (a step from 0 to 4) and how to change it. */
  peak: number;
  onPeak: (step: number) => void;
  onNeedHome: () => void;
  onDna: () => void;
  /** The Travel DNA page as a sheet over the results, or null when closed; and the way to close it. */
  dnaSheet?: ReactNode | null;
  onCloseDna?: () => void;
  /** Points added for changes made on the Travel DNA page, shown on the corner figure (P123). */
  dnaBonus?: number;
  toast: (msg: string) => void;
}

/** The second real card in the list (ghost cards from a re-sort are skipped). */
const secondCard = (): HTMLElement | null => document.querySelectorAll<HTMLElement>('.results-list > .card-reveal article.card')[1] ?? null;

/** How many places the blurred list shows before it unlocks. */
const PREVIEW_PLACES = 10;

/** The list's helper tips (owner, 2 Dec 2026: Ping style, the list tips stop at the list, the place card has its own; no search tip). */
const LIST_TIPS: PingStep[] = [
  { key: 'sort', selector: '.lq-chipstick .quick-chip-row .ichip:nth-child(2)', accept: '.lq-chipstick .quick-chip-row .ichip', text: 'Tap an interest to sort your list by it', place: 'below' },
  // ^ Sits right under the interest pills, over the All / Saved / Hide visited row (design B2 since 16 Dec 2026; owner, 14 Dec 2026: the tips are
  // "weirdly low ... The row that says 'places visited, hide visited, show saved' is probably the best thing to hide"). This replaces
  // bug check two (7 Dec 2026), which had it clear that row and drop down over the first card.
  // On the second place, so the tip sits over the first card and never over the chip row (owner, 2 Dec 2026).
  { key: 'mark', selector: '.card-bookmark-btn', pick: () => secondCard()?.querySelector<HTMLElement>('.card-bookmark-btn') ?? null, accept: '.card-bookmark-btn', text: 'Save a place, or mark where you’ve been', place: 'above', clear: ['.results-list > .card-reveal:nth-of-type(2) article.card'] },
];

/** The same tips on Departures tickets (owner, 16 Dec 2026: "fix the helper tips now that the page works differently"): the ticket has no
 *  Visited/Save pop-up any more, so the stamp and the bookmark each get their own tip, both on the second ticket. */
const DP_LIST_TIPS: PingStep[] = [
  // P89 (owner, 17 Dec 2026): "try one where it's ABOVE the chips", then on the mockup: "yes, do this". Over the trip name, pointing down.
  { ...LIST_TIPS[0], place: 'above' },
  { key: 'stamp', selector: '.dp-pstamp-btn', pick: () => secondCard()?.querySelector<HTMLElement>('.dp-pstamp-btn') ?? null, accept: '.dp-pstamp-btn', text: 'Tap a stamp to mark a place you’ve been', place: 'above', clear: ['.results-list > .card-reveal:nth-of-type(2) article.card'] },
  { key: 'save', selector: '.dp-ticket .dp-save', pick: () => secondCard()?.querySelector<HTMLElement>('.dp-save') ?? null, accept: '.dp-ticket .dp-save', text: 'Tap the bookmark to save a place', place: 'above', clear: ['.results-list > .card-reveal:nth-of-type(2) article.card'] },
];

export function ShortlistScreen(p: ShortlistProps) {
  const { data, input } = p;
  const departures = useSkin() === 'departures';
  const settings = getOnboardingSettings();
  const [sheet, setSheet] = useState<SheetId>(null);
  const [tripOpen, setTripOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  // Set when a place was opened from another place's Similar places card, so it opens on About in the same month.
  const [arrived, setArrived] = useState<{ id: string; monthIdx: number } | null>(null);
  const [visited, setVisited] = useState<Record<string, boolean>>(() => Object.fromEntries((p.marks?.visited ?? []).map((id) => [id, true])));
  const [favorited, setFavorited] = useState<Record<string, boolean>>(() => Object.fromEntries((p.marks?.saved ?? []).map((id) => [id, true])));
  // Saved places and stamps belong to the traveler across trips (owner, 16 Dec 2026): each tap is stored at once. A preview saves nothing.
  // An unmarked place leaves the list and a re-marked one goes to its end, as in the database, so the stamps keep their stamped order (P91).
  const toggleVisited = (id: string) => { const on = !visited[id]; setVisited((v) => { const n = { ...v }; delete n[id]; if (on) n[id] = true; return n; }); if (!p.fresh) void setMark('visited', id, on); };
  const toggleFavorited = (id: string) => { const on = !favorited[id]; setFavorited((f) => ({ ...f, [id]: on })); if (!p.fresh) void setMark('saved', id, on); };
  const [swipeCard, setSwipeCard] = useState<DnaCard | null>(null);
  const [swipeCount, setSwipeCount] = useState(0);
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());

  const weights = useMemo(() => weightsFor(input), [input]);

  // The chips stick just under the top bar, so the page tells the style how tall that bar is.
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    const bar = root?.querySelector<HTMLElement>('.lq-sticky');
    if (!root || !bar) return;
    const set = () => root.style.setProperty('--lq-top-h', `${bar.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);

  // How each place does for the chips and answers of the interests the traveler has. The flow loads these as soon as the interests are picked, so they
  // are normally here before this screen shows; if a ticked chip still has to wait for them, the list waits too (up to 2.5 seconds), so it never
  // shows one order and then re-sorts by itself.
  const fits = p.fits;
  const interestKeys = useMemo(() => Object.keys(p.levels).filter((k) => data.setups[k]), [p.levels, data.setups]);
  const needsFits = interestKeys.some((k) => (p.subs[k]?.length ?? 0) > 0 || Object.keys(p.qa[k] ?? {}).length > 0);
  const fitsReady = !needsFits || interestKeys.every((k) => fits[k]);
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), 2500);
    return () => clearTimeout(t);
  }, []);
  const listReady = fitsReady || waited;
  // Answers that read the month (booking ahead, hot springs weather) use the month the list is ranked for: the one picked, else the current one (P13).
  const matchMonth = rankingMonth(p.month) - 1;
  const match = useMemo(() => liveMatch({ interests: interestKeys, setups: data.setups, fits, ticked: p.subs, qa: p.qa, month: matchMonth, settings: data.matchSettings }), [interestKeys, data.setups, fits, p.subs, p.qa, matchMonth, data.matchSettings]);
  // The trip settings: where flights start from, what the trip length does to far places, and which continents are left out.
  const origin = useMemo(() => originOf(p.loc), [p.loc.airport, p.loc.country, p.loc.sub]); // eslint-disable-line react-hooks/exhaustive-deps
  const adjust = useMemo(
    () => tripAdjust({ coords: data.coords, regions: data.regions, origin, length: p.length, continents: p.continents, settingTags: data.settingTags, placeTypes: p.placeTypes, settings: data.matchSettings }),
    [data.coords, data.regions, data.settingTags, origin, p.length, p.continents, p.placeTypes, data.matchSettings],
  );
  // What else matters (kids, food, language, mobility, how you travel): its own factor on each whole place, and places a firm item sets aside.
  const careFx = useMemo(() => careMatch({ care: p.careProps.care, facts: data.travelFacts, settings: data.matchSettings }), [p.careProps.care, data.travelFacts, data.matchSettings]);
  const placeFactors = useMemo(() => {
    const f: Record<string, number> = { ...adjust.factors };
    for (const [id, v] of Object.entries(careFx.factors)) f[id] = (f[id] ?? 1) * v;
    // A place none of whose kinds is still on sinks (keeps keepIfKindOff), it is not hidden (owner, 16 Dec 2026).
    for (const [id, v] of Object.entries(adjust.kindFactors)) f[id] = (f[id] ?? 1) * v;
    return f;
  }, [adjust.factors, careFx]);
  const isOut = useCallback((id: string) => adjust.leftOut.has(id) || !!careFx.hidden[id], [adjust.leftOut, careFx]);
  // Crowds & prices moves a score by how busy or quiet the month is for that place (neutral in the middle); it needs a month to mean anything.
  const seasonGain = peakGain(p.peak, data.matchSettings);
  // A trip with a full week in a second month is scored on both months (see lib/onboarding/trip-span.ts).
  const shares = useMemo(() => tripMonthShares(p.month, p.week, p.length), [p.month, p.week, p.length]);
  const rankedAll = useMemo(() => rankPlaces(data.destinations, weights, p.month, p.bands, match.factors, placeFactors, seasonGain, shares, data.matchSettings.keepIfBandMissed), [data.destinations, weights, p.month, p.bands, match.factors, placeFactors, seasonGain, shares, data.matchSettings.keepIfBandMissed]);
  const inView = useMemo(() => rankedAll.filter((r) => !isOut(r.d.id)), [rankedAll, isOut]);
  const limited = useMemo(() => applyFlightLimitFrom(inView, origin, p.maxHours, data.coords), [inView, origin, p.maxHours, data.coords]);
  const asideAll = useMemo(() => [...limited.aside, ...rankedAll.filter((r) => careFx.hidden[r.d.id] && !adjust.leftOut.has(r.d.id)).map((r) => ({ d: r.d, why: careFx.hidden[r.d.id] }))], [limited.aside, rankedAll, careFx, adjust.leftOut]);
  // Every place this trip hides, as one list: part of the world and kind of place, then the longest flight and firm needs (owner, 4 Dec 2026).
  const hiddenItems = useMemo(
    () => [
      ...rankedAll.filter((r) => adjust.leftOut.has(r.d.id)).map((r) => ({ id: r.d.id, name: r.d.name, why: HIDDEN_WHY.region })),
      ...limited.aside.map((a) => ({ id: a.d.id, name: a.d.name, why: HIDDEN_WHY.flight })),
      ...asideAll.filter((a) => !limited.aside.includes(a)).map((a) => ({ id: a.d.id, name: a.d.name, why: a.why })),
    ],
    [rankedAll, adjust.leftOut, asideAll, limited.aside],
  );

  const hiddenWhy = useMemo(() => Object.fromEntries(hiddenItems.map((h) => [h.id, h.why])), [hiddenItems]);

  // The place page's "City turned off" pill and its undo link (owner, 16 Dec 2026).
  const kindOffFor = (id: string) => {
    const off = adjust.kindsOff[id];
    if (!off) return undefined;
    return {
      labels: PLACE_TYPES.filter((t) => off.includes(t.key)).map((t) => t.label),
      keep: data.matchSettings.keepIfKindOff,
      onTurnOn: () => p.onPlaceTypes(ALL_PLACE_TYPES.filter((k) => kindsOrAll(p.placeTypes).includes(k) || off.includes(k))),
    };
  };

  /** The places that would be kept (best first) if the traveler's answers were these. */
  const keptWith = useCallback(
    (nextQa: InterestAnswers) => {
      const m = liveMatch({ interests: interestKeys, setups: data.setups, fits, ticked: p.subs, qa: nextQa, month: matchMonth, settings: data.matchSettings });
      return applyFlightLimitFrom(rankPlaces(data.destinations, weights, p.month, p.bands, m.factors, placeFactors, seasonGain, shares, data.matchSettings.keepIfBandMissed).filter((r) => !isOut(r.d.id)), origin, p.maxHours, data.coords).kept;
    },
    [interestKeys, data.setups, data.destinations, data.matchSettings, data.coords, fits, p.subs, weights, p.month, p.bands, placeFactors, isOut, origin, p.maxHours, seasonGain, shares],
  );
  const withAnswer = (interest: string, qkey: string, picks: number[]): InterestAnswers => ({ ...p.qa, [interest]: { ...(p.qa[interest] ?? {}), [qkey]: picks } });
  const nameOf = (k: string) => ({ icon: data.emojiOverrides[k] ?? interestByKey(k)?.icon ?? '•', label: interestByKey(k)?.label ?? k });

  function describeMove(interest: string, qkey: string, picks: number[]): string | null {
    const before = limited.kept.slice(0, 10).map((r) => r.d.id);
    const after = keptWith(withAnswer(interest, qkey, picks)).slice(0, 5);
    let best: { name: string; by: number } | null = null;
    after.forEach((r, i) => {
      const was = before.indexOf(r.d.id);
      const by = was - i;
      if (was < 0 || by === 0) return;
      if (!best || Math.abs(by) > Math.abs(best.by)) best = { name: r.d.name, by };
    });
    const b = best as { name: string; by: number } | null;
    return b ? `${b.name} moved ${b.by > 0 ? 'up' : 'down'} ${Math.abs(b.by)}` : null;
  }

  const marks = Object.values(visited).filter(Boolean).length + Object.values(favorited).filter(Boolean).length;
  const live = useLiveFlow({
    setups: data.setups,
    levels: p.levels,
    subs: p.subs,
    qa: p.qa,
    chips: data.chips,
    returning: p.returning,
    marks,
    onAnswer: p.onAnswer,
    onTick: p.onTick,
    onAddInterest: p.onAddInterest,
    onRemoveInterest: p.onRemoveInterest,
    describeMove,
  });
  const liveOn = live.applies;
  useEffect(() => { p.onMeter?.(live.percent); }, [live.percent]); // eslint-disable-line react-hooks/exhaustive-deps

  // "Reshuffles ~2 of your top 5": how many of the top five positions an answer would change, averaged over its options. Kept per state.
  const impactCache = useRef<{ sig: string; map: Map<string, string> }>({ sig: '', map: new Map() });
  function impactText(item: LiveItem): string {
    const sig = JSON.stringify([p.qa, p.subs, interestKeys, Object.keys(fits), p.month, p.bands, p.loc.airport, p.loc.country, p.loc.sub, p.length, p.continents, p.placeTypes, p.maxHours, p.peak, p.levels]);
    if (impactCache.current.sig !== sig) impactCache.current = { sig, map: new Map() };
    const id = `${item.interest}.${item.q.key}`;
    const hit = impactCache.current.map.get(id);
    if (hit) return hit;
    const base = limited.kept.slice(0, 5).map((r) => r.d.id);
    let total = 0;
    item.q.options.forEach((_, i) => {
      const top = keptWith(withAnswer(item.interest, item.q.key, [i])).slice(0, 5).map((r) => r.d.id);
      total += base.filter((x, n) => x !== top[n]).length;
    });
    const avg = total / Math.max(1, item.q.options.length);
    const text = avg >= 0.5 ? `Reshuffles ~${Math.max(1, Math.round(avg))} of your top 5` : 'Small effect on the list';
    impactCache.current.map.set(id, text);
    return text;
  }

  // Each answer's message ("Peru moved up 2") reaches the traveler as the same short note the rest of the flow uses.
  useEffect(() => { if (live.msg.text) p.toast(live.msg.text); }, [live.msg.n]); // eslint-disable-line react-hooks/exhaustive-deps

  const [visibleCount, setVisibleCount] = useState(20);
  const shownBase = liveOn && live.listShown ? limited.kept : limited.kept.slice(0, settings.shortlistPlaces);

  // The results page's own tools, back on the full list: re-sort by one interest, hide visited, show saved, search, the passport.
  const [pinnedChip, setPinnedChip] = useState<string | null>(null);
  const [hideVisited, setHideVisited] = useState(false);
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);
  const listWrapRef = useRef<HTMLDivElement>(null);
  // Changing the filter from further down the page starts the new list at its top again, with its first place just under the sticky header.
  const filterSig = `${pinnedChip}|${hideVisited}|${showWishlistOnly}`;
  const lastFilter = useRef(filterSig);
  useEffect(() => {
    if (lastFilter.current === filterSig) return;
    lastFilter.current = filterSig;
    const list = listWrapRef.current;
    const root = rootRef.current;
    if (!list || !root) return;
    const header = (root.querySelector<HTMLElement>('.lq-sticky')?.offsetHeight ?? 0) + (root.querySelector<HTMLElement>('.lq-chipstick')?.offsetHeight ?? 0);
    const target = list.getBoundingClientRect().top + window.scrollY - header - 8;
    if (window.scrollY > target) window.scrollTo({ top: Math.max(0, target) });
  }, [filterSig]);
  const [showStamps, setShowStamps] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  // The chips are exactly the interests the traveler starred as top (what they would build a trip around), never other picks and never ones worked
  // out from their budget, weather or companions. Only when they starred none do their picked interests stand in, so the row is not empty.
  const chipSliders = useMemo(() => {
    const ordered = orderedByLevel(p.levels);
    const tops = ordered.filter((k) => p.levels[k] === 'top');
    return (tops.length ? tops : ordered.slice(0, 5)).flatMap((k) => SLIDERS.filter((x) => x.key === k));
  }, [p.levels]);
  const myInterestKeys = useMemo(() => chipSliders.map((x) => x.key), [chipSliders]);
  const toolsOn = liveOn && live.listShown;
  const matchFactors = match.factors;
  const shown = useMemo(() => {
    if (!toolsOn) return shownBase;
    let list = shownBase;
    if (hideVisited) list = list.filter((r) => !visited[r.d.id]);
    if (showWishlistOnly) list = list.filter((r) => favorited[r.d.id]);
    if (pinnedChip) {
      const monthIdx = rankingMonth(p.month) - 1;
      list = sortByInterest(list, pinnedChip, monthIdx, matchFactors);
    }
    return list;
  }, [toolsOn, shownBase, hideVisited, showWishlistOnly, visited, favorited, pinnedChip, p.month, matchFactors]);
  // Search reads the same order as the list on screen: sorted by the picked interest when one is picked (owner, 17 Dec 2026, on the search
  // finding "Search gives a different rank and score than the list": "yes, for sure!").
  const searchRanked = useMemo(
    () => {
      if (!toolsOn || !pinnedChip) return limited.kept;
      const byId = new Map(limited.kept.map((r) => [r.d.id, r]));
      return sortByInterest(limited.kept, pinnedChip, rankingMonth(p.month) - 1, matchFactors).map((x) => ({ ...byId.get(x.d.id)!, s: x.s }));
    },
    [toolsOn, pinnedChip, limited.kept, p.month, matchFactors],
  );
  const visitedCount = Object.values(visited).filter(Boolean).length;
  // The Saved tab counts the saved places this trip's list holds (a saved place hidden by the trip's settings would not show).
  const savedInList = shownBase.filter((r) => favorited[r.d.id]).length;
  // Hide visited greys out the same way: it counts only stamped places this trip's list holds (owner, 16 Dec 2026: "Saved tab grays out if
  // nothing is saved, hide visited should similarly gray out if nothing is marked as visited"; stamps kept from other trips hide nothing here).
  const visitedInList = shownBase.filter((r) => visited[r.d.id]).length;

  // The two lessons (re-sort by an interest, mark where you have been) play in a window over the list once it has unlocked, so nothing on the page
  // itself moves. A returning traveler who has not seen them gets the same window once, when the list first settles.
  const [howExtra, setHowExtra] = useState(false);
  useEffect(() => {
    if (!p.fresh) return;
    try { window.localStorage.removeItem(ONBOARDING_SEEN_KEY); window.localStorage.removeItem(PLACE_TIPS_SEEN_KEY); } catch { /* storage blocked: the lesson may simply replay */ }
  }, [p.fresh]);
  useEffect(() => {
    if (!toolsOn || !listReady || live.fill !== 'none' || live.teaser !== 'off' || openId || shown.length === 0) return;
    let seen = false;
    try { seen = window.localStorage.getItem(ONBOARDING_SEEN_KEY) === '1'; } catch { /* storage blocked */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!seen) setHowExtra(true);
  }, [toolsOn, listReady, live.fill, live.teaser, openId, shown.length]);
  const howOpen = live.teaser === 'on' || howExtra;
  function closeHow() {
    try { window.localStorage.setItem(ONBOARDING_SEEN_KEY, '1'); } catch { /* storage blocked */ }
    setHowExtra(false);
    live.closeTeaser();
  }

  function selectSearchResult(id: string) {
    const idx = shown.findIndex((r) => r.d.id === id);
    if (idx < 0) {
      if (rankedAll.some((r) => r.d.id === id)) setOpenId(id);
      return;
    }
    setVisibleCount((v) => Math.max(v, idx + 1));
    setHighlightedId(id);
  }
  useEffect(() => {
    if (!highlightedId) return;
    const el = cardRefs.current.get(highlightedId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const t = setTimeout(() => setHighlightedId(null), 1700);
    return () => clearTimeout(t);
  }, [highlightedId]);
  // No scroll at the unlock any more: the blurred top ten were already in view, and they clear where they are (owner, 2 Dec 2026).
  const question = useMemo(
    () => pickQuestion({ input, cards: data.cards, seenCardIds: p.seenCardIds, askedCardIds: [...p.sharpenCardIds, ...p.seenCardIds], destinations: data.destinations, month: p.month }),
    [input, data.cards, p.seenCardIds, p.sharpenCardIds, data.destinations, p.month],
  );
  const locked = isShortlistLocked({ answered: p.sharpenAnswered, hasQuestion: !!question, returning: p.returning });
  const dnaState = useMemo(() => dnaStateFor(input, data.dimensions), [input, data.dimensions]);
  const calibration = Math.round(computeDisplayCalibrationPercent(dnaState, data.cards));
  const openEntry = openId ? rankedAll.find((r) => r.d.id === openId) : undefined;

  /** The place that moved furthest (up is positive) if this answer were given, for the message after an answer. */
  function moverFor(card: DnaCard, type: SwipeType): { name: string; by: number } | null {
    const before = limited.kept.map((r) => r.d.id);
    const nextInput: ProfileInput = { ...input, answers: [...input.answers, { card, type } as Answer] };
    const after = applyFlightLimitFrom(rankPlaces(data.destinations, weightsFor(nextInput), p.month, p.bands, match.factors, placeFactors, seasonGain, shares, data.matchSettings.keepIfBandMissed).filter((r) => !isOut(r.d.id)), origin, p.maxHours, data.coords).kept.slice(0, 10);
    let best = null as { name: string; by: number } | null;
    after.forEach((r, i) => {
      const was = before.indexOf(r.d.id);
      if (was < 0) return;
      const by = was - i;
      if (!best || Math.abs(by) > Math.abs(best.by)) best = { name: r.d.name, by };
    });
    return best;
  }

  function answer(card: DnaCard, type: SwipeType) {
    const answered = p.sharpenAnswered + 1;
    const mover = moverFor(card, type);
    p.onSharpenAnswer(card, type);
    const said = answerMessage({ answered, locked: isShortlistLocked({ answered, hasQuestion: true, returning: p.returning }), mover });
    if (said) p.toast(said);
  }

  function openSwipes() {
    setSwipeCount(0);
    setSwipeCard(chooseNextCard(dnaState, data.cards, data.domains));
    setSheet('swipe');
  }
  function swipe(type: SwipeType) {
    if (!swipeCard) return;
    const card = swipeCard;
    const mover = moverFor(card, type);
    p.onSwipe(card, type);
    const n = swipeCount + 1;
    setSwipeCount(n);
    if (n >= settings.shortlistPlaces) {
      setSheet(null);
      setSwipeCard(null);
      p.toast(mover && mover.by !== 0 && !locked ? `${mover.name} moved ${mover.by > 0 ? 'up' : 'down'} ${Math.abs(mover.by)}` : 'Your taste is in');
    } else {
      const next = { ...dnaState, answeredCardIds: [...dnaState.answeredCardIds, card.id], swipeCount: dnaState.swipeCount + 1 };
      setSwipeCard(chooseNextCard(next, data.cards, data.domains));
    }
  }

  const whenLabel = p.month == null ? rankedForLabel() : MONTHS[p.month] + (p.week ? ` · week ${p.week}` : '');
  const whoLabel = p.who.length ? p.who.map((k) => COMPANIONS.find((c) => c.key === k)?.label ?? k).join(' + ') : 'Who?';
  const bandLabel = (dim: string, any: string) => (isNarrowed(p.bands, dim) ? p.bands[dim].map((b) => BAND_DIMENSIONS.find((d) => d.key === dim)!.bands.find((x) => x.key === b)!.label).join(' / ') : any);
  const home = airportByCode(p.home);
  const nCare = careCount(p.careProps.care, p.bands);

  const tripValues = { month: p.month, week: p.week, length: p.length, continents: p.continents, placeTypes: p.placeTypes, who: p.who, bands: p.bands, loc: p.loc, maxHours: p.maxHours, peak: p.peak, careProps: p.careProps };
  const placeNames = useMemo(() => Object.fromEntries(data.destinations.map((d) => [d.id, d.name])), [data.destinations]);
  const inViewIds = useMemo(() => new Set(inView.map((r) => r.d.id)), [inView]);
  const tripCount = tripSetCount(tripValues);
  const sameSet = (a: readonly string[] | undefined, b: readonly string[] | undefined) => [...(a ?? [])].sort().join('|') === [...(b ?? [])].sort().join('|');
  const defaultsDiff = { budget: !sameSet(p.bands.budget, p.defaults.bands.budget), weather: !sameSet(p.bands.weather, p.defaults.bands.weather), peak: p.peak !== p.defaults.peak, who: !sameSet(p.who, p.defaults.who) };
  const lockedNow = liveOn ? !live.unlocked : locked;
  const barChips = (
    <div className="ob2-bar">
      <button type="button" className="ob2-chip" onClick={() => setSheet('when')}>{whenLabel}</button>
      <button type="button" className="ob2-chip" onClick={() => setSheet('who')}>{whoLabel}</button>
      <button type="button" className="ob2-chip" onClick={() => setSheet('bands')}>{bandLabel('budget', 'Any budget')}</button>
      <button type="button" className="ob2-chip" onClick={() => setSheet('bands')}>{bandLabel('weather', 'Any weather')}</button>
      {home ? (
        <button type="button" className="ob2-chip firm" onClick={() => setSheet('limits')}>
          From {home.code}
          {p.maxHours ? ` · under ${p.maxHours}h` : ''}
        </button>
      ) : (
        <button type="button" className="ob2-chip" onClick={() => setSheet('limits')}>+ Flying from…</button>
      )}
      <button type="button" className="ob2-chip" onClick={() => setSheet('care')}>{nCare ? `What matters · ${nCare}` : '+ What matters'}</button>
    </div>
  );
  const boxCtx = { flow: live, setups: data.setups, levels: p.levels, subs: p.subs, qa: p.qa, chips: data.chips, nameOf, impactText, onTick: p.onTick, onManage: p.onDna };

  return (
    <div className={liveOn ? 'lq' : undefined} ref={rootRef}>
      {liveOn ? (
        <div className="ob2-top shortlist lq-sticky">
          <button type="button" className="lq-tnbtn" onClick={() => setTripOpen(true)} aria-haspopup="dialog" aria-label={`${p.trips.active.name}. Your trip settings${tripCount ? `, ${tripCount} set` : ''}`}>
            <span className="lq-tntx">
              {/* The pencil sits right after the trip name on line 1, sized to the name (owner, 30 Nov 2026). */}
              <span className="lq-tnl1">
                <b>{p.trips.active.name}</b>
                <span className="lq-tnedit" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10.6 2.6a1.6 1.6 0 0 1 2.3 2.3L5.4 12.4 2.5 13.5l1.1-2.9z" /><path d="M9.5 3.7l2.3 2.3" /></svg>
                </span>
              </span>
              {tripLineNeeded(p.trips.active, tripCount) && <small>{tripSummary(p.trips.active, (l) => TRIP_LENGTHS.find((x) => x.key === l)!.label, (k) => REGION_LABELS[k])}{tripCount > 0 ? ` · ${tripCount} ${tripCount === 1 ? 'setting' : 'settings'}` : ''}</small>}
            </span>
          </button>
          <div className="lq-topbtns">
            {/* My stamps: a globe beside the DNA meter (owner, 16 Dec 2026: "the passport icon to a globe or map", on design B2), in place of the
                old "places visited" counter in the row under the pills. Every item on this top row sits on the trip name's line. */}
            {toolsOn && (
              <button type="button" className="lq-globe" onClick={() => setShowStamps(true)} aria-label={`My stamps: ${visitedCount} ${visitedCount === 1 ? 'place' : 'places'} you've been`}>
                <span aria-hidden="true">🌍</span>
              </button>
            )}
            <button type="button" className={`lq-prof dnab${live.open ? ' open' : ''}${live.pulse ? ' pulse' : ''}${live.moreToDo ? ' ask' : ''}`} onClick={live.toggleBox} aria-expanded={live.open} aria-label={`${live.open ? 'Collapse' : 'Open'} your Travel DNA questions`}>
              {/* The one Travel DNA badge, the same wherever it sits top right (P116): the % on flip tiles, flapping up as it climbs. */}
              <DnaFigure pct={Math.min(100, live.percent + (p.dnaBonus ?? 0))} />
              <i className="dot" />
            </button>
          </div>
        </div>
      ) : (
        <div className="ob2-top shortlist">
          <div className="ob2-brand">Your shortlist</div>
          <button type="button" className="ob2-prof" onClick={p.onDna} aria-label="Your Travel DNA">
            <span aria-hidden="true">🧬</span>
            <small>{calibration}%</small>
          </button>
        </div>
      )}
      <div className="ob2-scr">
        {liveOn ? (
          <>
            <QuestionBox ctx={boxCtx} />
            <div className="lq-listhead res-scope">
            <div className="lq-lh">
              <b>Your places</b>
              {/* No month-and-count line once the list is open (owner, 13 Dec 2026: "ditch that"; both looks since 15 Dec 2026, review B6:
                  the trip line above already gives the month), and no "Sharpening your list" line before it opens ("Remove 3"). */}
              {toolsOn && (
                <button type="button" className={`results-icon-btn${searchOpen ? ' on' : ''}`} aria-label={searchOpen ? 'Close search' : 'Search places'} aria-expanded={searchOpen} onClick={() => setSearchOpen((o) => !o)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.3" y2="16.3" /></svg>
                </button>
              )}
            </div>
            {toolsOn && <SearchBox destinations={data.destinations} ranked={searchRanked} rankedAll={rankedAll} onSelectResult={selectSearchResult} expanded={searchOpen} hiddenWhy={hiddenWhy} />}
            </div>
            {toolsOn && (
              <>
                {/* The interest chips stay under the top bar while the list scrolls; the heading above and the visited counter below scroll away. */}
                <div className="lq-chipstick res-scope">
                  <div className="quick-chip-row-wrap">
                    <div className="quick-chip-row">
                      <InterestChip emoji="🧬" label="My Interests" active={pinnedChip === null} onClick={() => setPinnedChip(null)} />
                      {chipSliders.map((x) => (
                        <InterestChip
                          key={x.key}
                          emoji={data.emojiOverrides[x.key] ?? x.icon}
                          label={shortInterestLabel(x.label, data.shortNames[x.key])}
                          fullLabel={x.label}
                          active={pinnedChip === x.key}
                          onClick={() => setPinnedChip(x.key)}
                        />
                      ))}
                    </div>
                    <div className="quick-chip-row-fade" aria-hidden />
                  </div>
                </div>
                {/* Design B2 (owner, 16 Dec 2026: "Use the middle option"): All and Saved as underlined tabs with counts, and Hide visited as a switch.
                    With nothing saved or stamped yet, Saved and the switch are greyed out, not hidden (owner, 22 Oct 2026). */}
                <div className="lq-statswrap res-scope">
                  <div className="lq-tabs">
                    <span className="lq-tabset" role="group" aria-label="Which places">
                      <button type="button" className="lq-tab" aria-pressed={!showWishlistOnly} onClick={() => setShowWishlistOnly(false)}>
                        All <small>{shownBase.length}</small>
                      </button>
                      <button type="button" className="lq-tab" aria-pressed={showWishlistOnly} disabled={savedInList === 0 && !showWishlistOnly} onClick={() => setShowWishlistOnly(true)}>
                        Saved <small>{savedInList}</small>
                      </button>
                    </span>
                    <label className={`lq-hidev${visitedInList === 0 && !hideVisited ? ' off' : ''}`}>
                      Hide visited
                      <button type="button" role="switch" className="lq-vtoggle" aria-checked={hideVisited} aria-label="Hide visited" disabled={visitedInList === 0 && !hideVisited} onClick={() => setHideVisited((v) => !v)} />
                    </label>
                  </div>
                </div>
              </>
            )}
          </>
        ) : (
          <>
            {barChips}
            <div className="ob2-sharp">
              <span>{calibration < 35 ? 'First pass' : 'Sharpness'}</span>
              <div className="m"><i style={{ width: `${calibration}%` }} /></div>
              <b>{calibration}%</b>
            </div>
            {locked && (
              <div className="ob2-unl">
                <span aria-hidden="true">🔒</span>
                <div className="ut">
                  <b>Answer {settings.unlockQuestions} quick questions to unlock your full list</b>
                  <div className="m"><i style={{ width: `${(p.sharpenAnswered / settings.unlockQuestions) * 100}%` }} /></div>
                </div>
                <strong>{p.sharpenAnswered}/{settings.unlockQuestions}</strong>
              </div>
            )}
            <SharpenCard question={question} onAnswer={(t) => question && answer(question.card, t)} onSkip={() => question && p.onSharpenSkip(question.card)} />
          </>
        )}
        <div ref={listWrapRef} style={{ position: 'relative' }} className={`ob2-tz res-scope ${!liveOn && locked ? 'lock' : ''}${liveOn && live.fill === 'hold' ? ' lq-hold-new' : ''}`}>
          {!listReady ? (
            <div className="lq-wait" role="status">Ranking places for you…</div>
          ) : liveOn && !live.listShown ? (
            // Before the unlock: the top ten, blurred, shuffling with each answer (owner, 2 Dec 2026, "Results reveal" #1).
            <BlurredPreview
              rows={limited.kept.slice(0, PREVIEW_PLACES).map((r) => ({ id: r.d.id, name: r.d.name, emoji: r.d.emoji ?? '', score: r.s, region: r.d.region ?? '' }))}
              answers={live.j}
              clearing={live.unlocked}
              gatePct={live.gatePct}
              remaining={live.remaining}
            />
          ) : (
          <ResultsList
            ranked={shown}
            visibleCount={liveOn && live.listShown ? visibleCount : shown.length}
            onShowMore={() => setVisibleCount((v) => v + 20)}
            highlightedId={highlightedId}
            cardRefs={cardRefs}
            visited={visited}
            favorited={favorited}
            onOpenDetail={setOpenId}
            // A save or a stamp no longer ends the tips: the stamp is tip 2's own tap, and ending them there skipped tip 3, the bookmark,
            // whenever the tips came with the unlock (owner, 18 Dec 2026: "seems like half the time the tip 3 (bookmark flag) tip does not
            // play", P125). The tips end on their own after the last one, or with Skip tips.
            onToggleFavorited={(id) => toggleFavorited(id)}
            onToggleVisited={(id) => toggleVisited(id)}
            filterKey={`${hideVisited}:${showWishlistOnly}`}
            cardsRevealed
          />
          )}
        </div>
        {lockedNow ? (
          liveOn ? null : <button type="button" className="ob2-seeall off" disabled>
            <span className="tx">
              <b>🔒 See {limited.kept.length} places that fit your criteria</b>
              <span>Answer {liveOn ? live.remaining : questionsToUnlock(p.sharpenAnswered)} more question{(liveOn ? live.remaining : questionsToUnlock(p.sharpenAnswered)) === 1 ? '' : 's'} to unlock</span>
            </span>
          </button>
        ) : liveOn && live.listShown && visibleCount < shown.length ? (
          // The old results page is retired (owner, 22 Nov 2026) and the home address sends travelers back here, so this button used to save the
          // Travel DNA and return to this same list (bug found 4 Dec 2026). It now opens the rest of this list, and saves nothing.
          <button type="button" className="ob2-seeall" onClick={() => setVisibleCount(shown.length)}>
            <span className="tx">
              <b>See all {shown.length} places that fit your criteria</b>
            </span>
            <i aria-hidden="true">›</i>
          </button>
        ) : null}
        <HiddenPlaces items={hiddenItems} />
      </div>
      {/* "Teach us your taste" swipes are off for now (owner, 30 Nov 2026); set SHOW_TASTE_SWIPES to bring the button back. The "Save to my
          Travel DNA" button is gone: the Travel DNA saves itself (owner, 17 Dec 2026, P98). */}
      {SHOW_TASTE_SWIPES && (
        <div className="ob2-foot lq-foot">
          <button type="button" className="ob2-btn ghost" onClick={openSwipes}>
            Teach us your taste ({settings.shortlistPlaces} swipes)
          </button>
        </div>
      )}

      {p.dnaSheet && (
        <div className="ob2-sbg" onClick={(e) => e.target === e.currentTarget && p.onCloseDna?.()}>
          <div className="ob2-sheet lq-dnasheet" role="dialog" aria-modal="true" aria-label="Your Travel DNA">
            {p.dnaSheet}
          </div>
        </div>
      )}
      {tripOpen && (
        <TripSheet
          v={tripValues}
          h={{ onMonth: p.onMonth, onWeek: p.onWeek, onLength: p.onLength, onContinents: p.onContinents, onPlaceTypes: p.onPlaceTypes, onWho: p.onWho, onBandPill: p.onBandPill, onMaxHours: p.onMaxHours, onPeak: p.onPeak, onNeedHome: p.onNeedHome }}
          placeCount={limited.kept.length}
          adjust={adjust}
          names={placeNames}
          inScope={inViewIds}
          api={p.trips}
          defaultsDiff={defaultsDiff}
          onMakeDefault={p.onMakeDefault}
          onClose={() => setTripOpen(false)}
        />
      )}
      {sheet === 'who' && (
        <Sheet onClose={() => setSheet(null)}>
          <h3>Who’s going?</h3>
          <div className="ob2-otp">
            {COMPANIONS.map((c) => (
              <button key={c.key} type="button" className={`ob2-opill ${p.who.includes(c.key) ? 'on' : ''}`} aria-pressed={p.who.includes(c.key)} onClick={() => p.onWho(c.key)}>
                {c.label}
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {sheet === 'when' && (
        <Sheet onClose={() => setSheet(null)}>
          <h3>When?</h3>
          <div className="ob2-chips">
            {MONTHS.map((m, j) => (
              <button key={m} type="button" className={`ob2-chip ${p.month === j ? 'on' : ''}`} aria-pressed={p.month === j} onClick={() => p.onMonth(j)}>
                {m}
              </button>
            ))}
          </div>
          {p.month != null && (
            <div className="ob2-chips">
              {WEEKS.map((w, j) => (
                <button key={w} type="button" className={`ob2-chip ${p.week === j ? 'on' : ''}`} aria-pressed={p.week === j} onClick={() => p.onWeek(j)}>
                  {w}
                </button>
              ))}
            </div>
          )}
        </Sheet>
      )}
      {sheet === 'bands' && (
        <Sheet onClose={() => setSheet(null)}>
          <OpenToCard dims={['budget', 'weather', 'vibe', 'physical']} bands={p.bands} onToggle={p.onBandPill} />
        </Sheet>
      )}
      {sheet === 'care' && (
        <Sheet onClose={() => setSheet(null)}>
          <h3>What matters when you choose?</h3>
          <CareAccordion {...p.careProps} bare open />
        </Sheet>
      )}
      {sheet === 'limits' && (
        <Sheet onClose={() => setSheet(null)}>
          <h3>Your limits</h3>
          <div className="ob2-lbl">Flying from</div>
          <HomeLocation {...p.loc} />
        </Sheet>
      )}
      {sheet === 'swipe' && swipeCard && (
        <Sheet onClose={() => setSheet(null)} done={false}>
          <div className="ob2-sg">Card {swipeCount + 1} of {settings.shortlistPlaces}</div>
          <TasteCard card={swipeCard} onAnswer={swipe} />
          <button type="button" className="ob2-link" onClick={() => setSheet(null)}>
            Stop here
          </button>
        </Sheet>
      )}
      {openEntry && (
        <div className="res-scope"><DestinationDetailSheet
          key={openEntry.d.id}
          dest={openEntry.d}
          weights={weights}
          emojiOverrides={data.emojiOverrides}
          shortNames={data.shortNames}
          bands={p.bands}
          selectedStyles={{}}
          factors={match.factors}
          adjust={{ peakGain: p.month == null ? 0 : seasonGain, bandKeep: data.matchSettings.keepIfBandMissed, placeFactor: placeFactors[openEntry.d.id] ?? 1, shares: p.month == null ? undefined : shares, tripReasons: p.length && adjust.factors[openEntry.d.id] != null ? [farForLabel(p.length)] : [] , kindOff: kindOffFor(openEntry.d.id) }}
          notes={match.notes[openEntry.d.id]}
          interestKeys={myInterestKeys}
          month={p.month == null ? new Date().getMonth() + 1 : p.month + 1}
          visited={!!visited[openEntry.d.id]}
          onToggleVisited={() => toggleVisited(openEntry.d.id)}
          favorited={!!favorited[openEntry.d.id]}
          onToggleFavorited={() => toggleFavorited(openEntry.d.id)}
          onClose={() => { setArrived(null); setOpenId(null); }}
          places={data.destinations}
          visitedIds={visited}
          onOpenPlace={(id, monthIdx) => { if (!rankedAll.some((r) => r.d.id === id)) return false; setArrived({ id, monthIdx }); setOpenId(id); return true; }}
          arrived={arrived && arrived.id === openEntry.d.id ? arrived : undefined}
          similarTieGap={data.matchSettings.similarTieGap}
        /></div>
      )}
      {showStamps && <div className="res-scope"><StampsSheet destinations={data.destinations} visited={visited} coords={data.coords} regions={data.regions} been={p.been} onToggleVisited={(id) => toggleVisited(id)} onClose={() => setShowStamps(false)} /></div>}
      {liveOn && howOpen && !openId && !showStamps && <PingTips steps={departures ? DP_LIST_TIPS : LIST_TIPS} onDone={closeHow} />}
      {/* Departures: the unlock is a slate strip, the quiz box's colour, its lamp turning green and its words lighting up and going dark like
          "Your Travel DNA is updated", then it goes (owner, 18 Dec 2026, from the round 2 mockups: "let's do a slate strip, but it just says
          "list unlocked" with a similar effect as the "dna logged" or whatever from the intro animation. and the lamp turns green, and it
          disappears", P124). It replaces the yellow pill, which looked like the My Interests pill. */}
      {liveOn && departures && live.pop.on && (
        <div className="dp-unlock" role="status" aria-live="polite">
          <span className="dp-unlock-lamp" aria-hidden="true" />
          <span className="dp-unlock-t">List unlocked</span>
        </div>
      )}
      {liveOn && !departures && (
        <div className={`lq-pop${live.pop.on ? ' show' : ''}`} role="status" aria-live="polite">
          {OPEN_LOCK}
          <span>{live.pop.text}</span>
        </div>
      )}
    </div>
  );
}
