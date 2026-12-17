/**
 * The numbers behind personalization (docs/matching-model.md). Most are something a traveler's answers can take away from a place's original
 * score, written as "what the place keeps"; chips can also raise an interest (bonus points, or a defining chip the place is stronger at). They live in one place, can be changed in the admin (Matching tab) without a deploy, and the
 * database only stores what was changed.
 */

export interface MatchSettings {
  /** Bonus chips: the most points a place gains for an interest when it has everything the traveler ticked (a share of it for a partial match). */
  chipBonusPoints: number;
  /** Defining yes-or-no chips: the level (0 to 10) the interest is scored at when the place lacks the one the traveler ticked. */
  chipYesNoMissLevel: number;
  /** A chip rating at or above this counts as a full match (a bonus chip gives its full points). */
  chipFullMatchRating: number;
  /** A Limit answer (safety, skill, rules, weather you cannot stand) is completely missed: the place keeps this share. */
  keepIfLimitMissed: number;
  /** A Lean answer (a preference) is completely missed: the place keeps this share. */
  keepIfLeanMissed: number;
  /** However many things are missed, an interest never keeps less than this share of its original score. */
  interestFloor: number;
  /** A miss that takes off at least this share gets a reason chip on the place card. */
  reasonThreshold: number;
  /** Most reason chips per place card. */
  maxReasons: number;
  /** Trip length: hours of airports and transfers added to the flying time, both ways together. */
  tripAirportHours: number;
  /** Trip length: up to this share of the trip in transit is fine; above it the place ranks a little lower. */
  tripStretchShare: number;
  /** Trip length: above this share the trip is mostly travel and the place ranks much lower. */
  tripFarShare: number;
  /** What a place keeps of its score when the flights are a stretch for the trip length. */
  keepIfTripStretch: number;
  /** What a place keeps when the trip would be mostly travel. */
  keepIfTripFar: number;
  /** Trip length: the longest flight each way that fits a long weekend, and a week (hours). Two weeks or more have no limit. */
  tripLimitWeekendHours: number;
  tripLimitWeekHours: number;
  /** What a place keeps of its score when its flight is over the limit for the trip length. It still shows, much lower. */
  keepIfOverTripLimit: number;
  /** A flight longer than this (hours) usually needs a stop, so the stop's hours are added before comparing. */
  tripStopOverHours: number;
  tripStopHours: number;
  /** Budget, Climate, Social vibe or Physical demand: a place with none of the levels the traveler kept for one of them keeps this share of its score (once for each such group). */
  keepIfBandMissed: number;
  /** What kind of place: a place none of whose kinds is still on keeps this share of its score. It still shows, near the bottom. */
  keepIfKindOff: number;
  /**
   * Peak or off peak (Crowds & prices): points a place's score moves for each point its month is busier or quieter than a typical month for that
   * place (a peak month is 1 to 5 points below typical depending on how extreme its peak is, a low-season month 3 above; see seasonCrowds.ts). The
   * middle step is neutral and changes nothing. A negative number prefers busy times; a positive one prefers quiet times. A place whose season
   * makes little difference barely moves. Unlike every number above, this one can move a place up as well as down.
   */
  peakStepPeak: number;
  peakStepLeanPeak: number;
  peakStepLeanOff: number;
  peakStepOff: number;
  /** A quiz answer the place matches adds up to this many points to the interest (owner, 16 Dec 2026: "let's try the .5 boost"); a miss costs nothing, except the cautious answers in answerLowers.ts. */
  answerLiftPoints: number;
  /** All of one interest's answer lifts together add at most this many points. */
  answerLiftCap: number;
  /** Similar places cards: a score gap this small or smaller is "About even"; anything bigger is a win (owner, 12 Dec 2026). */
  similarTieGap: number;
}

export const DEFAULT_MATCH_SETTINGS: MatchSettings = {
  // 3 Dec 2026 (owner): chips have roles. Defining chips set the interest's level (up or down); bonus chips add up to this many points; a miss costs nothing.
  // Replaces keepIfChipMissed (0.85), which only ever lowered a score.
  chipBonusPoints: 1,
  answerLiftPoints: 0.5,
  answerLiftCap: 1,
  chipYesNoMissLevel: 3,
  chipFullMatchRating: 7,
  keepIfLimitMissed: 0.65,
  keepIfLeanMissed: 0.85,
  interestFloor: 0.3,
  reasonThreshold: 0.15,
  maxReasons: 2,
  tripAirportHours: 8,
  tripStretchShare: 0.25,
  tripFarShare: 0.45,
  keepIfTripStretch: 0.85,
  keepIfTripFar: 0.6,
  // 30 Nov 2026: owner chose a flight limit per trip length; a place past it is docked, not hidden.
  tripLimitWeekendHours: 6,
  tripLimitWeekHours: 14,
  keepIfOverTripLimit: 0.35,
  tripStopOverHours: 10,
  tripStopHours: 2,
  // 22 Nov 2026: this was a fixed 0.5 in rank.ts (bandPenalty); it is the same number, now editable.
  keepIfBandMissed: 0.5,
  // 16 Dec 2026 (owner): "I think continent SHOULD turn off, just not place type. for place type, let's do 20% and use B."
  keepIfKindOff: 0.2,
  peakStepPeak: -0.25,
  peakStepLeanPeak: -0.125,
  peakStepLeanOff: 0.125,
  peakStepOff: 0.25,
  // 12 Dec 2026 (owner): "Let's do .7 or less = tie, for now. Make this an adjustable value."
  similarTieGap: 0.7,
};

