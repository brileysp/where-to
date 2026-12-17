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
  /** A chip rated month by month (MONTHLY_CHIP_SOURCES): `rating` is that month's score and this is the interest's own score in the same month. */
  monthRaw?: number;
}

export interface AnswerCheck {
  kind: 'limit' | 'lean';
  /** How well the place matches this answer, 0 to 1. Null = not recorded, which counts as fine. */
  fit: number | null;
  /** The reason chip text for a miss. Empty = no chip for this question. */
  message: string;
  /** A lift-only answer (owner, 16 Dec 2026): a match adds up to answerLiftPoints, a miss costs nothing. False or missing = today's mark-down. */
  lift?: boolean;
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
  /** The place and interest (e.g. "p0075:diving"): steadies the decimal a defining chip lands on when the peak is a whole number (S18). */
  seed?: string;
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
  /** Bonus points the place earns from bonus chips (0 to chipBonusPoints) plus lift-only answers it matches (0 to answerLiftCap). Added per month by `personalScore`: in full where the month scores 6+, half at 4 to 5.9, none below 4. */
  bonus: number;
  /** The part of `bonus` that came from lift-only answers (0 to answerLiftCap). It shrinks as a month nears 10 (see liftHeadroom). */
  lift?: number;
  /**
   * The ticked chips to show as marks inside the interest's bar (owner, 4 Dec 2026): every defining chip that set the level, ✓ when the
   * place has it (7+ of 10, or "yes") and ✗ when not; bonus chips only when the place fully has them (7+), as ✓.
   */
  marks: ChipMark[];
}

/** Under this chip level (0 to 10) a place is "not much for" what was ticked; from it, "good for" it (owner, 4 Dec 2026: two wordings only). */
export const CHIP_WEAK_BELOW = 5;

/** One ticked chip shown as a mark: its own name, whether the place has it, and whether it defines the interest or is a bonus. */
export interface ChipMark {
  label: string;
  ok: boolean;
  role: 'defines' | 'bonus';
}

export const BONUS_FULL_FROM = 6;
export const BONUS_HALF_FROM = 4;
export const bonusShareFor = (monthScore: number): number => (monthScore >= BONUS_FULL_FROM ? 1 : monthScore >= BONUS_HALF_FROM ? 0.5 : 0);

/**
 * Whether a question opened by chips judges this place (owner, 16 Dec 2026: "the 'which animal would make the trip for you' is carried over
 * from safari. Pantanal is not a safari place. Fix that dynamic first."). A question asked because the traveler ticked a chip (Safari's
 * animals, vehicles and way into camp) is about that kind of trip, so it only counts at places that have the chip: rated
 * `chipFullMatchRating` (7) or more, or "yes" for a yes-or-no chip, the same line that puts a ✓ on the bar. Anywhere else it is no check.
 * `ratingOf` gives the place's rating for a chip (its best month for a month-by-month chip); null = not recorded.
 */
export function questionJudgesPlace(whenChips: readonly string[], ticked: readonly string[], ratingOf: (chipKey: string) => { rating: number | null; yesNo?: boolean }, s: MatchSettings = DEFAULT_MATCH_SETTINGS): boolean {
  if (whenChips.length === 0) return true;
  return whenChips.some((k) => {
    if (!ticked.includes(k)) return false;
    const { rating, yesNo } = ratingOf(k);
    if (rating === null) return false;
    return yesNo ? rating > 0 : rating >= s.chipFullMatchRating;
  });
}

export const survives = (keep: number, fit: number): number => 1 - (1 - keep) * (1 - Math.max(0, Math.min(1, fit)));

export function matchInterest(input: InterestMatchInput, s: MatchSettings = DEFAULT_MATCH_SETTINGS): InterestMatch {
  const parts: MatchReason[] = [];
  const matches: string[] = [];
  let factor = 1;
  const marks: ChipMark[] = [];
  const has = (c: TickedChip) => (c.yesNo ? (c.rating ?? 0) > 0 : (c.rating ?? 0) >= s.chipFullMatchRating);
  const peak = input.peak && input.peak > 0 ? input.peak : null;
  // The score this month may reach 10 and no more: against the best month normally, against this month for a month-by-month chip.
  let capAt = peak;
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
    // A month-by-month chip is compared in the same terms as the others: the level that would put this month's score on its own rating.
    const levelFor = (c: TickedChip): number | null => {
      if (c.monthRaw === undefined || c.rating === null) return level(c);
      return c.monthRaw > 0 ? (Math.min(10, c.rating) * peak) / c.monthRaw : null;
    };
    const known = defining.map((c) => ({ c, v: levelFor(c) })).filter((x): x is { c: TickedChip; v: number } => x.v !== null);
    if (known.length) {
      const best = known.reduce((a, b) => (b.v > a.v ? b : a));
      const monthly = best.c.monthRaw !== undefined;
      factor = monthly ? Math.min(10, best.c.rating ?? 0) / best.c.monthRaw! : Math.min(10, best.c.yesNo ? best.v : chipLevelWithPlaceTenths(best.v, peak, input.seed)) / peak;
      if (monthly) capAt = best.c.monthRaw!;
      const names = defining.map((c) => c.label);
      const shown = defining.filter((c) => c.rating !== null).map((c) => ({ label: c.label, ok: has(c), role: 'defines' as const }));
      marks.push(...shown.filter((m) => m.ok), ...shown.filter((m) => !m.ok));
      if (factor < 1 && (monthly ? best.c.rating ?? 0 : best.v) < CHIP_WEAK_BELOW) parts.push({ source: 'chip', message: names.length === 1 ? `Not much for: ${names[0]}` : 'Not much of what you picked', cost: 1 - factor });
    }
  }

  // Bonus chips: only add, in proportion to how much of what was ticked the place has. The points go on per month (personalScore), so a
  // weak or off-season month gets half or none of them.
  const bonusChips = input.ticked.filter((c) => c.role !== 'defines');
  const share = bonusChips.length ? bonusChips.reduce((sum, c) => sum + (c.rating === null ? 0 : Math.min(1, c.rating / s.chipFullMatchRating)), 0) / bonusChips.length : 0;
  const bonus = s.chipBonusPoints * share;
  for (const c of input.ticked) if (c.rating !== null && c.rating >= s.chipFullMatchRating) matches.push(c.label);
  for (const c of bonusChips) if (c.rating !== null && c.rating >= s.chipFullMatchRating) marks.push({ label: c.label, ok: true, role: 'bonus' });

  // The floor guards against answers piling up; it applies on top of the chip level, so a defining chip can still bring an interest down to 1.
  const chipFactor = factor;
  let lifted = 0;
  for (const a of input.answers) {
    if (a.fit === null) continue;
    if (a.lift) {
      lifted += s.answerLiftPoints * Math.max(0, Math.min(1, a.fit));
      continue;
    }
    const f = survives(a.kind === 'limit' ? s.keepIfLimitMissed : s.keepIfLeanMissed, a.fit);
    factor *= f;
    if (1 - f > 0 && a.message) parts.push({ source: a.kind, message: a.message, cost: 1 - f });
  }

  factor = Math.max(s.interestFloor * chipFactor, factor);
  if (capAt) factor = Math.min(factor, 10 / capAt);
  const reasons = parts.filter((p) => p.cost >= s.reasonThreshold).sort((a, b) => b.cost - a.cost).slice(0, s.maxReasons);
  // Answer lifts ride with the chip bonus: added per month, in full where the month scores 6+, half at 4 to 5.9 (personalScore).
  const lift = Math.min(s.answerLiftCap, lifted);
  return { factor, reasons, matches, bonus: bonus + lift, lift, marks };
}

