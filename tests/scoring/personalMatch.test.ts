import { describe, it, expect } from 'vitest';
import { bonusKey, matchInterest, personalScore, survives } from '@/lib/scoring/personalMatch';
import { DEFAULT_MATCH_SETTINGS, matchSettingsProblem, mergeMatchSettings } from '@/lib/scoring/matchSettings';

const chip = (label: string, rating: number | null) => ({ label, rating });
const def = (label: string, rating: number | null) => ({ label, rating, role: 'defines' as const });
const limit = (fit: number | null, message = 'Limit missed') => ({ kind: 'limit' as const, fit, message });
const lean = (fit: number | null, message = 'Lean missed') => ({ kind: 'lean' as const, fit, message });

describe('what survives one check', () => {
  it('keeps everything on a full match and the "keep" share on a complete miss', () => {
    expect(survives(0.5, 1)).toBe(1);
    expect(survives(0.5, 0)).toBe(0.5);
    expect(survives(0.85, 0)).toBeCloseTo(0.85);
  });
  it('loses a part of the miss for a near miss, and never goes above 1 or below the keep share', () => {
    expect(survives(0.5, 0.5)).toBeCloseTo(0.75);
    expect(survives(0.5, 3)).toBe(1);
    expect(survives(0.5, -2)).toBe(0.5);
  });
});

