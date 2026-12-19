'use client';

import type { Marks } from '@/app/onboarding-v2/marks-actions';
import { setPlaceLocations } from '@/lib/places/locations';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveTravelProfile } from '@/app/onboarding-v2/actions';
import { fromTravelProfile, toTravelProfile, type FlowChoices, type InterestAnswers, type TravelProfile } from '@/lib/onboarding/profile';
import { chooseNextCard } from '@/lib/dna/selection';
import type { DnaCard, SwipeType } from '@/lib/dna/types';
import { dnaStateFor, weightsFor, type Answer, type ProfileInput } from '@/lib/onboarding/bridge';
import { rankPlaces } from '@/lib/onboarding/shortlist';
import { useSkin } from '@/lib/skin';
import { startingInterests, topsFromVibes } from '@/lib/onboarding/vibe-interests';
import { DEFAULT_PEAK } from '@/lib/onboarding/peak';
import type { FlowData } from './FlowData';
import './onboarding-v2.css';
import { afterSkippedInterests, backTarget, buildPath, chapterMarks, chooseDoor, isTripScreen, emptyDoors, nextScreen, type DoorKey, type Doors, type FlowMode, type ScreenId } from '@/lib/onboarding/path';
import { getOnboardingSettings } from '@/lib/onboarding/settings';
import { pickerGroups, setInterestEmojiOverrides } from '@/lib/onboarding/interests';
import { orderedByLevel, setLevel, togglePick, toggleSpecific, toggleTop, type Levels } from '@/lib/onboarding/levels';
import { dnaRows, dnaTagGroups, dnaTags, dnaWelcome } from '@/lib/onboarding/dna-rows';
import { interestByKey } from '@/lib/onboarding/interests';
import { shownDnaPercent } from '@/lib/onboarding/live-questions';
import { allBands, clearCare, setCareFirm, toggleBandChoice, toggleBandPill, toggleCareOption, toggleInList, resetBand, type Bands, type CareItem, type CareState } from '@/lib/onboarding/care';
import { useUnits } from '@/components/UnitsProvider';
import { loadMatchFits } from '@/app/onboarding-v2/actions';
import type { MatchFitsByInterest } from '@/lib/onboarding/live-factors';
import { ELSEWHERE, type HomeBundle } from './HomeLocation';
import { HOME_COUNTRIES } from '@/lib/onboarding/origin';
import type { TripLength } from '@/lib/onboarding/trip-length';
import type { RegionKey } from '@/lib/onboarding/regions';
import { effectiveTrip, type Trip } from '@/lib/onboarding/trips';
import { useTrips, type TripDefaults } from './live/useTrips';
import { TopBar } from './TopBar';
import { Toast } from './Toast';
import { TopLimitModal } from './TopLimitModal';
import { DoorScreen } from './screens/DoorScreen';
import { INTRO_DNA_PERCENT, IntroScreen } from './screens/IntroScreen';
import { PlaceholderScreen } from './screens/PlaceholderScreen';
import { LoveScreen } from './screens/LoveScreen';
import { RankScreen } from './screens/RankScreen';
import { WhenScreen } from './screens/WhenScreen';
import { EssentialsScreen, type CareHandlers } from './screens/EssentialsScreen';
import { DnaBasicsScreen } from './screens/DnaBasicsScreen';
import { VibesScreen } from './screens/VibesScreen';
import { MAX_VIBES, peakAfterVibes, vibeBandsAfterVibes } from '@/lib/onboarding/vibes';
import { BAND_DIMENSIONS } from '@/lib/scoring/constants';
import { CardsScreen } from './screens/CardsScreen';
import { ShortlistScreen } from './screens/ShortlistScreen';
import { BeenScreen } from './screens/BeenScreen';
import { BEEN_TITLE, cleanBeen } from '@/lib/onboarding/been';
import { GlobeMoment, type NextUp } from './GlobeMoment';
import { SCRAMBLE_CLARITY } from './DpBoard';
import { HandoffScreen } from './screens/HandoffScreen';
import { kindsOrAll, kindsToSave } from '@/lib/onboarding/place-types';
import { DNA_HANDOFF_PERCENT, DNA_PREFERENCES_PERCENT, DNA_START_PERCENT } from './live/useLiveFlow';
import { DnaPage } from './screens/DnaPage';
import { SavedScreen } from './screens/SavedScreen';
import { KIDS_ITEM } from './KidsAges';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { RESUME_KEY, decodeResume, encodeResume, screenToSave, shouldResume } from '@/lib/onboarding/resume';

/**
 * The new onboarding flow (docs/onboarding-v2/SPEC.md). Built beside the old one, reached only through /onboarding-v2 while the switch
 * is on. Every screen is built; a returning traveler starts at the welcome (or, from "Review Travel DNA", at the Travel DNA page).
 */
export interface FlowEntry {
  /** What this traveler saved last time, or null for a new one. */
  saved: TravelProfile | null;
  /** First name, when the traveler has one on file. */
  name: string | null;
  /** True when opened from "Review Travel DNA": straight to the Travel DNA page. */
  review: boolean;
  /** True when a returning traveler is sent straight to their list (the home address does this). */
  list: boolean;
  /** Opened with ?fresh=1 (testing): the one-time lessons play again. */
  fresh: boolean;
  /** The traveler's saved trips, the most recently saved first. */
  trips: Trip[];
  /** The traveler's saved places and stamps, kept across trips (marks-actions.ts). */
  marks?: Marks;
}

/** The screens where the traveler picks preferences: finishing the last of them is what plays the globe moment before the list. */
/** The "Next up" line on the animation before the trip questions (owner, 2 Dec 2026). */
const TRIP_NEXT = 'Tell us about the trip you’re thinking about';

/** How long the Travel DNA waits after a change before saving itself (P98). */
export const AUTO_SAVE_MS = 1200;

const PREFERENCE_SCREENS: ScreenId[] = ['door', 'intro', 'when', 'love', 'rank', 'essentials', 'vibes', 'been'];

