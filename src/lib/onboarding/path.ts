import { getOnboardingSettings } from './settings';

/**
 * Which screens a person sees, and in what order (docs/onboarding-v2/SPEC.md, sections 2 and 4.1). Pure functions: the screens only draw
 * what these say.
 */

export type ScreenId =
  | 'door'
  | 'intro'
  | 'when'
  | 'love'
  | 'rank'
  | 'essentials'
  | 'vibes'
  | 'results'
  | 'dnabasics'
  | 'cards'
  | 'dnasum'
  | 'saved'
  | 'welcome'
  /** "Where have you been?" (owner, 15 Dec 2026): the last screen of the "You" part. */
  | 'been';

export type FlowMode = 'trip' | 'dna';

/** The first screen's two A-or-B questions. In each pair at most one is on. */
export interface Doors {
  love: boolean;
  open: boolean;
  window: boolean;
  flex: boolean;
}

export type DoorKey = keyof Doors;

export const emptyDoors = (): Doors => ({ love: false, open: false, window: false, flex: false });

/** Tapping a tile turns it on and turns its partner off. Tapping the one that is already on keeps it on. */
export function chooseDoor(doors: Doors, key: DoorKey): Doors {
  if (key === 'love' || key === 'open') return { ...doors, love: key === 'love', open: key === 'open' };
  return { ...doors, window: key === 'window', flex: key === 'flex' };
}

/** Continue needs an answer to both questions. */
export const canContinueFromDoor = (d: Doors): boolean => (d.love || d.open) && (d.window || d.flex);

/** The second question appears once the first is answered (owner, 22 Nov 2026). */
export const doorSecondShown = (d: Doors): boolean => d.love || d.open;

/** What the disabled Continue says, so a grey button always tells you what is missing (owner, 22 Nov 2026). */
export function doorButtonLabel(d: Doors): string {
  if (canContinueFromDoor(d)) return 'Continue';
  return doorSecondShown(d) ? 'Now pick your timing' : 'Pick one above to start';
}

/**
 * The person's own screens, in order.
 *  - Travel DNA path (the small link on the first screen): interests, top interests, basics, cards, the DNA page.
 *  - Something I love to do: interests and top interests come first, then the timing screen (When), then the basics. Whatever the timing, interests lead.
 *  - Just show me ideas: the photo picks first (the "You" part), then the trip: with a specific window the timing then the basics; with
 *    flexible timing the basics then the month.
 */
export function buildPath(mode: FlowMode, doors: Doors): ScreenId[] {
  // 'been' (owner, 15 Dec 2026, r6-been): where you have been ends the "You" part, before the trip questions.
  if (mode === 'dna') return ['love', 'rank', 'been', 'dnabasics', 'cards', 'dnasum'];
  // "Getting there" is gone: where you fly from is asked on the When screen, under How long (owner, 23 Nov 2026).
  const timing: ScreenId[] = doors.window || doors.flex ? ['when'] : [];
  // 'intro' (owner, 30 Nov 2026): a page before the interests that says what is coming (Travel DNA first, then this trip).
  if (doors.love) return ['door', 'intro', 'love', 'rank', 'been', ...timing, 'essentials'];
  // "Just show me ideas" (owner, 2 Dec 2026): the photo picks are the "You" part, so they come first, as the intro promises (you, then this trip).
  if (doors.window) return ['door', 'vibes', 'been', ...timing, 'essentials'];
  return ['door', 'vibes', 'been', 'essentials', ...timing];
}

/**
 * Where Skip on the interests screen goes: the screen after Top interests on this route, so nothing else on the route is skipped. It used to be
 * the basics always, which dropped the When screen once When moved before the basics (bug found 4 Dec 2026: flexible timing, Skip, and the month
 * was never asked) and sent the Travel DNA route to the trip basics.
 */
export function afterSkippedInterests(mode: FlowMode, doors: Doors): ScreenId {
  return nextScreen(mode, doors, 'rank') ?? 'essentials';
}

/** Where Continue goes. At the end of a trip path it is the shortlist; the Travel DNA path ends on its own last screen. */
export function nextScreen(mode: FlowMode, doors: Doors, current: ScreenId): ScreenId | null {
  const p = buildPath(mode, doors);
  const i = p.indexOf(current);
  if (i >= 0 && i < p.length - 1) return p[i + 1];
  return mode === 'trip' ? 'results' : null;
}

export type BackTarget = { kind: 'screen'; screen: ScreenId } | { kind: 'restart' } | { kind: 'none' };

/** Where Back goes. Back from the first Travel DNA screen starts over at the first screen. */
export function backTarget(mode: FlowMode, doors: Doors, current: ScreenId): BackTarget {
  const p = buildPath(mode, doors);
  const i = p.indexOf(current);
  if (i > 0) return { kind: 'screen', screen: p[i - 1] };
  if (mode === 'dna') return { kind: 'restart' };
  return { kind: 'none' };
}

/** Percent of the progress bar. The first screen shows a fixed share, because the path is not known until it is answered. */
export function progressPercent(mode: FlowMode, doors: Doors, current: ScreenId): number {
  if (current === 'door') return getOnboardingSettings().doorProgressPercent;
  // The returning traveler's two questions: halfway.
  if (current === 'welcome') return 50;
  const p = buildPath(mode, doors);
  const i = p.indexOf(current);
  if (i < 0) return 100;
  return Math.round(((i + 1) / p.length) * 100);
}

export interface ChapterMark {
  /** "You" (your interests, the Travel DNA) or "This trip". */
  label: string;
  /** 'done' shows a green tick, 'on' is the part you are in, 'todo' is still ahead. */
  state: 'done' | 'on' | 'todo';
  /** One dot per screen in the part; `filled` of them are reached. */
  dots: number;
  filled: number;
}

const YOU_SCREENS: ScreenId[] = ['love', 'rank', 'vibes', 'been', 'dnabasics', 'cards'];
const TRIP_SCREENS: ScreenId[] = ['when', 'essentials'];

/** A question in the "This trip" part. */
export function isTripScreen(s: ScreenId): boolean {
  return TRIP_SCREENS.includes(s);
}

/**
 * The step marker that replaces the progress bar (owner, 2 Dec 2026, compact Option A): the two parts the intro page promises, "1 You" then
 * "2 This trip", with a dot per screen inside each. The first screen and the intro page light nothing yet. A path that has only one of the parts
 * (a trip started from "Just show me ideas", or the Travel DNA path) shows only that part.
 */
export function chapterMarks(mode: FlowMode, doors: Doors, current: ScreenId): ChapterMark[] {
  // On the first screen the answers are not in yet: show the usual two parts until they are.
  const guess = current === 'door' ? { ...doors, love: doors.love || !doors.open, flex: doors.flex || !doors.window } : doors;
  const path = buildPath(mode, guess);
  const parts = [
    { label: 'You', screens: path.filter((s) => YOU_SCREENS.includes(s)) },
    { label: 'This trip', screens: path.filter((s) => TRIP_SCREENS.includes(s)) },
  ].filter((p) => p.screens.length > 0);
  const at = path.indexOf(current);
  return parts.map((p) => {
    const reached = p.screens.filter((s) => at >= 0 && path.indexOf(s) <= at).length;
    const state: ChapterMark['state'] = reached === 0 ? 'todo' : reached === p.screens.length && !p.screens.includes(current) ? 'done' : 'on';
    return { label: p.label, state, dots: p.screens.length, filled: reached };
  });
}
