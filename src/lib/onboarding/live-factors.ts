import type { InterestFactors } from '@/lib/scoring/rank';
import type { MatchSettings } from '@/lib/scoring/matchSettings';
import { matchFromFits, type PlaceMatchFits } from '@/lib/scoring/matchTable';
import { bonusKey, type ChipLevel, type MatchReason } from '@/lib/scoring/personalMatch';
import type { InterestAnswers } from './profile';
import type { MatchSetups } from './live-types';

/**
 * What the traveler's chips and answers do to every place's score, interest by interest (docs/matching-model.md). Feeds the ranking
 * (`factors`) and the place sheet (`notes`: the reasons for a drop and the chips a place matches fully).
 */

export type MatchFitsByInterest = Record<string, Record<string, PlaceMatchFits>>;

export interface PlaceNote {
  /** What this interest's score is multiplied by: below 1 lowers it, above 1 raises it (a defining chip the place is stronger at, or a bonus). */
  factor: number;
  reasons: MatchReason[];
  matches: string[];
  /** The ticked bonus chips the place has some of, so the place sheet can say where bonus points came from. */
  bonusFrom?: string[];
  /** The ticked defining chips and the level they set, for the short line inside the interest's bar. */
  chip?: ChipLevel | null;
}

export interface LiveMatch {
  factors: InterestFactors;
  /** Place id, then interest key. Only interests the traveler has changed something for. */
  notes: Record<string, Record<string, PlaceNote>>;
}

export function liveMatch(args: {
  /** The interests the traveler has (picked or added). */
  interests: readonly string[];
  setups: MatchSetups;
  fits: MatchFitsByInterest;
  /** Ticked chips per interest. */
  ticked: Record<string, string[]>;
  qa: InterestAnswers;
  /** The month the traveler is going, 0 = January; null when none is chosen. */
  month?: number | null;
  settings?: MatchSettings;
}): LiveMatch {
  const factors: InterestFactors = {};
  const notes: LiveMatch['notes'] = {};
  for (const k of args.interests) {
    const setup = args.setups[k];
    const perPlace = args.fits[k];
    if (!setup || !perPlace) continue;
    const ticked = args.ticked[k] ?? [];
    const answers = args.qa[k] ?? {};
    if (ticked.length === 0 && Object.keys(answers).length === 0) continue;
    for (const [placeId, fits] of Object.entries(perPlace)) {
      const m = matchFromFits({ content: setup.content, fits, ticked, answers, month: args.month, settings: args.settings });
      const moved = Math.abs(m.factor - 1) > 1e-6 || m.bonus > 0;
      if (Math.abs(m.factor - 1) > 1e-6) (factors[placeId] ??= {})[k] = m.factor;
      if (m.bonus > 0) (factors[placeId] ??= {})[bonusKey(k)] = m.bonus;
      if (moved || m.matches.length) (notes[placeId] ??= {})[k] = { factor: m.factor, reasons: m.reasons, matches: m.matches, bonusFrom: m.bonusFrom, chip: m.chip };
    }
  }
  return { factors, notes };
}
