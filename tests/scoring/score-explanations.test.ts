import { describe, expect, it } from 'vitest';
import { matchInterest, personalScore, bonusKey } from '@/lib/scoring/personalMatch';
import { chipLine } from '@/components/results/ForYouTab';
import { hiddenLineText } from '@/lib/onboarding/hidden-why';
import { basicsHint } from '@/components/onboarding-v2/screens/EssentialsScreen';
import { MAX_TRIP_PILLS, tripPills } from '@/lib/scoring/matchExplainer';
import type { ScoredDestination } from '@/lib/scoring/types';

/**
 * The simple "why is this score the way it is" design (owner, 4 Dec 2026): at most two pills for this trip's picks under the score, no
 * heading; chips as one short line inside their own interest's bar; one line for hidden places. Real cases: Palau (snorkeling 8, diving 10,
 * reefs and wrecks), Myanmar (snorkeling 2, diving 7).
 */
const snorkel = (rating: number) => ({ label: 'Snorkeling', rating, role: 'defines' as const });
const bonus = (label: string, rating: number) => ({ label, rating, role: 'bonus' as const });
const note = (m: ReturnType<typeof matchInterest>) => ({ factor: m.factor, reasons: m.reasons, matches: m.matches, bonusFrom: m.bonusFrom, chip: m.chip });

describe('the line inside an interest bar', () => {
  it('Palau: good snorkeling plus reefs and wrecks, never "Not much"', () => {
    const m = matchInterest({ ticked: [snorkel(8), bonus('Colorful reefs', 10), bonus('Wrecks', 10)], chipsOffered: 4, definesOffered: 2, peak: 9.9, answers: [] });
    const f = { diving: m.factor, [bonusKey('diving')]: m.bonus };
    const pct = Math.round(personalScore(9.9, f, 'diving') * 10);
    const noBonus = Math.round(personalScore(9.9, f, 'diving', true, false) * 10);
    expect([noBonus, pct]).toEqual([80, 90]);
    expect(chipLine(note(m), pct - noBonus)).toBe('Good for snorkeling, plus colorful reefs and wrecks');
    expect(m.reasons).toEqual([]);
  });
  it('Myanmar: not much for snorkeling', () => {
    const m = matchInterest({ ticked: [snorkel(2)], chipsOffered: 4, definesOffered: 2, peak: 6.7, answers: [] });
    expect(chipLine(note(m), 0)).toBe('Not much for snorkeling');
  });
  it('only two wordings, split at 5', () => {
    const at = (level: number) => chipLine({ factor: 0.9, reasons: [], matches: [], chip: { names: ['Snorkeling'], best: 'Snorkeling', level } }, 0);
    expect(at(4.9)).toBe('Not much for snorkeling');
    expect(at(5)).toBe('Good for snorkeling');
  });
  it('a bonus alone, no line in a month too weak for bonus points, a name keeps its capitals', () => {
    expect(chipLine({ factor: 1, reasons: [], matches: [], bonusFrom: ['Wrecks'] }, 10)).toBe('Has wrecks');
    expect(chipLine({ factor: 1, reasons: [], matches: [], bonusFrom: ['Wrecks'] }, 0)).toBe('');
    expect(chipLine({ factor: 0.5, reasons: [], matches: [], chip: { names: ['Milky Way core'], best: 'Milky Way core', level: 2 } }, 0)).toBe('Not much for Milky Way core');
  });
  it('a chip that set the same level says nothing', () => {
    expect(chipLine({ factor: 1, reasons: [], matches: [], chip: { names: ['Snorkeling'], best: 'Snorkeling', level: 9 } }, 0)).toBe('');
  });
});

describe('pills under the score: trip picks only, at most two, bad first', () => {
  const dest = { budgetBands: ['luxury'], weatherBand: Array(12).fill('warm'), costRange: { min: '$$$' } } as unknown as ScoredDestination;
  it('French Polynesia on a budget: one red pill', () => {
    const p = tripPills({ dest, monthIdx: 1, monthName: 'February', bands: { budget: ['basic'] } });
    expect(p).toEqual([{ label: 'Pricier than you want', tone: 'bad' }]);
  });
  it('never more than two', () => {
    const p = tripPills({ dest, monthIdx: 1, monthName: 'February', bands: { budget: ['basic'], weather: ['cold'] }, careReasons: [{ message: 'Few kid-friendly options', cost: 0.35 }], tripReasons: ['Far for a long weekend'] });
    expect(p.length).toBe(MAX_TRIP_PILLS);
    expect(p.every((x) => x.tone === 'bad')).toBe(true);
  });
  it('nothing when nothing moved', () => {
    expect(tripPills({ dest, monthIdx: 1, monthName: 'February', bands: {} })).toEqual([]);
  });
});

describe('hidden places and the Basics helper line', () => {
  it('the owner\'s wording', () => {
    expect(hiddenLineText(50)).toBe('50 places hidden based on your parameters for this trip');
    expect(hiddenLineText(1)).toBe('1 place hidden based on your parameters for this trip');
  });
  it('only says "Everything is on" when everything is on', () => {
    expect(basicsHint(false, 'one')).toBe('Everything is on. Tap one to leave it out.');
    expect(basicsHint(true, 'one')).toBe('Tap one to turn it on or off.');
  });
});
