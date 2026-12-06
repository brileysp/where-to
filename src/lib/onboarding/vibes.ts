import { applySwipeToProfile } from '@/lib/dna/profile';
import type { DnaCard, PreferenceProfile } from '@/lib/dna/types';

/**
 * The photo picks (docs/onboarding-v2/SPEC.md 4.7), for people who skipped interests. Each pick nudges the app's own preference attributes
 * the way a "yes" on an experience card would, at double strength because a photo is a deliberate choice. The mockup draws gradients and
 * emoji; real photography replaces them later.
 */
export interface Vibe {
  key: string;
  label: string;
  emoji: string;
  gradient: string;
  signals: Record<string, number>;
  /** The interests this photo points to, most likely first. They decide which questions the shortlist asks (see vibe-interests.ts). */
  interests: string[];
  /**
   * The interest this photo makes a Top interest (owner, 5 Dec 2026). Before, every photo interest came in at Like, so all counted the same and a
   * February beach list had Tuscany 5th on its hotels, scenery and food (beaches 1.2, sunbathing 0). Its other interests stay at Like.
   */
  top?: string;
  /** Steps this photo moves the Crowds & prices setting toward off peak (positive) when it is still at its starting point. */
  peakNudge?: number;
  /** Social Vibe bands this photo keeps, when the traveler has not narrowed that setting themselves (owner, 2 Dec 2026: "Total quiet"). */
  vibeBands?: string[];
}

export const VIBES: Vibe[] = [
  { key: 'beach', label: 'Toes in the sand', emoji: '🏖️', gradient: 'linear-gradient(135deg,#1c7c8a,#e9a95b)', signals: { beach: 1.5, relaxation: 0.5 }, interests: ['beachesSwimming', 'sunbathing'], top: 'beachesSwimming' },
  { key: 'food', label: 'Long lunches and market crawls', emoji: '🍜', gradient: 'linear-gradient(135deg,#a8452c,#e0a24a)', signals: { food: 1.5, streetFood: 0.5 }, interests: ['streetFood', 'fineDining', 'wineSpirits'], top: 'streetFood' },
  { key: 'hotel', label: 'A hotel you never want to leave', emoji: '🛎️', gradient: 'linear-gradient(135deg,#3b3f6e,#b58fc4)', signals: { luxury: 1.5, relaxation: 0.5 }, interests: ['luxuryHotels', 'spaWellness', 'allInclusive'], top: 'luxuryHotels' },
  { key: 'trail', label: 'Trail dust and big views', emoji: '🏔️', gradient: 'linear-gradient(135deg,#2f5d44,#8aa6b8)', signals: { hiking: 1.5, remoteWilderness: 1, physicalChallenge: 0.5 }, interests: ['hiking', 'scenicLandscapes', 'campingBackcountry'], top: 'hiking' },
  { key: 'old', label: 'Old streets and big museums', emoji: '🏛️', gradient: 'linear-gradient(135deg,#6b4a2f,#c9a77a)', signals: { culture: 1.5, museums: 0.5, architecture: 0.5 }, interests: ['historyArchaeology', 'museumsArt', 'architecture'], top: 'historyArchaeology' },
  { key: 'night', label: 'Rooftops and late nights', emoji: '🍸', gradient: 'linear-gradient(135deg,#271a4d,#c0407a)', signals: { nightlife: 1.5 }, interests: ['nightlife', 'festivals'], top: 'nightlife' },
  { key: 'wild', label: 'Wild animals up close', emoji: '🐆', gradient: 'linear-gradient(135deg,#3d5a24,#c9a23a)', signals: { wildlife: 1.5, remoteWilderness: 0.5 }, interests: ['wildlifeViewing'], top: 'wildlifeViewing' }, // Safari folded into Wildlife (2 Dec 2026)
  // "Total quiet" is a feeling, not an activity (owner, 5 Dec 2026): no interests, so it acts only through Crowds & prices and Social Vibe. Its
  // Scenic Landscapes interest had lifted Tuscany, Provence and Atacama into a February beach list.
  { key: 'quiet', label: 'Total quiet', emoji: '🌿', gradient: 'linear-gradient(135deg,#1f4a4a,#7fb59a)', signals: { relaxation: 1, remoteWilderness: 0.5 }, interests: [], peakNudge: 1, vibeBands: ['secluded', 'easygoing'] },
];

const VIBE_STRENGTH = 2;

/** Most photos a traveler can pick (owner, 2 Dec 2026: "let them pick up to 4"). */
export const MAX_VIBES = 4;

/**
 * The Crowds & prices step after the photo picks (owner, 2 Dec 2026): "Total quiet" moves it one step toward off peak, because its avoid-crowds
 * signal ranked nothing. Only a setting still at its starting point moves, so a step the traveler chose is never overridden; dropping the photo
 * takes back the step it added. `nudged` is whether a photo moved it last time.
 */
export function peakAfterVibes(peak: number, start: number, vibes: readonly string[], nudged: boolean): { peak: number; nudged: boolean } {
  const step = Math.max(0, ...vibes.map((k) => VIBES.find((v) => v.key === k)?.peakNudge ?? 0));
  if (nudged && peak === start + 1 && step === 0) return { peak: start, nudged: false };
  if (!nudged && step > 0 && peak === start) return { peak: Math.min(4, start + step), nudged: true };
  return { peak, nudged: nudged && step > 0 };
}

/** One photo pick applied to a profile, as a "yes" at double strength. */
export function applyVibe(profile: PreferenceProfile, vibe: Vibe): PreferenceProfile {
  const scaled = Object.fromEntries(Object.entries(vibe.signals).map(([k, v]) => [k, v * VIBE_STRENGTH]));
  return applySwipeToProfile(profile, { preferenceSignals: scaled } as unknown as DnaCard, 'yes');
}

/**
 * The Social Vibe bands after the photo picks: "Total quiet" keeps "Secluded & Quiet" and "Easygoing & Low-Key" (owner, 5 Dec 2026), so busy
 * places drop the way they do when someone leaves out the lively bands in the Basics. On 2 Dec it kept Secluded only, to keep Budapest out while
 * every photo interest was Like; once photo picks gave Top interests that rule halved Barbados, Maui and the Bahamas on a February beach trip. Only a setting still fully open changes; dropping the photo opens it again.
 * `all` is every band of the setting; `narrowed` is whether a photo narrowed it last time.
 */
export function vibeBandsAfterVibes(current: string[], all: readonly string[], vibes: readonly string[], narrowed: boolean): { bands: string[]; narrowed: boolean } {
  const want = VIBES.filter((v) => vibes.includes(v.key) && v.vibeBands).flatMap((v) => v.vibeBands!);
  const open = all.every((b) => current.includes(b));
  if (want.length && open) return { bands: all.filter((b) => want.includes(b)), narrowed: true };
  if (!want.length && narrowed) return { bands: [...all], narrowed: false };
  return { bands: current, narrowed: narrowed && want.length > 0 };
}
