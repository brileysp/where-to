import type { DnaCard, SwipeType } from '@/lib/dna/types';
import type { Answer } from './bridge';
import type { FlowChoices } from './profile';
import type { Doors, FlowMode, ScreenId } from './path';

/**
 * Keeping onboarding progress through a refresh (owner, 29 Nov 2026: a traveler pulled down on their phone, the page refreshed, nothing was
 * saved and they were back at the very first screen. "BAD! please fix.").
 *
 * The flow keeps everything in memory until it is saved, so every change is also written to the browser tab's own storage (sessionStorage):
 * a refresh or pull-to-refresh in the same tab picks up on the same screen with the same answers. A new tab starts as before. Pure functions
 * here; the flow component does the reading and writing.
 */

export const RESUME_KEY = 'ob2-resume';
/** Bumped whenever the shape changes, so an old snapshot is ignored rather than half-read. */
export const RESUME_VERSION = 1;
/**
 * Runs before the page paints: when this tab has onboarding progress to pick up, the onboarding screen stays hidden until the flow has put it
 * back, so a refresh never flashes the first screen. It shows again after 4 s whatever happens. Loaded from the root layout with next/script
 * (beforeInteractive), the only place Next.js runs a script this early without a console warning (5 Dec 2026); it does nothing off the
 * onboarding page.
 */
export const RESUME_GUARD = `try{if(location.pathname.indexOf('/onboarding-v2')===0&&sessionStorage.getItem(${JSON.stringify(RESUME_KEY)})){var st=document.createElement('style');st.id='ob2-resuming';st.textContent='.ob2-phone{visibility:hidden}';document.head.appendChild(st);setTimeout(function(){st.remove()},4000)}}catch(e){}`;
/** A snapshot older than this is ignored (a tab left open overnight starts fresh). */
export const RESUME_MAX_AGE_MS = 12 * 60 * 60 * 1000;

/** What the flow needs to put the traveler back where they were. Taste-card answers are stored by card id. */
export interface ResumeState {
  mode: FlowMode;
  doors: Doors;
  screen: ScreenId;
  choices: FlowChoices;
  group: string;
  seen: Record<string, boolean>;
  sharpen: Answer[];
  skipped: string[];
  tasteCount: number;
  autoLevels: boolean;
  returning: boolean;
  keep: Record<string, boolean>;
  dnaFrom: ScreenId | null;
}

type StoredAnswer = { id: string; type: SwipeType };
type Stored = Omit<ResumeState, 'choices' | 'sharpen'> & {
  v: number;
  at: number;
  choices: Omit<FlowChoices, 'answers'> & { answers: StoredAnswer[] };
  sharpen: StoredAnswer[];
};

const SCREENS: ScreenId[] = ['door', 'intro', 'when', 'love', 'rank', 'essentials', 'vibes', 'results', 'dnabasics', 'cards', 'dnasum', 'saved', 'welcome', 'been'];
const SWIPES: SwipeType[] = ['no', 'yes', 'love'];

const toStored = (a: Answer[]): StoredAnswer[] => a.map((x) => ({ id: x.card.id, type: x.type }));

export function encodeResume(s: ResumeState, now: number): string {
  const out: Stored = { ...s, v: RESUME_VERSION, at: now, choices: { ...s.choices, answers: toStored(s.choices.answers) }, sharpen: toStored(s.sharpen) };
  return JSON.stringify(out);
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

function fromStored(raw: unknown, cards: Map<string, DnaCard>): Answer[] {
  if (!Array.isArray(raw)) return [];
  const out: Answer[] = [];
  for (const r of raw) {
    if (!isObj(r) || typeof r.id !== 'string' || !SWIPES.includes(r.type as SwipeType)) continue;
    const card = cards.get(r.id);
    // A card that no longer exists is dropped, as a saved profile's answers are.
    if (card) out.push({ card, type: r.type as SwipeType });
  }
  return out;
}

/** Reads a snapshot back. Anything missing, malformed, too old or from another version gives null, and the flow starts as it always has. */
export function decodeResume(raw: string | null, cards: DnaCard[], now: number): ResumeState | null {
  if (!raw) return null;
  let p: unknown;
  try {
    p = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObj(p) || p.v !== RESUME_VERSION || typeof p.at !== 'number') return null;
  if (now - p.at > RESUME_MAX_AGE_MS || p.at > now + 60_000) return null;
  if (p.mode !== 'trip' && p.mode !== 'dna') return null;
  if (!SCREENS.includes(p.screen as ScreenId)) return null;
  if (!isObj(p.doors) || !isObj(p.choices) || !isObj(p.choices.levels) || !isObj(p.choices.bands)) return null;
  const byId = new Map(cards.map((c) => [c.id, c]));
  const c = p.choices as Stored['choices'];
  return {
    mode: p.mode,
    doors: p.doors as unknown as Doors,
    screen: p.screen as ScreenId,
    choices: { ...c, answers: fromStored(c.answers, byId) },
    group: typeof p.group === 'string' ? p.group : '',
    seen: isObj(p.seen) ? (p.seen as Record<string, boolean>) : {},
    sharpen: fromStored(p.sharpen, byId),
    skipped: Array.isArray(p.skipped) ? p.skipped.filter((x): x is string => typeof x === 'string') : [],
    tasteCount: typeof p.tasteCount === 'number' ? p.tasteCount : 0,
    autoLevels: p.autoLevels === true,
    returning: p.returning === true,
    keep: isObj(p.keep) ? (p.keep as Record<string, boolean>) : {},
    dnaFrom: SCREENS.includes(p.dnaFrom as ScreenId) ? (p.dnaFrom as ScreenId) : null,
  };
}

/**
 * Whether a page load picks up the snapshot. A refresh (or back/forward) always does, whatever the address says. An ordinary visit does too,
 * except one opened with ?fresh=1 (testing the first-time flow) or ?review=1 (the "Review Travel DNA" link), which ask for a particular start.
 */
export function shouldResume(navigation: string | undefined, entry: { fresh: boolean; review: boolean }): boolean {
  if (navigation === 'reload' || navigation === 'back_forward') return true;
  return !entry.fresh && !entry.review;
}

/** The screen to save. During a globe moment it is the screen the moment leads to, so a refresh mid-animation does not replay it. */
export function screenToSave(screen: ScreenId, momentThen: ScreenId | null | undefined): ScreenId {
  return momentThen ?? screen;
}