export function OnboardingV2Flow({ data, entry }: { data: FlowData; entry: FlowEntry }) {
  const router = useRouter();
  // The admin's emoji for each interest, applied before any screen reads an interest's icon (a state initializer runs once, ahead of the children).
  useState(() => setInterestEmojiOverrides(data.emojiOverrides));
  // Where each place is (for the stamps), registered the same way before any screen draws one.
  useState(() => setPlaceLocations(data.locations));
  const chips = data.chips;
  // A returning traveler's choices from last time (answers whose card no longer exists are dropped).
  // The longest-flight question is gone (flights are worked out from where you live and the trip length), so a limit saved earlier no longer applies.
  const start: FlowChoices | null = useMemo(() => (entry.saved ? { ...fromTravelProfile(entry.saved, data.cards), maxHours: 0 } : null), [entry.saved, data.cards]);
  /** What the profile says for the choices a trip can change: the defaults every trip inherits. */
  const [defaults, setDefaults] = useState<TripDefaults>(() => ({ who: start?.who ?? [], bands: start?.bands ?? allBands(), care: start?.care ?? {}, peak: start?.peak ?? DEFAULT_PEAK, placeTypes: start?.placeTypes ?? [] }));
  // The most recently saved trip is the one open; its settings are laid over the profile's defaults.
  const openTrip = entry.trips[0] ?? null;
  const openEff = openTrip ? effectiveTrip(defaults, openTrip) : null;
  const [returning, setReturning] = useState(!!entry.saved);
  const [mode, setMode] = useState<FlowMode>('trip');
  const [doors, setDoors] = useState<Doors>(emptyDoors());
  const [screen, setScreen] = useState<ScreenId>(entry.saved ? (entry.review ? 'dnasum' : entry.list ? 'results' : 'welcome') : 'door');
  const firstGroup = pickerGroups()[0].name;
  const [levels, setLevels] = useState<Levels>(start?.levels ?? {});
  const [subs, setSubs] = useState<Record<string, string[]>>(start?.subs ?? {});
  /** Answers to the interests' own questions (docs/matching-model.md), saved with the profile. */
  const [qa, setQa] = useState<InterestAnswers>(start?.qa ?? {});
  const [group, setGroup] = useState(firstGroup);
  const [seen, setSeen] = useState<Record<string, boolean>>({ [firstGroup]: true });
  const [topPopup, setTopPopup] = useState(false);
  const [month, setMonth] = useState<number | null>(openTrip ? openTrip.month : (start?.month ?? null));
  const [week, setWeek] = useState(openTrip ? openTrip.week : (start?.week ?? 0));
  const [who, setWho] = useState<string[]>(openEff ? openEff.who : (start?.who ?? []));
  // What the traveler had set when they arrived: the welcome screen offers it back as "Same as last time".
  const [lastTime] = useState(() => (entry.saved ? { month: openTrip ? openTrip.month : (start?.month ?? null), who: openEff ? openEff.who : (start?.who ?? []) } : null));
  const [bands, setBands] = useState<Bands>(openEff ? openEff.bands : (start?.bands ?? allBands()));
  const [care, setCare] = useState<CareState>(openEff ? openEff.care : (start?.care ?? {}));
  const [careOpen, setCareOpen] = useState(false);
  const [careTiles, setCareTiles] = useState<string[]>([]);
  const { country: unitsCountry } = useUnits();
  // How places do for each picked interest's chips and answers, loaded as soon as the interests are known so the results never re-sort on arrival.
  const [fits, setFits] = useState<MatchFitsByInterest>({});
  const [home, setHome] = useState<string | null>(start?.home ?? null);
  // Where you live: the saved country, else the home country already set for units, if it is one we list.
  const [homeCountry, setHomeCountry] = useState<string | null>(start?.homeCountry ?? (HOME_COUNTRIES.some((c) => c[0] === unitsCountry) ? unitsCountry : null));
  const [homeSub, setHomeSub] = useState<string | null>(start?.homeSub ?? null);
  const [length, setLength] = useState<TripLength | null>(openTrip ? openTrip.length : (start?.length ?? null));
  // The kinds of place wanted (all on to start): places with none of them on are left out. See src/lib/onboarding/place-types.ts.
  const [placeTypes, setPlaceTypes] = useState<string[]>(kindsOrAll(openEff ? openEff.placeTypes : start?.placeTypes));
  const [continents, setContinents] = useState<RegionKey[]>(openTrip ? openTrip.continents : (start?.continents ?? []));
  const [maxHours, setMaxHours] = useState(start?.maxHours ?? 0);
  /** Peak or off peak (a step from 0 to 4, starting in the middle). */
  const [peak, setPeak] = useState(openEff ? openEff.peak : (start?.peak ?? DEFAULT_PEAK));
  /** Whether the "Total quiet" photo moved Crowds & prices (so dropping the photo can take the step back). */
  const [peakNudged, setPeakNudged] = useState(false);
  /** Whether "Total quiet" narrowed the Social Vibe bands (so dropping the photo opens them again). */
  const [vibeNarrowed, setVibeNarrowed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [vibes, setVibes] = useState<string[]>(start?.vibes ?? []);
  // "Where have you been?" picks (owner, 15 Dec 2026). Undefined until the screen is reached, so My stamps can tell "never asked" from "none".
  const [been, setBeen] = useState<string[] | undefined>(undefined);
  /** Taste-card swipes, and sharpen-question answers (kept apart: only sharpen answers count toward the unlock). */
  const [swipes, setSwipes] = useState<Answer[]>(start?.answers ?? []);
  const [sharpen, setSharpen] = useState<Answer[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [tasteCard, setTasteCard] = useState<DnaCard | null>(null);
  const [tasteCount, setTasteCount] = useState(0);
  const input: ProfileInput = useMemo(() => ({ levels, who, bands, vibes, answers: [...swipes, ...sharpen] }), [levels, who, bands, vibes, swipes, sharpen]);
  const tasteTotal = getOnboardingSettings().shortlistPlaces;
  /** The Travel DNA page: where it was opened from, which cards are open or closed, the order fixed on entry, "show all", and the keep switches. */
  const [dnaFrom, setDnaFrom] = useState<ScreenId | null>(null);
  /** The Travel DNA page open as a sheet over the results (it keeps the list where it is). */
  const [dnaSheet, setDnaSheet] = useState(false);
  const [dxo, setDxo] = useState<Record<string, boolean>>({});
  const [dsc, setDsc] = useState<Record<string, boolean>>({});
  const [dorder, setDorder] = useState<string[]>(() => (entry.review ? orderedByLevel(start?.levels ?? {}) : []));
  const [dall, setDall] = useState(false);
  const [keep, setKeep] = useState<Record<string, boolean>>({});

  // Saved trips: the screens work on one set of values; this keeps the list of trips, saves the open one, and loads another when switching.
  const tripWork = useMemo(() => ({ month, week, length, continents, who, bands, care, peak, placeTypes: kindsToSave(placeTypes) }), [month, week, length, continents, who, bands, care, peak, placeTypes]);
  const trips = useTrips({
    initial: entry.trips,
    first: entry.name,
    // ?fresh=1 is a preview of the first-time flow: it starts with no trips, so saving would add a new trip on every visit (bug found 4 Dec 2026).
    enabled: screen === 'results' && !entry.fresh,
    work: tripWork,
    defaults,
    apply: (t, eff) => {
      setMonth(t.month);
      setWeek(t.week);
      setLength(t.length);
      setContinents(t.continents);
      setWho(eff.who);
      setBands(eff.bands);
      setCare(eff.care);
      setPeak(eff.peak);
      setPlaceTypes(kindsOrAll(eff.placeTypes));
    },
    toast: setToast,
  });

  /**
   * A traveler who picked no interests (photos only, or "surprise me") still gets the live questions: the interests their photos point to,
   * everyday ones only (never the specialist tier) and only those with questions, become their starting interests (as Like). Worked out when
   * the photos are left and again on the way to the results, until the traveler changes interests themselves.
   */
  const [autoLevels, setAutoLevels] = useState(false);
  // The bar over the list reports its Travel DNA percent here, so the Travel DNA page shows the same number (shownDnaPercent).
  const [listMeter, setListMeter] = useState<number | null>(null);
  function startingLevels(): Levels {
    const ok = (k: string) => (interestByKey(k)?.tier ?? 'specialist') !== 'specialist' && (data.setups[k]?.questions.length ?? 0) > 0;
    const chosen = startingInterests(vibes, ok);
    const tops = topsFromVibes(vibes, chosen);
    return Object.fromEntries(chosen.map((k) => [k, tops.includes(k) ? ('top' as const) : ('like' as const)]));
  }
  // The globe moment between the preferences and the first list: on only while arriving at the list from another screen.
  const [mapping, setMapping] = useState(false);
  // The two earlier globe moments (owner, 22 Nov 2026): after the interests (the meter goes 0 to 10) and before the dates (10 to 30), each a little longer than the one before.
  const [moment, setMoment] = useState<{ from: number; to: number; ms: number; lines: [string, string]; then: ScreenId | null; next?: NextUp; scramble?: number } | null>(null);
  // The hand-off screen between the two parts, and the screen it leads to (P105).
  const [handoff, setHandoff] = useState<ScreenId | null>(null);
  function go(next: ScreenId | null) {
    if (!next) return;
    if (next === 'results' && PREFERENCE_SCREENS.includes(screen)) setMapping(true);
    if (screen === 'vibes') {
      const r = peakAfterVibes(peak, defaults.peak, vibes, peakNudged);
      setPeakNudged(r.nudged);
      if (r.peak !== peak) setPeak(r.peak);
      const allVibe = BAND_DIMENSIONS.find((d) => d.key === 'vibe')?.bands.map((b) => b.key) ?? [];
      const vb = vibeBandsAfterVibes(bands.vibe ?? allVibe, allVibe, vibes, vibeNarrowed);
      setVibeNarrowed(vb.narrowed);
      if (vb.bands.join() !== (bands.vibe ?? allVibe).join()) setBands({ ...bands, vibe: vb.bands });
    }
    if ((screen === 'vibes' || next === 'results') && (Object.keys(levels).length === 0 || autoLevels)) {
      const auto = startingLevels();
      if (Object.keys(auto).length) {
        setLevels(auto);
        setAutoLevels(true);
      }
    }
    if (next === 'cards' && !tasteCard) {
      setTasteCount(0);
      setTasteCard(chooseNextCard(dnaStateFor(input, data.dimensions), data.cards, data.domains));
    }
    if (next === 'dnasum' && screen !== 'dnasum') {
      setDorder(orderedByLevel(levels));
      setDall(false);
      setDxo({});
    }
    if (next === 'been' && been === undefined) setBeen([]);
    setScreen(next);
    window.scrollTo({ top: 0 });
  }
  function onContinue() {
    const next = nextScreen(mode, doors, screen);
    // The hand-off between "You" and "This trip" (owner, 18 Dec 2026, P105): after "Where have you been?", before the first trip question.
    if (mode === 'trip' && screen === 'been' && next && isTripScreen(next)) {
      setHandoff(next);
      window.scrollTo({ top: 0 });
      return;
    }
    if (mode === 'trip' && next) {
      const n = Object.keys(levels).length;
      // The first moment pauses and says what comes next (owner, 29 Nov 2026; wording 30 Nov: "NEXT UP / Pick Your TOP Interests", no line under it).
      // The DNA meter carries on from page to page: intro 0-5%, after the interest picker 5-20%, before "When" 20-35% (owner, 30 Nov 2026).
      if (screen === 'love') { setMoment({ from: INTRO_DNA_PERCENT, to: 20, ms: 3400, lines: [`Reading your ${n} interest${n === 1 ? '' : 's'}…`, 'Logging your full list of interests…'], then: next, next: { title: next === 'rank' ? 'Pick Your TOP Interests' : next === 'been' ? BEEN_TITLE : TRIP_NEXT }, scramble: SCRAMBLE_CLARITY.love }); return; }
      // Every animation screen follows one rule (owner, 2 Dec 2026): the dots fill and the meter counts, then a "Next up" card and Continue appear.
      // Nothing moves on by itself. The meter carries on without gaps: interests 0-5-20-35-50; photo picks 0-35-50.
      if (screen === 'rank') { setMoment({ from: 20, to: 35, ms: 4800, lines: ['Weighting your top interests in your Travel DNA…', 'Weighting your top interests in your Travel DNA…'], then: next, next: { title: next === 'been' ? BEEN_TITLE : TRIP_NEXT }, scramble: SCRAMBLE_CLARITY.rank }); return; } // wording: owner, 2 Dec 2026; shortened 16 Dec 2026 ("too long")
      if (screen === 'vibes') { setMoment({ from: 0, to: 35, ms: 4800, lines: ['Reading your photo picks…', 'Mapping them to your Travel DNA…'], then: next, next: { title: next === 'been' ? BEEN_TITLE : TRIP_NEXT }, scramble: SCRAMBLE_CLARITY.vibes }); return; }
    }
    go(next);
  }
  function onBack() {
    // Back from the hand-off is the screen it came from.
    if (handoff) {
      setHandoff(null);
      return;
    }
    const t = backTarget(mode, doors, screen);
    if (t.kind === 'screen') go(t.screen);
    else if (t.kind === 'restart') {
      reset();
    }
  }
  function reset() {
    setHandoff(null);
    setMode('trip');
    setBeen(undefined);
    setDoors(emptyDoors());
    setScreen('door');
    setLevels({});
    setAutoLevels(false);
    setSubs({});
    setQa({});
    setGroup(firstGroup);
    setSeen({ [firstGroup]: true });
    setTopPopup(false);
    setMonth(null);
    setWeek(0);
    setWho([]);
    setBands(allBands());
    setCare({});
    setCareOpen(false);
    setCareTiles([]);
    setHome(null);
    setHomeSub(null);
    setLength(null);
    setContinents([]);
    setMaxHours(0);
    setPeak(DEFAULT_PEAK);
    setToast(null);
    setVibes([]);
    setSwipes([]);
    setSharpen([]);
    setSkipped([]);
    setTasteCard(null);
    setTasteCount(0);
    setDnaFrom(null);
    setDxo({});
    setDsc({});
    setDorder([]);
    setDall(false);
    setKeep({});
  }
  /** Picking or dropping a companion. Dropping "With my kids" also drops the ages that went with it. */
  function toggleWho(k: string) {
    setWho((w) => toggleInList(w, k));
    if (k === 'kids' && who.includes('kids')) setCare((c) => clearCare(c, 'kids'));
  }
  function careProps(scope: 'trip' | 'dna'): CareHandlers {
    return {
      scope,
      care,
      bands,
      open: careOpen,
      tiles: careTiles,
      onOpen: () => setCareOpen((o) => !o),
      onTile: (k) => setCareTiles((t) => toggleInList(t, k)),
      onBandChoice: (dim, band) => setBands((b) => toggleBandChoice(b, dim, band)),
      onBandReset: (dim) => setBands((b) => resetBand(b, dim)),
      onOption: (item: CareItem, option) => setCare((c) => toggleCareOption(c, item, option)),
      onFirm: (k, firm) => setCare((c) => setCareFirm(c, k, firm)),
      onClear: (k) => setCare((c) => clearCare(c, k)),
    };
  }
  function onTasteAnswer(type: SwipeType) {
    if (!tasteCard) return;
    const next = [...swipes, { card: tasteCard, type }];
    setSwipes(next);
    const n = tasteCount + 1;
    setTasteCount(n);
    setTasteCard(n >= tasteTotal ? null : chooseNextCard(dnaStateFor({ ...input, answers: [...next, ...sharpen] }, data.dimensions), data.cards, data.domains));
  }
  /**
   * The Travel DNA page as it was when opened, one entry per thing a traveler can change on it, so closing it can count the changes. Each change
   * nudges the corner figure up a little the moment the page closes (owner, 18 Dec 2026: "if a user goes in and plays around in their dna and
   * adds more interests, when they close it out, the dna ticker in the top right should quickly spin up a few more % points ... maybe 2% for
   * one change, 3% for 2 changes, 4% for 3 changes, 5%. does not have to be exact. it's for effect", P123). `dnaBonus` is added to every
   * Travel DNA figure shown, so they all agree.
   */
  const dnaSnap = useRef<Map<string, string> | null>(null);
  const [dnaBonus, setDnaBonus] = useState(0);
  const withBonus = (n: number) => Math.min(100, n + dnaBonus);
  function dnaPrint(): Map<string, string> {
    const m = new Map<string, string>();
    for (const k of new Set([...Object.keys(levels), ...Object.keys(subs)])) {
      m.set(`level:${k}`, levels[k] ?? 'off');
      m.set(`chips:${k}`, [...(subs[k] ?? [])].sort().join(','));
    }
    for (const k of Object.keys(care)) m.set(`care:${k}`, JSON.stringify(care[k]));
    m.set('bands', JSON.stringify(bands));
    m.set('who', [...who].sort().join(','));
    m.set('peak', String(peak));
    m.set('home', String(home));
    m.set('vibes', [...vibes].sort().join(','));
    return m;
  }
  function closeDnaSheet() {
    const before = dnaSnap.current;
    dnaSnap.current = null;
    setDnaSheet(false);
    if (!before) return;
    const after = dnaPrint();
    let n = 0;
    for (const k of new Set([...before.keys(), ...after.keys()])) if ((before.get(k) ?? 'off') !== (after.get(k) ?? 'off')) n++;
    if (n > 0) setDnaBonus((b) => b + Math.min(5, n + 1));
  }
  /** `focus` 'ints' opens on the interests, with Preferences folded (the Welcome back screen's interests pencil). */
  function openDnaSheet(focus?: 'all' | 'ints') {
    dnaSnap.current = dnaPrint();
    setDorder(orderedByLevel(levels));
    setDall(false);
    setDxo({});
    setDsc(focus === 'ints' ? { prefs: true } : {});
    setDnaSheet(true);
  }
  function onDnaLevel(key: string, level: Parameters<typeof setLevel>[2]) {
    const r = setLevel(levels, key, level);
    if (r.blocked) {
      setTopPopup(true);
      return;
    }
    setAutoLevels(false);
    setLevels(r.levels);
    setTopPopup(false);
    setDxo((o) => ({ ...o, [`i:${key}`]: r.open }));
  }
  /** What would be saved right now, and the save itself. */
  function choices(): FlowChoices {
    return { levels, subs, qa, bands, care, who, home, homeCountry: homeCountry === ELSEWHERE ? null : homeCountry, homeSub, vibes, answers: [...swipes, ...sharpen], month, week, length, continents, placeTypes: kindsToSave(placeTypes), maxHours, peak, ...(been ? { been } : {}) };
  }
  async function persist(): Promise<boolean> {
    const profile = toTravelProfile(choices(), keep, mode === 'dna');
    const r = await saveTravelProfile(profile);
    if (!r.ok) setToast('Could not save. Try again.');
    else setDefaults({ who: profile.who, bands: profile.bands, care: profile.care, peak: profile.peak, placeTypes: profile.placeTypes ?? [] });
    return r.ok;
  }
  // P98 (owner, 17 Dec 2026: "yes, auto-save it and remove the button"): the Travel DNA saves itself while the traveler is on the list, a
  // moment after anything in it changes, the way trips already do; there is no "Save to my Travel DNA" button. Never on ?fresh=1 (a test
  // run must not write a profile). A failed save stays quiet and is tried again on the next change.
  const autoProfile = screen === 'results' && !entry.fresh ? JSON.stringify(toTravelProfile(choices(), keep, mode === 'dna')) : null;
  const autoSaved = useRef<string | null>(entry.saved ? JSON.stringify(entry.saved) : null);
  useEffect(() => {
    if (!autoProfile || autoProfile === autoSaved.current) return;
    const t = window.setTimeout(async () => {
      const profile = JSON.parse(autoProfile) as ReturnType<typeof toTravelProfile>;
      const r = await saveTravelProfile(profile);
      if (!r.ok) return;
      autoSaved.current = autoProfile;
      setDefaults({ who: profile.who, bands: profile.bands, care: profile.care, peak: profile.peak, placeTypes: profile.placeTypes ?? [] });
    }, AUTO_SAVE_MS);
    return () => window.clearTimeout(t);
  }, [autoProfile]);
  /**
   * "Make this my default" in the trip sheet (owner, 23 Nov 2026): saves one trip choice (budget, climate, crowds or who is going) into the Travel DNA, leaving the
   * other defaults as they were, so changing it for one trip never quietly changes the rest.
   */
  async function makeDefault(part: 'budget' | 'weather' | 'peak' | 'who') {
    const profile = toTravelProfile(choices(), keep, mode === 'dna');
    const next: TripDefaults = {
      who: part === 'who' ? who : defaults.who,
      bands: part === 'budget' || part === 'weather' ? { ...defaults.bands, [part]: bands[part] } : defaults.bands,
      care: defaults.care,
      peak: part === 'peak' ? peak : defaults.peak,
      placeTypes: defaults.placeTypes,
    };
    const r = await saveTravelProfile({ ...profile, who: next.who, bands: next.bands, care: next.care, peak: next.peak });
    if (!r.ok) {
      setToast('Could not save. Try again.');
      return;
    }
    setDefaults(next);
    setToast('Saved to your Travel DNA');
  }
  async function onDnaSave() {
    if (!(await persist())) return;
    if (entry.review && !dnaFrom) {
      router.push('/');
      return;
    }
    if (dnaFrom) {
      const f = dnaFrom;
      setDnaFrom(null);
      go(f);
      setToast('Travel DNA saved');
    } else go('saved');
  }
  /** The saved screen's "See it as a returning traveler": only what was kept carries over, then the two questions. */
  function seeAsReturning() {
    const kept = fromTravelProfile(toTravelProfile(choices(), keep, mode === 'dna'), data.cards);
    setQa(kept.qa ?? {});
    setWho(kept.who);
    setBands(kept.bands);
    setCare(kept.care);
    setHome(kept.home);
    setHomeCountry(kept.homeCountry ?? null);
    setHomeSub(kept.homeSub ?? null);
    setLength(kept.length ?? null);
    setContinents(kept.continents ?? []);
    setPlaceTypes(kindsOrAll(kept.placeTypes));
    setVibes(kept.vibes);
    setSwipes(kept.answers);
    setSharpen([]);
    setSkipped([]);
    setMonth(kept.month);
    setWeek(kept.week);
    setMaxHours(kept.maxHours);
    setPeak(kept.peak ?? DEFAULT_PEAK);
    setMode('trip');
    setReturning(true);
    go('welcome');
  }
  function onDnaSecondary() {
    if (mode === 'dna') {
      setMonth(null);
      go('results');
    } else onDnaBack();
  }
  function onDnaBack() {
    if (entry.review && !dnaFrom) {
      router.push('/');
      return;
    }
    if (dnaFrom) {
      const f = dnaFrom;
      setDnaFrom(null);
      go(f);
    } else onBack();
  }
  const rowCtx = { dnaMode: mode === 'dna', bands, care, who, home, homeCountry: homeCountry === ELSEWHERE ? null : homeCountry, homeSub, vibes, answerCount: input.answers.length, month, week, length, continents, maxHours };
  const loc: HomeBundle = {
    country: homeCountry,
    sub: homeSub,
    airport: home,
    onCountry: (c) => {
      setHomeCountry(c);
      setHomeSub(null);
      setHome(null);
    },
    onSub: (c) => {
      setHomeSub(c || null);
      setHome(null);
    },
    onPickAirport: setHome,
    onClearAirport: () => setHome(null),
  };
  function openGroup(g: string, scrollTop?: boolean) {
    setGroup(g);
    setSeen((s) => ({ ...s, [g]: true }));
    if (scrollTop) window.scrollTo({ top: 0 });
  }
  function onStar(key: string) {
    const r = toggleTop(levels, key);
    setAutoLevels(false);
    setLevels(r.levels);
    setTopPopup(r.blocked);
  }

  /** The Travel DNA page as an element: the full screen, or the sheet over the results. */
  const dnaMeter = shownDnaPercent(listMeter, DNA_START_PERCENT);
  const renderDna = (h: { onSave: () => void; onSecondary: () => void; onBack: () => void; meter?: number; doneOnly?: boolean }) => (
      <DnaPage
        meter={h.meter ?? withBonus(dnaMeter)}
        doneOnly={h.doneOnly}
        data={data}
        dnaMode={mode === 'dna'}
        input={input}
        levels={levels}
        subs={subs}
        bands={bands}
        care={care}
        who={who}
        home={home}
        homeCountry={rowCtx.homeCountry}
        homeSub={homeSub}
        vibes={vibes}
        month={month}
        week={week}
        maxHours={maxHours}
        peak={peak}
        onPeak={setPeak}
        order={dorder}
        open={dxo}
        collapsed={dsc}
        showAll={dall}
        onLevel={onDnaLevel}
        onSpecific={(i, c) => setSubs((s) => toggleSpecific(s, i, c))}
        onToggleOpen={(k, cur) => setDxo((o) => ({ ...o, [k]: !cur }))}
        onToggleBlock={(k) => setDsc((c) => ({ ...c, [k]: !c[k] }))}
        onShowAll={() => setDall((a) => !a)}
        onBandPill={(d, b) => setBands((x) => toggleBandPill(x, d, b))}
        onBandChoice={(d, b) => setBands((x) => toggleBandChoice(x, d, b))}
        onCareOption={(item, o) => setCare((c) => toggleCareOption(c, item, o, true))}
        onCareFirm={(k, f) => setCare((c) => setCareFirm(c, k, f))}
        onWho={(k) => toggleWho(k)}
        loc={loc}
        length={length}
        continents={continents}
        onLength={setLength}
        onContinents={setContinents}
        onMaxHours={setMaxHours}
        onNeedHome={() => setToast('Choose where you live first')}
        onVibe={(k) => setVibes((v) => toggleInList(v, k))}
        onMonth={setMonth}
        {...h}
                      />
  );

  /**
   * Progress survives a refresh (owner, 29 Nov 2026: a pull-down on a phone refreshed the page and sent a traveler back to the start). On the first
   * paint the tab's saved snapshot, if any, is put back (before the screen is drawn, so there is no flash of the first screen); after that every
   * change is written to it. See src/lib/onboarding/resume.ts.
   */
  const [resumeChecked, setResumeChecked] = useState(false);
  useLayoutEffect(() => {
    try {
      const nav = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
      const r = shouldResume(nav, entry) ? decodeResume(window.sessionStorage.getItem(RESUME_KEY), data.cards, Date.now()) : null;
      if (r) {
        const c = r.choices;
        // Putting back what this tab saved is a one-time read from outside React (the browser's storage), the case this rule allows for.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMode(r.mode);
        setDoors(r.doors);
        setLevels(c.levels);
        setSubs(c.subs ?? {});
        setQa(c.qa ?? {});
        if (r.group) setGroup(r.group);
        setSeen(r.seen);
        setBands(c.bands);
        setCare(c.care ?? {});
        setWho(c.who ?? []);
        setHome(c.home ?? null);
        setHomeCountry(c.homeCountry ?? null);
        setHomeSub(c.homeSub ?? null);
        setVibes(c.vibes ?? []);
        setSwipes(c.answers);
        setSharpen(r.sharpen);
        setSkipped(r.skipped);
        setMonth(c.month ?? null);
        setWeek(c.week ?? 0);
        setLength(c.length ?? null);
        setContinents(c.continents ?? []);
        setPlaceTypes(kindsOrAll(c.placeTypes));
        setMaxHours(c.maxHours ?? 0);
        setPeak(c.peak ?? DEFAULT_PEAK);
        setBeen(c.been === undefined ? undefined : cleanBeen(c.been));
        setAutoLevels(r.autoLevels);
        setReturning(r.returning);
        setKeep(r.keep);
        setDnaFrom(r.dnaFrom);
        setTasteCount(r.tasteCount);
        if (r.screen === 'cards' && r.tasteCount < tasteTotal) {
          setTasteCard(chooseNextCard(dnaStateFor({ levels: c.levels, who: c.who ?? [], bands: c.bands, vibes: c.vibes ?? [], answers: [...c.answers, ...r.sharpen] }, data.dimensions), data.cards, data.domains));
        }
        if (r.screen === 'dnasum') setDorder(orderedByLevel(c.levels));
        setScreen(r.screen);
      }
    } catch {
      /* storage blocked or unreadable: start as before */
    }
    setResumeChecked(true);
    document.getElementById('ob2-resuming')?.remove();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const resumeState = resumeChecked
    ? encodeResume(
        { mode, doors, screen: screenToSave(screen, moment?.then), choices: choices(), group, seen, sharpen, skipped, tasteCount, autoLevels, returning, keep, dnaFrom },
        0,
      )
    : '';
  useEffect(() => {
    if (!resumeState) return;
    try {
      // The time is stamped here, not in the render, so the snapshot only changes when the traveler's choices do.
      const s = JSON.parse(resumeState);
      s.at = Date.now();
      window.sessionStorage.setItem(RESUME_KEY, JSON.stringify(s));
    } catch {
      /* storage full or blocked: nothing to keep */
    }
  }, [resumeState]);

  const fitKeys = Object.keys(levels).filter((k) => data.setups[k]);
  const fitSig = fitKeys.join('|');
  useEffect(() => {
    const need = fitKeys.filter((k) => !fits[k]);
    if (!need.length) return;
    let live = true;
    loadMatchFits(need).then((r) => { if (live) setFits((f) => ({ ...f, ...r })); }).catch(() => {});
    return () => { live = false; };
  }, [fitSig]); // eslint-disable-line react-hooks/exhaustive-deps

  // The shortlist opens only once how places do for the traveler's interests has arrived, so the list never re-sorts by itself. If it is slow, show it anyway after a few seconds.
  const fitsPending = fitKeys.some((k) => !fits[k]);
  const [fitsGiveUp, setFitsGiveUp] = useState(false);
  useEffect(() => {
    if (screen !== 'results' || !fitsPending) return;
    const t = setTimeout(() => setFitsGiveUp(true), 5000);
    return () => clearTimeout(t);
  }, [screen, fitsPending]);
  // Only the first arrival at the list waits: adding an interest later (from the Travel DNA page over the list) must not swap the page for a waiting message.
  const [listOpened, setListOpened] = useState(false);
  if (screen === 'results' && !fitsPending && !listOpened) setListOpened(true);
  if (screen === 'door' && listOpened) setListOpened(false);
  const skin = useSkin();
  const waitingForFits = screen === 'results' && fitsPending && !fitsGiveUp && !listOpened;
  const showMapping = screen === 'results' && mapping;

  // Trial Departures look: the departures board during "Mapping your Travel DNA" ends on the traveler's top places by their Travel DNA
  // as it stands at that moment (the same ranking the list starts from), so it is only worked out while a board is on screen.
  // The early moments (and the intro) show the scrambled board instead (owner, 14 Dec 2026): random letters and a few real names, never
  // ranked; only the last moment, before the list, settles on the traveler's top places with rank numbers.
  const boardOn = skin === 'departures' && (!!moment || showMapping);
  const placeNames = useMemo(
    () => (boardOn ? rankPlaces(data.destinations, weightsFor(input), month, bands).map((r) => r.d.name) : []),
    [boardOn, data.destinations, input, month, bands],
  );
  const hasBack = backTarget(mode, doors, screen).kind !== 'none';
  const inFlow = !moment && !handoff && screen !== 'results' && screen !== 'dnasum' && screen !== 'welcome';
  // The Travel DNA figure stays in the top-right corner through the trip questions, where the hand-off put it.
  const cornerDna = mode === 'trip' && isTripScreen(screen) ? withBonus(DNA_HANDOFF_PERCENT) : undefined;

  return (
    <div className="ob2">
      <div className="ob2-phone">
        {inFlow && <TopBar onBack={hasBack ? onBack : undefined} chapters={chapterMarks(mode, doors, screen)} dna={cornerDna} onDna={() => openDnaSheet()} />}
        {/* Only while the questions are on screen (owner, 5 Dec 2026: it stayed at the top of the places list). */}
        {inFlow && mode === 'dna' && <div className="ob2-mb">Building your Travel DNA · no trip needed · about a minute</div>}
        {moment ? (
          <GlobeMoment
            key={`${moment.from}-${moment.to}`}
            from={moment.from}
            to={moment.to}
            label="Mapping your Travel DNA"
            lines={moment.lines}
            duration={moment.ms}
            ready
            next={moment.next}
            names={placeNames}
            scramble={moment.scramble}
            onDone={() => { const t = moment.then; setMoment(null); go(t); }}
          />
        ) : handoff ? (
          <HandoffScreen dna={DNA_PREFERENCES_PERCENT} dnaTo={DNA_HANDOFF_PERCENT} cornerDna={withBonus(DNA_HANDOFF_PERCENT)} onDna={() => openDnaSheet()} youChapters={chapterMarks(mode, doors, 'been')} onBack={onBack} onContinue={() => { const t = handoff; setHandoff(null); go(t); }} />
        ) : screen === 'door' ? (
          <DoorScreen doors={doors} onChoose={(k: DoorKey) => setDoors((d) => chooseDoor(d, k))} onContinue={onContinue} />
        ) : screen === 'intro' ? (
          <IntroScreen onContinue={onContinue} names={skin === 'departures' ? data.destinations.map((d) => d.name) : undefined} />
        ) : screen === 'love' ? (
          <LoveScreen
            levels={levels}
            group={group}
            seen={seen}
            dnaMode={mode === 'dna'}
            onToggle={(k) => { setAutoLevels(false); setLevels((l) => togglePick(l, k)); }}
            onGroup={openGroup}
            onSkip={() => {
              setLevels({});
              go(afterSkippedInterests(mode, doors));
            }}
            onContinue={onContinue}
          />
        ) : screen === 'rank' ? (
          <RankScreen levels={levels} chips={chips} subs={subs} onStar={onStar} onSpecific={(i, c) => setSubs((s) => toggleSpecific(s, i, c))} onContinue={onContinue} onBack={onBack} />
        ) : screen === 'when' ? (
          <WhenScreen month={month} week={week} length={length} loc={loc} windowMode={doors.window} onMonth={(m) => setMonth(m)} onWeek={setWeek} onLength={setLength} onContinue={onContinue} />
        ) : screen === 'essentials' ? (
          <EssentialsScreen who={who} bands={bands} continents={continents} placeTypes={placeTypes} onPlaceTypes={setPlaceTypes} peak={peak} onPeak={setPeak} onWho={(k) => toggleWho(k)} last={nextScreen(mode, doors, 'essentials') === 'results'} onBand={(d, b) => setBands((x) => toggleBandPill(x, d, b))} onContinents={setContinents} careProps={careProps('trip')} onContinue={onContinue} />
        ) : screen === 'dnabasics' ? (
          <DnaBasicsScreen
            who={who}
            bands={bands}
            loc={loc}
            onWho={(k) => toggleWho(k)}
            onBand={(d, b) => setBands((x) => toggleBandPill(x, d, b))}
            careProps={careProps('dna')}
            onContinue={onContinue}
          />
        ) : screen === 'been' ? (
          <BeenScreen picked={been ?? []} onToggle={(k) => setBeen((b) => toggleInList(b ?? [], k))} onContinue={onContinue} />
        ) : screen === 'vibes' ? (
          <VibesScreen picked={vibes} max={MAX_VIBES} onToggle={(k) => setVibes((v) => (v.includes(k) || v.length < MAX_VIBES ? toggleInList(v, k) : v))} onContinue={onContinue} />
        ) : screen === 'cards' ? (
          <CardsScreen card={tasteCard} done={tasteCount >= tasteTotal} index={tasteCount} total={tasteTotal} onAnswer={onTasteAnswer} onContinue={onContinue} />
        ) : showMapping ? (
          <GlobeMoment
            from={withBonus(DNA_HANDOFF_PERCENT)}
            to={withBonus(DNA_START_PERCENT)}
            corner
            label="Mapping your Travel DNA"
            lines={['Applying your selections to your Travel DNA…', 'Applying your selections to your Travel DNA…']}
            duration={5600}
            sort={{ popShare: 0.33 }}
            names={placeNames}
            ready={!waitingForFits}
            next={{ title: 'Answer a few more questions to unlock your full list of places' }}
            onDone={() => { setMapping(false); window.scrollTo({ top: 0 }); }}
          />
        ) : screen === 'results' && waitingForFits ? (
          <div className="ob2-scr"><p className="ob2-sub" role="status">Finding your places…</p></div>
        ) : screen === 'results' ? (
          <ShortlistScreen
            data={data}
            defaults={defaults}
            onMakeDefault={makeDefault}
            input={input}
            sharpenAnswered={sharpen.length}
            seenCardIds={skipped}
            sharpenCardIds={sharpen.map((a) => a.card.id)}
            month={month}
            week={week}
            who={who}
            bands={bands}
            home={home}
            maxHours={maxHours}
            peak={peak}
            onPeak={setPeak}
            careProps={careProps('trip')}
            returning={returning}
            levels={levels}
            trips={trips}
            fits={fits}
            fresh={entry.fresh}
            marks={entry.marks}
            been={been}
            subs={subs}
            qa={qa}
            onAnswer={(interest, qkey, picks) => setQa((a) => ({ ...a, [interest]: { ...(a[interest] ?? {}), [qkey]: picks } }))}
            onTick={(interest, chip) => setSubs((x) => toggleSpecific(x, interest, chip))}
            onMeter={setListMeter}
            onAddInterest={(k) => { setAutoLevels(false); setLevels((l) => (l[k] ? l : { ...l, [k]: 'like' })); }}
            onRemoveInterest={(k) => { setAutoLevels(false); setLevels((l) => { const n = { ...l }; delete n[k]; return n; }); }}
            onSharpenAnswer={(card, type) => setSharpen((a) => [...a, { card, type }])}
            onSharpenSkip={(card) => setSkipped((s) => [...s, card.id])}
            onSwipe={(card, type) => setSwipes((a) => [...a, { card, type }])}
            onWho={(k) => toggleWho(k)}
            onBandPill={(d, b) => setBands((x) => toggleBandPill(x, d, b))}
            onMonth={setMonth}
            onWeek={setWeek}
            loc={loc}
            length={length}
            continents={continents}
            placeTypes={placeTypes}
            onPlaceTypes={setPlaceTypes}
            onLength={setLength}
            onContinents={setContinents}
            onMaxHours={setMaxHours}
            onNeedHome={() => setToast('Choose where you live first')}
            onDna={openDnaSheet}
            dnaBonus={dnaBonus}
            onCloseDna={closeDnaSheet}
            dnaSheet={dnaSheet ? renderDna({ onSave: async () => { if (await persist()) { closeDnaSheet(); setToast('Travel DNA saved'); } }, onSecondary: closeDnaSheet, onBack: closeDnaSheet }) : null}
            toast={setToast}
          />
        ) : screen === 'dnasum' ? (
          renderDna({ onSave: onDnaSave, onSecondary: onDnaSecondary, onBack: onDnaBack })
        ) : screen === 'saved' ? (
          <SavedScreen
            tags={dnaTags({ bands, care, vibes, levels, subs, chips, interestOrder: orderedByLevel(levels), interestName: (k) => interestByKey(k) ?? { icon: '•', label: k } })}
            calibration={dnaMeter}
            rows={dnaRows(rowCtx)}
            keep={keep}
            onPreview={entry.fresh ? seeAsReturning : undefined}
            onBack={() => go('results')}
          />
        ) : screen === 'welcome' ? (
          <WelcomeScreen
            name={entry.name}
            tags={dnaTags({ bands, care, vibes, levels, subs, chips, interestOrder: orderedByLevel(levels), interestName: (k) => interestByKey(k) ?? { icon: '•', label: k } })}
            groups={dnaTagGroups({ bands, care, vibes, levels, subs, chips, interestOrder: orderedByLevel(levels), interestName: (k) => interestByKey(k) ?? { icon: '•', label: k } })}
            dna={dnaWelcome({ bands, care, vibes, levels, subs, chips, interestOrder: orderedByLevel(levels), interestName: (k) => interestByKey(k) ?? { icon: '•', label: k } })}
            onEdit={(f) => openDnaSheet(f)}
            onCloseDna={closeDnaSheet}
            dnaSheet={dnaSheet ? renderDna({ onSave: async () => { if (await persist()) { closeDnaSheet(); setToast('Travel DNA saved'); } }, onSecondary: closeDnaSheet, onBack: closeDnaSheet }) : null}
            month={month}
            who={who}
            ages={care.kids?.o ?? []}
            onAge={(o) => setCare((c) => toggleCareOption(c, KIDS_ITEM, o))}
            lastTime={lastTime}
            onUseLast={() => { if (lastTime) { setMonth(lastTime.month); setWho(lastTime.who); } }}
            onMonth={setMonth}
            onWho={(k) => toggleWho(k)}
            onContinue={() => go('results')}
          />
        ) : (
          <PlaceholderScreen screen={screen} path={buildPath(mode, doors)} onContinue={onContinue} />
        )}
      </div>
      {/* The corner Travel DNA badge opens the full Travel DNA page during the intro too, once it has appeared (P116). The results page and the
          welcome-back page show their own sheet. */}
      {dnaSheet && (inFlow || !!handoff) && (
        <div className="ob2-sbg" onClick={(e) => e.target === e.currentTarget && closeDnaSheet()}>
          <div className="ob2-sheet lq-dnasheet" role="dialog" aria-modal="true" aria-label="Your Travel DNA">
            {renderDna({ onSave: closeDnaSheet, onSecondary: closeDnaSheet, onBack: closeDnaSheet, meter: withBonus(DNA_HANDOFF_PERCENT), doneOnly: true })}
          </div>
        </div>
      )}
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
      {topPopup && <TopLimitModal max={getOnboardingSettings().maxTopInterests} onClose={() => setTopPopup(false)} />}
    </div>
  );
}