export interface MatchSettingField {
  key: keyof MatchSettings;
  label: string;
  help: string;
  min: number;
  max: number;
  step: number;
  /** Shown as a percent (the value is stored as 0 to 1). */
  percent: boolean;
}

/** What the admin screen shows, in order. Plain language: each of these is how much a place keeps, so a lower number is harsher. */
export const MATCH_SETTING_FIELDS: MatchSettingField[] = [
  { key: 'chipBonusPoints', label: 'Bonus chips: most points added', help: 'Bonus chips are flavours (colourful reefs, links golf). A place that has everything the traveler ticked gains this many points for that interest; one of three ticked gains a third. In full in months the interest scores 6+, half at 4 to 5.9, none below 4. A miss costs nothing.', min: 0, max: 3, step: 0.25, percent: false },
  { key: 'chipYesNoMissLevel', label: 'Defining yes-or-no chip the place lacks: score it at', help: 'Defining chips set the interest\'s level: ticking only Snorkeling scores the place at its snorkeling rating. For a yes-or-no chip (an aurora oval, a dark-sky park) a "no" is scored at this level instead of 0. Southern sky and southern lights use 1, since a "no" there means it cannot be done.', min: 0, max: 6, step: 0.5, percent: false },
  { key: 'chipFullMatchRating', label: 'A chip rating that counts as a full match', help: 'Chips are rated 0 to 10 per place. A bonus chip at or above this gives its full points; below it, a share.', min: 3, max: 10, step: 0.5, percent: false },
  { key: 'keepIfLimitMissed', label: 'Misses a Limit answer', help: 'Limits are safety, skill, rules and weather you cannot stand: a certification, altitude, water too cold, bathing customs. One miss should decide a place.', min: 0.1, max: 1, step: 0.05, percent: true },
  { key: 'keepIfLeanMissed', label: 'Misses a Lean answer', help: 'Leans are preferences: left or right waves, apres-ski, the animals you hope for. Several of them add up slowly and should never bury a place.', min: 0.5, max: 1, step: 0.05, percent: true },
  { key: 'interestFloor', label: 'Never keeps less than', help: 'However many things are missed, an interest keeps at least this much of its original score.', min: 0.1, max: 0.9, step: 0.05, percent: true },
  { key: 'reasonThreshold', label: 'Show a reason chip when a miss takes off at least', help: 'Smaller losses are applied quietly with no chip.', min: 0.05, max: 0.5, step: 0.05, percent: true },
  { key: 'maxReasons', label: 'Most reason chips on a place card', help: 'The biggest losses are shown first.', min: 1, max: 4, step: 1, percent: false },
  { key: 'tripAirportHours', label: 'Airport and transfer time per trip (hours)', help: 'How long it takes to fly there depends on the distance; this adds the airports, connections and transfers, both ways together, before comparing with the trip length.', min: 0, max: 24, step: 1, percent: false },
  { key: 'tripStretchShare', label: 'Trip length: share of the trip in transit that is still fine', help: 'Up to this share, a place is not affected by the traveler\'s trip length. Above it, the place is a stretch.', min: 0.05, max: 0.6, step: 0.05, percent: true },
  { key: 'tripFarShare', label: 'Trip length: share that makes the trip mostly travel', help: 'Above this share of the trip in transit, the place is mostly travel.', min: 0.1, max: 0.9, step: 0.05, percent: true },
  { key: 'keepIfTripStretch', label: 'Keeps this much when the flights are a stretch', help: 'A place whose flights take more than the fine share of the trip keeps this share of its score. Trip length never hides a place.', min: 0.3, max: 1, step: 0.05, percent: true },
  { key: 'keepIfTripFar', label: 'Keeps this much when the trip would be mostly travel', help: 'A place whose flights take most of the trip keeps this share of its score.', min: 0.2, max: 1, step: 0.05, percent: true },
  { key: 'tripLimitWeekendHours', label: 'Long weekend: longest flight each way (hours)', help: 'A place whose flight is longer than this, for a long weekend, keeps only the share below of its score. It still shows, lower down.', min: 2, max: 16, step: 0.5, percent: false },
  { key: 'tripLimitWeekHours', label: '1 week: longest flight each way (hours)', help: 'The same for a one-week trip. Two weeks or more have no limit.', min: 4, max: 24, step: 0.5, percent: false },
  { key: 'keepIfOverTripLimit', label: 'Keeps this much when the flight is over the trip-length limit', help: 'Low enough that a far place drops well down the list, but it is never hidden.', min: 0.05, max: 1, step: 0.05, percent: true },
  { key: 'tripStopOverHours', label: 'Flights longer than this usually need a stop (hours)', help: 'Our flight times are a straight line. Longer flights get the stop hours below added before any trip-length check.', min: 4, max: 20, step: 0.5, percent: false },
  { key: 'tripStopHours', label: 'Hours added for the stop', help: 'Added to each flight longer than the hours above.', min: 0, max: 8, step: 0.5, percent: false },
  { key: 'keepIfBandMissed', label: 'Misses a Budget, Climate, Vibe or Physical level you kept', help: 'Budget, Climate, Social vibe and Physical demand start with every level on. Once a level is left out, a place that offers none of the levels still on keeps this share of its score, once for each of the four groups it misses. This is the strictest number here on purpose: a place you cannot afford, or that is freezing in your month, is not a match for you. It never hides a place.', min: 0.2, max: 1, step: 0.05, percent: true },
  { key: 'keepIfKindOff', label: 'Is none of the kinds of place you kept', help: 'What kind of place starts with every kind on. A place none of whose kinds is still on (Paris with City off) keeps this share of its score, so it sinks near the bottom but still shows and can be found. Parts of the world are different: a part turned off hides its places.', min: 0.05, max: 1, step: 0.05, percent: true },
  { key: 'peakStepPeak', label: 'Crowds & prices: "Peak times" moves a score by', help: 'Points moved per point a month is busier or quieter than typical for that place. Negative means busy, expensive months gain and quiet ones lose. A peak month of an extreme-peak place is 5 points below typical, so -0.25 is about 1.25 points. Places with no real season barely move.', min: -1, max: 0, step: 0.025, percent: false },
  { key: 'peakStepLeanPeak', label: 'Crowds & prices: "Leaning peak" moves a score by', help: 'The same, one step toward the middle. The middle step moves nothing.', min: -1, max: 0, step: 0.025, percent: false },
  { key: 'peakStepLeanOff', label: 'Crowds & prices: "Leaning off peak" moves a score by', help: 'Positive means quiet, cheaper months gain and busy ones lose.', min: 0, max: 1, step: 0.025, percent: false },
  { key: 'peakStepOff', label: 'Crowds & prices: "Off peak" moves a score by', help: 'The far end: an extreme-peak place loses about 1.25 points in its busiest months and a low-season month gains about 0.75 at the default.', min: 0, max: 1, step: 0.025, percent: false },
  { key: 'similarTieGap', label: 'Similar places: a score gap this small or smaller is "About even"', help: 'On the Similar places cards (a place\'s About tab), two places whose scores for an interest that month are this close count as about even; a bigger gap is a win for the higher one, the same rule for both places. At 0.7, Rioja 9.7 against Douro 9.4 for wine is about even, and Basque Country 6.0 against Rioja 5.4 for nightlife is a win. Scores are compared at one decimal, as the card shows them.', min: 0.1, max: 2, step: 0.1, percent: false },
];

