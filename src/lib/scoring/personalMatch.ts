import { DEFAULT_MATCH_SETTINGS, type MatchSettings } from './matchSettings';

/**
 * Personalizing one interest's score (docs/matching-model.md; chip roles: owner, 2 Dec 2026).
 *
 * Chips come in two roles:
 *  - Defining chips (road riding, snorkeling, safari: a different way of doing the interest). When the traveler ticks some but not all of an
 *    interest's defining chips (or the only one it has), the interest is scored at the level of the best one they ticked: the place's curve is scaled so its peak equals
 *    that chip's rating. It can go up or down. A yes-or-no chip keeps the place's own level when it has it, and counts as `chipYesNoMissLevel`
 *    (3) when it lacks it, or 1 where a "no" means it truly cannot be done there (southern sky). A chip with no data recorded is left out.
 *  - Bonus chips (flavours: colourful reefs, links golf). They only add: up to `chipBonusPoints` on top, in proportion to how much of what was
 *    ticked the place has (one of one = full, one of three = a third), in full in months the interest scores 6+, half at 4 to 5.9, none
 *    below 4 (`personalScore`). A miss costs nothing.
 *
 * Each answered question is then a check, a Limit (wall) or a Lean (wish): what survives is 1 - (1 - keep) * (1 - fit). The checks multiply,
 * answers never take it below the floor (a share of the chip-set level), it never goes above 10, and a check with no data counts as a pass.
 */

export interface TickedChip {
  label: string;
  /** The place's 0 to 10 rating for this chip (for the month being scored when the chip is timed). Null = not recorded, which counts as fine. */
  rating: number | null;
  /** 'defines' sets the interest's level; 'bonus' (the default) only adds. */
  role?: 'bonus' | 'defines';
  /** A yes-or-no chip: a 0 means "no", which counts as the yes-or-no miss level rather than 0. */
  yesNo?: boolean;
  /** For a yes-or-no chip whose "no" means it truly cannot be done there (southern sky): the level a miss counts as instead. */
  missLevel?: number;
}

export interface AnswerCheck {
  kind: 'limit' | 'lean';
  /** How well the place matches this answer, 0 to 1. Null = not recorded, which counts as fine. */
  fit: number | null;
  /** The reason chip text for a miss. Empty = no chip for this question. */
  message: string;
}

export interface InterestMatchInput {
  /** The interest's live chips the traveler ticked, with this place's ratings. Ticking none, or every chip, asks for nothing in particular. */
  ticked: TickedChip[];
  /** How many chips the interest offers (live ones). */
  chipsOffered: number;
  /** How many of those are defining chips. Ticking all of them asks for nothing in particular. */
  definesOffered?: number;
  /** The place's peak score for this interest (0 to 10). Needed to scale to a defining chip's level and to add bonus points; without it chips change nothing. */
  peak?: number | null;
  /** Only the questions that are currently asked (see question-rules.ts), answered. */
  answers: AnswerCheck[];
}

export interface MatchReason {
  source: 'chip' | 'limit' | 'lean';
  message: string;
  /** The share of the interest's score this one check takes off, 0 to 1. */
  cost: number;
}

export interface InterestMatch {
  /** Multiply the interest's original score by this: below 1 lowers it, above 1 raises it (a defining chip the place is stronger at, or a bonus). */
  factor: number;
  /** The biggest knock-downs worth a chip, biggest first, at most `maxReasons`. */
  reasons: MatchReason[];
  /** The ticked chips this place matches fully, for the green "Matches" chip. These change no numbers. */
  matches: string[];
  /** Bonus points the place earns from bonus chips (0 to chipBonusPoints). Added per month by `personalScore`: in full where the month scores 6+, half at 4 to 5.9, none below 4. */
  bonus: number;
  /** The ticked bonus chips this place has at least some of: the ones the bonus points come from. */
  bonusFrom: string[];
  /** The defining chip that raised the interest above the place's own level (the place is stronger at it), or null. */
  raisedBy: string | null;
}

/** The chip level under which a place is "not much for" what was ticked, and the level from which it is good at it (owner's 0-10 scale). */
export const CHIP_WEAK_BELOW = 5;
export const CHIP_GOOD_FROM = 7;

/**
 * Why a defining chip lowered an interest, worded by how good the place is at what was ticked. A place that is good at it (7+) but better at
 * something else must never read "Not much for" (Palau: snorkeling 8, diving 10; owner, 4 Dec 2026).
 */
export function chipDropMessage(names: string[], level: number): string {
  const what = names.length === 1 ? names[0] : null;
  if (level < CHIP_WEAK_BELOW) return what ? `Not much for: ${what}` : 'Not much of what you picked';
  if (level < CHIP_GOOD_FROM) return what ? `Only fair for: ${what}` : 'Only fair for what you picked';
  return what ? `Good for ${what}, but not its very best` : 'Good for what you picked, but not its very best';
}

