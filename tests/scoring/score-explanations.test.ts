import { describe, expect, it } from 'vitest';
import { matchInterest, personalScore, bonusKey } from '@/lib/scoring/personalMatch';
import { barLine, barLineFor, barLineText } from '@/components/results/ForYouTab';
import { hiddenLineText } from '@/lib/onboarding/hidden-why';
import { basicsHint } from '@/components/onboarding-v2/screens/EssentialsScreen';
import { MAX_TRIP_PILLS, tripPills } from '@/lib/scoring/matchExplainer';
import type { ScoredDestination } from '@/lib/scoring/types';

/**
 * The simple "why is this score the way it is" design (owner, 4 Dec 2026): at most two pills for this trip's picks under the score, no
 * heading; chips as ✓/✗ marks inside their own interest's bar; one line for hidden places. Real cases: Palau (snorkeling 8, diving 10,
 * reefs and wrecks), Myanmar (snorkeling 2, diving 7).
 */
const snorkel = (rating: number) => ({ label: 'Snorkeling', rating, role: 'defines' as const });
const bonus = (label: string, rating: number) => ({ label, rating, role: 'bonus' as const });
const note = (m: ReturnType<typeof matchInterest>) => ({ factor: m.factor, reasons: m.reasons, matches: m.matches, marks: m.marks });
const line = (m: ReturnType<typeof matchInterest>, bonusPts: number) => barLineText(barLine(note(m), bonusPts));

describe('the marks inside an interest bar (owner, 4 Dec 2026: chips by their own names, ✓ or ✗)', () => {
  it('Palau: ✓ snorkeling plus both bonus chips', () => {
    const m = matchInterest({ ticked: [snorkel(8), bonus('Colorful reefs', 10), bonus('Wrecks', 10)], chipsOffered: 4, definesOffered: 2, peak: 9.9, answers: [] });
    const f = { diving: m.factor, [bonusKey('diving')]: m.bonus };
    const pct = Math.round(personalScore(9.9, f, 'diving') * 10);
    const noBonus = Math.round(personalScore(9.9, f, 'diving', true, false) * 10);
    expect([noBonus, pct]).toEqual([80, 90]);
    expect(line(m, pct - noBonus)).toBe('✓ Snorkeling ✓ Colorful reefs ✓ Wrecks');
  });
  it('Myanmar: ✗ snorkeling', () => {
    expect(line(matchInterest({ ticked: [snorkel(2)], chipsOffered: 4, definesOffered: 2, peak: 6.7, answers: [] }), 0)).toBe('✗ Snorkeling');
  });
  it('a weak bar never says good: Monterey whale watching set to orcas 5 gets ✗', () => {
    const orcas = { label: 'Orcas', rating: 5, role: 'defines' as const };
    expect(line(matchInterest({ ticked: [orcas], chipsOffered: 5, definesOffered: 4, peak: 9.3, answers: [] }), 0)).toBe('✗ Orcas');
  });
  it('the split is at 7, the same as a full match', () => {
    const at = (r: number) => line(matchInterest({ ticked: [snorkel(r)], chipsOffered: 4, definesOffered: 2, peak: 9.9, answers: [] }), 0);
    expect(at(6.9)).toBe('✗ Snorkeling');
    expect(at(7)).toBe('✓ Snorkeling');
  });
  it('names keep their own spelling; a partial match shows only what matches', () => {
    const m = matchInterest({ ticked: [{ label: 'Primates', rating: 3, role: 'defines' }, { label: 'Michelin-starred restaurants', rating: 9, role: 'defines' }], chipsOffered: 6, definesOffered: 5, peak: 8, answers: [] });
    expect(line(m, 0)).toBe('✓ Michelin-starred restaurants');
  });
  it('P11 Uganda: Scenic Landscapes shows ✓ Mountains only, never ✗ Deserts ✗ Coasts (owner, 4 Dec 2026)', () => {
    const d = (label: string, rating: number) => ({ label, rating, role: 'defines' as const });
    const scenic = matchInterest({ ticked: [d('Mountains', 9), d('Deserts', 0), d('Coasts', 0)], chipsOffered: 6, definesOffered: 6, peak: 8, answers: [] });
    expect(line(scenic, 0)).toBe('✓ Mountains');
    const wildlife = matchInterest({ ticked: [d('Safari', 8), d('Primates', 10), d('Birds', 9), d('Predators', 5)], chipsOffered: 6, definesOffered: 6, peak: 9, answers: [] });
    expect(line(wildlife, 0)).toBe('✓ Safari ✓ Primates ✓ Birds');
  });
  it('P11: when none of the ticked chips match, the misses show', () => {
    const d = (label: string, rating: number) => ({ label, rating, role: 'defines' as const });
    expect(line(matchInterest({ ticked: [d('Deserts', 0), d('Coasts', 2)], chipsOffered: 6, definesOffered: 6, peak: 8, answers: [] }), 0)).toBe('✗ Deserts ✗ Coasts');
  });
  it('a yes-or-no chip: yes is ✓, no is ✗', () => {
    const yn = (rating: number) => ({ label: 'Longboard-friendly', rating, role: 'defines' as const, yesNo: true });
    expect(line(matchInterest({ ticked: [yn(1)], chipsOffered: 4, definesOffered: 3, peak: 8, answers: [] }), 0)).toBe('✓ Longboard-friendly');
    expect(line(matchInterest({ ticked: [yn(0)], chipsOffered: 4, definesOffered: 3, peak: 8, answers: [] }), 0)).toBe('✗ Longboard-friendly');
  });
  it('a bonus the place only partly has is not named (Tokyo & Kyoto links golf); none in a month too weak for bonus points', () => {
    const partial = matchInterest({ ticked: [bonus('Links golf', 4)], chipsOffered: 4, definesOffered: 1, peak: 7, answers: [] });
    expect(line(partial, 1)).toBe('');
    const full = matchInterest({ ticked: [bonus('Wrecks', 10)], chipsOffered: 4, definesOffered: 2, peak: 9, answers: [] });
    expect(line(full, 1)).toBe('✓ Wrecks');
    expect(line(full, 0)).toBe('');
  });
  it('with no chips, the answer that lowered it', () => {
    expect(barLineText(barLine({ factor: 0.7, reasons: [{ source: 'limit', message: 'Few easy trails', cost: 0.3 }], matches: [], marks: [] }, 0))).toBe('Few easy trails');
  });
});

describe('a bar that did not move still shows the chips the place matches (owner, 6 Dec 2026, bug check item 4)', () => {
  const certified = (rating: number) => ({ label: 'Certified dark-sky places', rating, role: 'defines' as const });
  const text = (l: ReturnType<typeof barLineFor>) => (l ? barLineText(l) : '');
  it('Namibia at 100%: shows ✓ Certified dark-sky places although the bar stayed at 100', () => {
    const m = matchInterest({ ticked: [certified(10)], chipsOffered: 4, definesOffered: 4, peak: 10, answers: [] });
    expect(text(barLineFor(note(m), 0, false))).toBe('✓ Certified dark-sky places');
  });
  it('a miss on an unmoved bar still shows nothing', () => {
    const m = matchInterest({ ticked: [certified(2)], chipsOffered: 4, definesOffered: 4, peak: 10, answers: [] });
    expect(barLineFor(note(m), 0, false)).toBeNull();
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