export type MatchSettingsOverride = Partial<Record<keyof MatchSettings, number>>;

/** Keeps only valid numbers inside each field's range; anything else falls back to the default. */
export function mergeMatchSettings(override: unknown): MatchSettings {
  const out: MatchSettings = { ...DEFAULT_MATCH_SETTINGS };
  if (!override || typeof override !== 'object') return out;
  for (const f of MATCH_SETTING_FIELDS) {
    const v = (override as Record<string, unknown>)[f.key];
    if (typeof v === 'number' && Number.isFinite(v) && v >= f.min && v <= f.max) out[f.key] = v;
  }
  out.maxReasons = Math.round(out.maxReasons);
  out.tripAirportHours = Math.round(out.tripAirportHours);
  return out;
}

/** The first problem with a set of numbers, or null. The floor must sit below what a full miss keeps, or the floor would hide the difference. */
export function matchSettingsProblem(s: MatchSettings): string | null {
  for (const f of MATCH_SETTING_FIELDS) {
    const v = s[f.key];
    if (!Number.isFinite(v) || v < f.min || v > f.max) return `${f.label}: use a number from ${f.percent ? Math.round(f.min * 100) + '%' : f.min} to ${f.percent ? Math.round(f.max * 100) + '%' : f.max}`;
  }
  if (s.interestFloor > s.keepIfLimitMissed) return 'The floor cannot be higher than what a place keeps for a missed Limit, or that miss would make no difference';
  if (s.tripStretchShare >= s.tripFarShare) return 'The share of the trip that is fine must be lower than the share that makes it mostly travel';
  if (s.keepIfTripFar > s.keepIfTripStretch) return 'A mostly-travel trip cannot keep more of the score than a stretch one';
  if (s.tripLimitWeekendHours > s.tripLimitWeekHours) return 'The long-weekend flight limit cannot be longer than the one-week limit';
  if (!(s.peakStepPeak <= s.peakStepLeanPeak && s.peakStepLeanPeak <= 0 && 0 <= s.peakStepLeanOff && s.peakStepLeanOff <= s.peakStepOff)) return 'The Crowds & prices steps must run from Peak times (most negative) through the neutral middle to Off peak (most positive)';
  return null;
}
