import { describe, expect, it } from 'vitest';
import { matchFromFits, type MatchContent, type PlaceMatchFits } from '@/lib/scoring/matchTable';
import { liveMatch } from '@/lib/onboarding/live-factors';
import { personalScore } from '@/lib/scoring/personalMatch';
import { MONTHLY_CHIP_SOURCES } from '@/lib/admin/interest-pages/chips';

/**
 * Owner, 4 Dec 2026: the Birds chip follows Birding month by month. Before, one flat number (Birding's best month) was stretched over Wildlife
 * Viewing's seasons, so Kruger showed 5.1 for birds in January (its best birding month, 8.1) and Iceland 2.8 in January (Birding 1.2).
 * Real months from the live data on 4 Dec 2026.
 */
const kruger = {
  wildlife: [6.0, 6.1, 6.3, 6.9, 7.8, 8.6, 9.2, 9.4, 9.5, 9.4, 7.8, 6.1],
  birding: [8.1, 7.9, 7.5, 7.1, 6.7, 6.5, 6.6, 6.8, 7.1, 7.5, 7.8, 8.1],
};
const iceland = {
  wildlife: [2.9, 3.1, 4.0, 4.9, 5.8, 6.7, 6.7, 6.3, 4.5, 3.9, 3.3, 2.7],
  birding: [1.2, 1.5, 2.7, 4.3, 6.0, 6.4, 6.2, 5.3, 3.7, 2.0, 1.1, 0.9],
};
const content: MatchContent = {
  chips: [
    { key: 'birds', label: 'Birds', live: true, role: 'defines' },
    { key: 'predators', label: 'Predators', live: true, role: 'defines' },
    { key: 'primates', label: 'Primates', live: true, role: 'defines' },
  ],
  questions: [],
};
const fits = (p: { wildlife: number[]; birding: number[] }, predators: number): PlaceMatchFits => ({ chips: { birds: p.birding, predators, primates: 0 }, answers: {}, peak: Math.max(...p.wildlife), monthly: p.wildlife });
const score = (p: { wildlife: number[]; birding: number[] }, ticked: string[], m: number, predators = 0) =>
  Math.round(p.wildlife[m] * matchFromFits({ content, fits: fits(p, predators), ticked, answers: {}, month: m }).factor * 10) / 10;

describe('the Birds chip follows Birding month by month', () => {
  it('is wired for Wildlife Viewing birds only', () => {
    expect(MONTHLY_CHIP_SOURCES).toEqual({ 'wildlifeViewing/birds': 'birding' });
  });
  it('Kruger in January is its Birding score (8.1), not the stretched 5.1', () => {
    expect(score(kruger, ['birds'], 0)).toBe(8.1);
    expect(score(kruger, ['birds'], 8)).toBe(7.1);
  });
  it('Iceland in January is 1.2 and in June 6.4', () => {
    expect(score(iceland, ['birds'], 0)).toBe(1.2);
    expect(score(iceland, ['birds'], 5)).toBe(6.4);
  });
  it('with Predators ticked too, each month takes whichever is better', () => {
    // Predators 10 keeps Kruger's wildlife shape scaled to 10 at its peak (September 10); in January that is 6.3, so Birds' 8.1 wins.
    expect(score(kruger, ['birds', 'predators'], 8, 10)).toBe(10);
    expect(score(kruger, ['birds', 'predators'], 0, 10)).toBe(8.1);
  });
  it('no month chosen: counts as its best month, like a plain chip', () => {
    const f = matchFromFits({ content, fits: fits(kruger, 0), ticked: ['birds'], answers: {} }).factor;
    // S18 (15 Dec 2026): the chip level carries the place's own decimal; Kruger's best birding month is 9.5, so 8.1 lands on 7.6.
    expect(Math.round(9.5 * f * 10) / 10).toBe(7.6);
  });
  it('the month chart and the ranking read each month\'s own factor', () => {
    const setups = { wildlifeViewing: { content, questions: [] } } as never;
    const live = liveMatch({ interests: ['wildlifeViewing'], setups, fits: { wildlifeViewing: { kruger: fits(kruger, 0) } }, ticked: { wildlifeViewing: ['birds'] }, qa: {}, month: 6 });
    const shown = kruger.wildlife.map((w, m) => Math.round(personalScore(w, live.factors.kruger, 'wildlifeViewing', true, true, m) * 10) / 10);
    expect(shown).toEqual(kruger.birding);
  });
});