describe('matching one interest', () => {
  it('changes nothing when no chips are ticked, or every chip is', () => {
    expect(matchInterest({ ticked: [], chipsOffered: 4, answers: [] }).factor).toBe(1);
    const all = [chip('A', 0), chip('B', 0), chip('C', 0), chip('D', 0)];
    expect(matchInterest({ ticked: all, chipsOffered: 4, answers: [] }).factor).toBe(1);
  });
  it('scores the interest at the best ticked defining chip, up or down (owner, 3 Dec 2026)', () => {
    // Only snorkeling at a place rated 8 for snorkeling & diving and 4 for snorkeling: it scores 4.
    expect(8 * matchInterest({ ticked: [def('Snorkeling', 4)], chipsOffered: 3, definesOffered: 2, answers: [], peak: 8 }).factor).toBeCloseTo(4);
    // Only road riding in Rwanda (cycling 9, road riding 4): it scores 4.
    expect(9 * matchInterest({ ticked: [def('Road riding', 4)], chipsOffered: 4, definesOffered: 3, answers: [], peak: 9 }).factor).toBeCloseTo(4);
    // Only safari at a place rated 6 for wildlife but 9 for safari: it goes up to 9.
    expect(6 * matchInterest({ ticked: [def('Safari', 9)], chipsOffered: 6, definesOffered: 6, answers: [], peak: 6 }).factor).toBeCloseTo(9);
    // Two defining chips: the better one counts, so ticking more never lowers a place.
    const one = matchInterest({ ticked: [def('Road', 4)], chipsOffered: 4, definesOffered: 4, answers: [], peak: 9 }).factor;
    const two = matchInterest({ ticked: [def('Road', 4), def('Gravel', 7)], chipsOffered: 4, definesOffered: 4, answers: [], peak: 9 }).factor;
    expect(two).toBeGreaterThan(one);
    expect(9 * two).toBeCloseTo(7);
  });
  it('changes nothing when every defining chip is ticked, or there is no known peak', () => {
    expect(matchInterest({ ticked: [def('A', 2), def('B', 3)], chipsOffered: 4, definesOffered: 2, answers: [], peak: 8 }).factor).toBe(1);
    expect(matchInterest({ ticked: [def('A', 2)], chipsOffered: 4, definesOffered: 2, answers: [] }).factor).toBe(1);
  });
  it('always counts the only defining chip an interest has (Stargazing: southern sky)', () => {
    expect(9 * matchInterest({ ticked: [{ ...def('Southern sky', 0), yesNo: true, missLevel: 1 }], chipsOffered: 4, definesOffered: 1, answers: [], peak: 9 }).factor).toBeCloseTo(1);
  });
  it('earns up to the bonus points for bonus chips, by share, and never takes anything for a miss', () => {
    const bonus = (ticked: ReturnType<typeof chip>[]) => matchInterest({ ticked, chipsOffered: 4, answers: [], peak: 6 });
    expect(bonus([chip('Reefs', 10)]).bonus).toBeCloseTo(1);
    expect(bonus([chip('Reefs', 10), chip('Wrecks', 0), chip('Walls', 0)]).bonus).toBeCloseTo(1 / 3);
    expect(bonus([chip('Reefs', 3.5)]).bonus).toBeCloseTo(0.5);
    expect(bonus([chip('Wrecks', 0)]).bonus).toBe(0);
    expect(bonus([chip('Wrecks', 0)]).factor).toBe(1);
  });
  it('adds bonus points in full in months scoring 6+, half at 4 to 5.9, none below 4 (owner, 3 Dec 2026)', () => {
    const f = { aurora: 1, [bonusKey('aurora')]: 1 };
    expect(personalScore(9.6, f, 'aurora')).toBeCloseTo(10);
    expect(personalScore(6, f, 'aurora')).toBeCloseTo(7);
    expect(personalScore(5, f, 'aurora')).toBeCloseTo(5.5);
    expect(personalScore(4, f, 'aurora')).toBeCloseTo(4.5);
    expect(personalScore(3.9, f, 'aurora')).toBeCloseTo(3.9);
    // Lofoten in July: no bonus at all.
    expect(personalScore(1.7, f, 'aurora')).toBeCloseTo(1.7);
    // The tier reads the month after the chip level and answers have been applied.
    expect(personalScore(8, { aurora: 0.5, [bonusKey('aurora')]: 1 }, 'aurora')).toBeCloseTo(4.5);
  });
  it('scores a defining yes-or-no chip the place lacks at 3, or at its own miss level, and leaves a place that has it at its own level', () => {
    expect(4.9 * matchInterest({ ticked: [{ ...def('Southern sky', 10), yesNo: true, missLevel: 1 }], chipsOffered: 4, definesOffered: 1, answers: [], peak: 4.9 }).factor).toBeCloseTo(4.9);
    expect(2 * matchInterest({ ticked: [{ ...def('Hut-to-hut', 0), yesNo: true }], chipsOffered: 5, definesOffered: 5, answers: [], peak: 2 }).factor).toBeCloseTo(2);
    expect(8 * matchInterest({ ticked: [{ ...def('Hut-to-hut', 0), yesNo: true }], chipsOffered: 5, definesOffered: 5, answers: [], peak: 8 }).factor).toBeCloseTo(3);
    expect(9 * matchInterest({ ticked: [{ ...def('Southern sky', 0), yesNo: true, missLevel: 1 }], chipsOffered: 4, definesOffered: 2, answers: [], peak: 9 }).factor).toBeCloseTo(1);
  });
  it('never takes an interest above 10', () => {
    const m = matchInterest({ ticked: [def('Safari', 10), chip('Big cats', 10)], chipsOffered: 6, definesOffered: 3, answers: [], peak: 9.5 });
    expect(personalScore(9.5, { w: m.factor, [bonusKey('w')]: m.bonus }, 'w')).toBeCloseTo(10);
  });
  it('counts a rating at or above the full-match rating as a full match', () => {
    expect(matchInterest({ ticked: [chip('X', 10)], chipsOffered: 4, answers: [] }).matches).toEqual(['X']);
  });
  it('treats missing data as a pass, for chips and for answers', () => {
    expect(matchInterest({ ticked: [chip('X', null)], chipsOffered: 4, answers: [limit(null), lean(null)] }).factor).toBe(1);
  });
  it('lets one Limit miss decide a place and Lean misses add up slowly', () => {
    expect(matchInterest({ ticked: [], chipsOffered: 4, answers: [limit(0)] }).factor).toBe(0.65);
    expect(matchInterest({ ticked: [], chipsOffered: 4, answers: [lean(0), lean(0), lean(0)] }).factor).toBeCloseTo(0.85 ** 3);
  });
  it('never goes below the floor however much is missed', () => {
    const r = matchInterest({ ticked: [chip('X', 0)], chipsOffered: 4, answers: [limit(0), limit(0), limit(0), lean(0)] });
    expect(r.factor).toBe(DEFAULT_MATCH_SETTINGS.interestFloor);
  });
  it('gives reason chips for the biggest losses only, at most two, and none below the threshold', () => {
    const r = matchInterest({ ticked: [def('Orcas', 2)], chipsOffered: 4, definesOffered: 3, answers: [limit(0, 'Needs a higher dive certification'), lean(0, 'No right-hand waves'), lean(0.9, 'tiny')], peak: 8 });
    expect(r.reasons.map((x) => x.message)).toEqual(['Not much for: Orcas', 'Needs a higher dive certification']);
    expect(matchInterest({ ticked: [], chipsOffered: 4, answers: [lean(0.9, 'tiny')] }).reasons).toEqual([]);
  });
  it('gives no chip to a question with no message, though it still lowers the score', () => {
    const r = matchInterest({ ticked: [], chipsOffered: 4, answers: [limit(0, '')] });
    expect(r.factor).toBe(0.65);
    expect(r.reasons).toEqual([]);
  });
  it('follows the settings it is given', () => {
    const harsher = mergeMatchSettings({ keepIfLimitMissed: 0.3, interestFloor: 0.2 });
    expect(matchInterest({ ticked: [], chipsOffered: 4, answers: [limit(0)] }, harsher).factor).toBeCloseTo(0.3);
  });
  it('leaves a place that scores 9 alone when it lacks the one bonus chip ticked', () => {
    // Replaced 3 Dec 2026: a bonus chip the place lacks now costs nothing.
    expect(9 * matchInterest({ ticked: [chip('Big mountain climbs', 0)], chipsOffered: 4, answers: [], peak: 9 }).factor).toBe(9);
  });
});

describe('the settings', () => {
  it('keeps only valid numbers in range and falls back to the defaults for the rest', () => {
    const s = mergeMatchSettings({ keepIfLeanMissed: 0.7, keepIfLimitMissed: 5, interestFloor: 'x', maxReasons: 3.4, bogus: 1 });
    expect(s.keepIfLeanMissed).toBe(0.7);
    expect(s.keepIfLimitMissed).toBe(DEFAULT_MATCH_SETTINGS.keepIfLimitMissed);
    expect(s.interestFloor).toBe(DEFAULT_MATCH_SETTINGS.interestFloor);
    expect(s.maxReasons).toBe(3);
    expect(mergeMatchSettings(null)).toEqual(DEFAULT_MATCH_SETTINGS);
  });
  it('refuses a floor higher than what a missed Limit keeps', () => {
    expect(matchSettingsProblem(DEFAULT_MATCH_SETTINGS)).toBeNull();
    expect(matchSettingsProblem({ ...DEFAULT_MATCH_SETTINGS, interestFloor: 0.7 })).toContain('floor');
  });
});
