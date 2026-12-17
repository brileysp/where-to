import { describe, expect, it } from 'vitest';
import { questionJudgesPlace } from '@/lib/scoring/personalMatch';
import { matchFromFits, type MatchContent, type PlaceMatchFits } from '@/lib/scoring/matchTable';

/**
 * S19 (owner, 16 Dec 2026: "the 'which animal would make the trip for you' is carried over from safari. Pantanal is not a safari place. Fix that
 * dynamic first."). A question opened by a chip judges only places that have the chip.
 */
const content: MatchContent = {
  chips: [
    { key: 'safari', label: 'Safari', live: true, role: 'defines' },
    { key: 'predators', label: 'Predators', live: true, role: 'defines' },
    { key: 'birds', label: 'Birds', live: true, role: 'defines' },
  ],
  questions: [{ key: 'q4', kind: 'lean', whenChips: ['safari'], missMessage: 'Less likely to see your animal', lowerOn: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }],
};
// "Which animal would make the trip for you?" (Leopard ... Tiger): a place with none of them fits 0 on every option.
const noBigGame: PlaceMatchFits = { chips: { safari: 0, predators: 10, birds: 9 }, answers: { q4: [0, 0, 0, 0, 0, 0, 0] }, peak: 9.6 };
const safariPlace: PlaceMatchFits = { chips: { safari: 10, predators: 10, birds: 8 }, answers: { q4: [0, 0, 0, 0, 0, 0, 0] }, peak: 9.6 };
const ticked = ['safari', 'predators', 'birds'];
const answers = { q4: [0] };

describe('S19: chip-opened questions judge only places with the chip', () => {
  it("the owner's case: a place that is not a safari place keeps its score when the animal question is answered", () => {
    const before = matchFromFits({ content, fits: noBigGame, ticked, answers: {} });
    const after = matchFromFits({ content, fits: noBigGame, ticked, answers });
    expect(after.checked).toBe(0);
    expect(after.factor).toBe(before.factor);
  });
  it('a real safari place is still judged by it', () => {
    const r = matchFromFits({ content, fits: safariPlace, ticked, answers });
    expect(r.checked).toBe(1);
    expect(r.factor).toBeLessThan(matchFromFits({ content, fits: safariPlace, ticked, answers: {} }).factor);
  });
  it('the line is 7, and a question everyone is asked always judges', () => {
    const at = (rating: number | null) => questionJudgesPlace(['safari'], ['safari'], () => ({ rating }));
    expect([at(6.9), at(7), at(null)]).toEqual([false, true, false]);
    expect(questionJudgesPlace([], [], () => ({ rating: null }))).toBe(true);
    expect(questionJudgesPlace(['safari'], [], () => ({ rating: 10 }))).toBe(false);
    expect(questionJudgesPlace(['x'], ['x'], () => ({ rating: 1, yesNo: true }))).toBe(true);
  });
});