/** Bonus chips count in full in a month the interest scores at least this, half from BONUS_HALF_FROM, not at all below (owner, 3 Dec 2026). */
export const BONUS_FULL_FROM = 6;
export const BONUS_HALF_FROM = 4;
export const bonusShareFor = (monthScore: number): number => (monthScore >= BONUS_FULL_FROM ? 1 : monthScore >= BONUS_HALF_FROM ? 0.5 : 0);

export const survives = (keep: number, fit: number): number => 1 - (1 - keep) * (1 - Math.max(0, Math.min(1, fit)));

export function matchInterest(input: InterestMatchInput, s: MatchSettings = DEFAULT_MATCH_SETTINGS): InterestMatch {
  const parts: MatchReason[] = [];
  const matches: string[] = [];
  let factor = 1;
  let raisedBy: string | null = null;
  const peak = input.peak && input.peak > 0 ? input.peak : null;
  // A yes-or-no chip cannot say how good a place is: a "yes" keeps the place's own level, a "no" brings it down to the miss level.
  const level = (c: TickedChip): number | null => {
    if (c.rating === null) return null;
    if (!c.yesNo) return c.rating;
    return c.rating > 0 ? peak : Math.min(peak ?? 10, c.missLevel ?? s.chipYesNoMissLevel);
  };

  // Defining chips: the interest is scored at the best ticked one's level. Ticking every one of several asks for nothing in particular; an
  // interest with a single defining chip (Stargazing's southern sky) always counts it.
  const defining = input.ticked.filter((c) => c.role === 'defines');
  const definesOffered = input.definesOffered ?? defining.length;
  if (peak && defining.length > 0 && (defining.length < definesOffered || definesOffered === 1)) {
    const known = defining.map((c) => ({ c, v: level(c) })).filter((x): x is { c: TickedChip; v: number } => x.v !== null);
    if (known.length) {
      const best = known.reduce((a, b) => (b.v > a.v ? b : a));
      factor = Math.min(10, best.v) / peak;
      const names = defining.map((c) => c.label);
      if (factor < 1) parts.push({ source: 'chip', message: chipDropMessage(names, best.v), cost: 1 - factor });
      else if (factor > 1) raisedBy = best.c.label;
    }
  }

  // Bonus chips: only add, in proportion to how much of what was ticked the place has. The points go on per month (personalScore), so a
  // weak or off-season month gets half or none of them.
  const bonusChips = input.ticked.filter((c) => c.role !== 'defines');
  const share = bonusChips.length ? bonusChips.reduce((sum, c) => sum + (c.rating === null ? 0 : Math.min(1, c.rating / s.chipFullMatchRating)), 0) / bonusChips.length : 0;
  const bonus = s.chipBonusPoints * share;
  for (const c of input.ticked) if (c.rating !== null && c.rating >= s.chipFullMatchRating) matches.push(c.label);
  const bonusFrom = bonusChips.filter((c) => c.rating !== null && c.rating > 0).map((c) => c.label);

  // The floor guards against answers piling up; it applies on top of the chip level, so a defining chip can still bring an interest down to 1.
  const chipFactor = factor;
  for (const a of input.answers) {
    if (a.fit === null) continue;
    const f = survives(a.kind === 'limit' ? s.keepIfLimitMissed : s.keepIfLeanMissed, a.fit);
    factor *= f;
    if (1 - f > 0 && a.message) parts.push({ source: a.kind, message: a.message, cost: 1 - f });
  }

  factor = Math.max(s.interestFloor * chipFactor, factor);
  if (peak) factor = Math.min(factor, 10 / peak);
  const reasons = parts.filter((p) => p.cost >= s.reasonThreshold).sort((a, b) => b.cost - a.cost).slice(0, s.maxReasons);
  return { factor, reasons, matches, bonus, bonusFrom, raisedBy };
}

/** The key under which a place's bonus points for an interest ride along in InterestFactors (next to the interest's own factor). */
export const bonusKey = (interestKey: string) => `${interestKey}:bonus`;

/** One interest's score for one month after the traveler's chips and answers: scaled by the factor, plus any bonus points the month qualifies for, at most 10. */
export function personalScore(raw: number, placeFactors: Readonly<Record<string, number>> | undefined, interestKey: string, cap = true, withBonus = true): number {
  const scaled = raw * (placeFactors?.[interestKey] ?? 1);
  const bonus = withBonus ? (placeFactors?.[bonusKey(interestKey)] ?? 0) : 0;
  if (bonus <= 0) return scaled;
  const total = scaled + bonus * bonusShareFor(scaled);
  return cap ? Math.min(10, total) : total;
}