/**
 * A defining chip's level, carrying the place's own tenths (S18, owner, 15 Dec 2026: "too many .5s"). Chip ratings are whole numbers
 * almost everywhere, so a Snorkeling trip put every place's best month on 7.0, 6.0, 5.0. The place's own best month (its peak, whose
 * last digits are already even, S01) lends its decimal: a 7 at a place that peaks at 8.3 lands on 7.3, at 8.6 on 6.6 (the decimal is
 * taken as -0.5 to +0.4, so it moves a rating by at most half a point and not at all on average). A 0 or a 10 is kept as it is, and so
 * are yes-or-no chips (their level is the place's own peak or the set miss level).
 */
export function chipLevelWithPlaceTenths(level: number, peak: number, seed?: string): number {
  // A 0 or 10 stays, and so does a chip that only confirms the place's own level (it changes nothing to begin with).
  if (level <= 0 || level >= 10 || Math.abs(level - peak) < 0.05) return level;
  let tenths = Math.round(peak * 10) / 10 - Math.round(peak);
  // A peak on a whole number (the best dive months often sit at 10.0) has no decimal to lend: a fixed nudge for this place and interest
  // stands in, the same kind of stable per-place nudge the month charts use (rank.ts monthTexture). Never random between visits.
  if (Math.abs(tenths) < 0.05 && seed) tenths = [-0.4, -0.3, -0.2, -0.1, 0.1, 0.2, 0.3, 0.4][seedHash(seed) % 8];
  return Math.max(0.1, Math.min(10, Math.round((level + tenths) * 10) / 10));
}

/** A stable whole number from a string (FNV-1a), for nudges that must not change between visits. */
function seedHash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/** The key under which a place's bonus points for an interest ride along in InterestFactors (next to the interest's own factor). */
export const bonusKey = (interestKey: string) => `${interestKey}:bonus`;
/** The key for the lift-only answers' share of the bonus (part of what bonusKey holds), so it can shrink near the top on its own. */
export const liftKey = (interestKey: string) => `${interestKey}:lift`;
/**
 * How much of an answer lift a month keeps, by how near 10 it already is: all of it up to 8.0, half at 9.0, a tenth at 9.8, none at 10
 * (owner, 17 Dec 2026, on the artifact "Passport area, list tips and the 10.0 lift": "sure!" to "+0.5, shrinks near the top"). Measured
 * then: the top of a one-interest list is no more crowded than with no lift at all. Chip bonus points are not shrunk. P85.
 */
export const liftHeadroom = (monthScore: number): number => Math.max(0, Math.min(1, (10 - monthScore) / 2));

/** The key under which a month's own factor rides along, for interests with a month-by-month chip (0 = January). */
export const monthKey = (interestKey: string, monthIdx: number) => `${interestKey}@${monthIdx}`;

/** One interest's score for one month after the traveler's chips and answers: scaled by the factor, plus any bonus points the month qualifies for, at most 10. Pass the month so a month-by-month chip's own factor is used. */
export function personalScore(raw: number, placeFactors: Readonly<Record<string, number>> | undefined, interestKey: string, cap = true, withBonus = true, monthIdx?: number): number {
  const own = monthIdx === undefined ? undefined : placeFactors?.[monthKey(interestKey, monthIdx)];
  const scaled = raw * (own ?? placeFactors?.[interestKey] ?? 1);
  const bonus = withBonus ? (placeFactors?.[bonusKey(interestKey)] ?? 0) : 0;
  if (bonus <= 0) return scaled;
  const lift = Math.min(bonus, withBonus ? (placeFactors?.[liftKey(interestKey)] ?? 0) : 0);
  const total = scaled + ((bonus - lift) + lift * liftHeadroom(scaled)) * bonusShareFor(scaled);
  return cap ? Math.min(10, total) : total;
}
