/**
 * The numbers behind personalization (docs/matching-model.md). Every one is something a traveler's chips or answers can take away from a place's
 * original score, written as "what the place keeps". They live in one place, can be changed in the admin (Matching tab) without a deploy, and the
 * database only stores what was changed. A place is never pushed above its original score.
 */

export interface MatchSettings {
  /** The traveler ticked chips and the place has none of them (rating 0): it keeps this share of the interest's score. A chip is a wall: you came for it. */
  keepIfChipMissed: number;
  /** A chip rating at or above this counts as a full match. */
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
}

export const DEFAULT_MATCH_SETTINGS: MatchSettings = {
  // 21 Nov 2026 (owner): 0.5 -> 0.85. A tick is a wish, not a wall: someone who ticks Primates still wants Torres del Paine's pumas. The best ticked chip already
  // decides (any match keeps the full score), so this only sizes the mark-down when nothing ticked is offered.
  keepIfChipMissed: 0.85,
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
  peakStepPeak: -0.25,
  peakStepLeanPeak: -0.125,
  peakStepLeanOff: 0.125,
  peakStepOff: 0.25,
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
  { key: 'keepIfChipMissed', label: 'Has none of the chips you ticked', help: 'The place keeps this much of its score for that interest when it offers nothing you ticked. If you ticked only "Big mountain climbs" and it has none.', min: 0.1, max: 1, step: 0.05, percent: true },
  { key: 'chipFullMatchRating', label: 'A chip rating that counts as a full match', help: 'Chips are rated 0 to 10 per place. At or above this the place keeps all of its score; below it the loss grows as the rating falls.', min: 3, max: 10, step: 0.5, percent: false },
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
  { key: 'peakStepPeak', label: 'Crowds & prices: "Peak times" moves a score by', help: 'Points moved per point a month is busier or quieter than typical for that place. Negative means busy, expensive months gain and quiet ones lose. A peak month of an extreme-peak place is 5 points below typical, so -0.25 is about 1.25 points. Places with no real season barely move.', min: -1, max: 0, step: 0.025, percent: false },
  { key: 'peakStepLeanPeak', label: 'Crowds & prices: "Leaning peak" moves a score by', help: 'The same, one step toward the middle. The middle step moves nothing.', min: -1, max: 0, step: 0.025, percent: false },
  { key: 'peakStepLeanOff', label: 'Crowds & prices: "Leaning off peak" moves a score by', help: 'Positive means quiet, cheaper months gain and busy ones lose.', min: 0, max: 1, step: 0.025, percent: false },
  { key: 'peakStepOff', label: 'Crowds & prices: "Off peak" moves a score by', help: 'The far end: an extreme-peak place loses about 1.25 points in its busiest months and a low-season month gains about 0.75 at the default.', min: 0, max: 1, step: 0.025, percent: false },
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
  if (s.interestFloor > Math.min(s.keepIfChipMissed, s.keepIfLimitMissed)) return 'The floor cannot be higher than what a place keeps for a missed chip or Limit, or those misses would make no difference';
  if (s.tripStretchShare >= s.tripFarShare) return 'The share of the trip that is fine must be lower than the share that makes it mostly travel';
  if (s.keepIfTripFar > s.keepIfTripStretch) return 'A mostly-travel trip cannot keep more of the score than a stretch one';
  if (s.tripLimitWeekendHours > s.tripLimitWeekHours) return 'The long-weekend flight limit cannot be longer than the one-week limit';
  if (!(s.peakStepPeak <= s.peakStepLeanPeak && s.peakStepLeanPeak <= 0 && 0 <= s.peakStepLeanOff && s.peakStepLeanOff <= s.peakStepOff)) return 'The Crowds & prices steps must run from Peak times (most negative) through the neutral middle to Off peak (most positive)';
  return null;
}
