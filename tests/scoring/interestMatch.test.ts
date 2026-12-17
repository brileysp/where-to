import { describe, expect, it } from 'vitest';
import { interestMatchFor, type MatchChipDef, type MatchQuestionDef } from '@/lib/scoring/interestMatch';
import { QUESTION_FIT_RULES } from '@/lib/onboarding/question-fit-rules';
import { factDefsFor } from '@/lib/admin/interest-pages/config';
import { bookingMonths } from '@/lib/onboarding/booking-months';

const defs = factDefsFor('hiking');
const chips: MatchChipDef[] = [
  { key: 'day-hikes', label: 'Day hikes', live: true, drivers: [{ column: 'dayHikeRating' }] },
  { key: 'multi-day-treks', label: 'Multi-day treks', live: true, drivers: [{ column: 'trekRating' }] },
  { key: 'hut-to-hut', label: 'Hut-to-hut', live: true, drivers: [{ column: 'ways', option: 'hutTreks' }] },
  { key: 'draft', label: 'Draft chip', live: false, drivers: [] },
];
const altitude: MatchQuestionDef = { key: 'q3', kind: 'limit', whenChips: ['day-hikes', 'multi-day-treks', 'hut-to-hut'], fitRule: QUESTION_FIT_RULES['hiking.q3'], missMessage: 'Higher than you like', approved: true, lowerOn: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] };
const booking: MatchQuestionDef = { key: 'q4', kind: 'limit', whenChips: [], fitRule: QUESTION_FIT_RULES['hiking.q4'], missMessage: 'Needs booking ahead', approved: true, lowerOn: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] };
const high = { dayHikeRating: 8, trekRating: 9, ways: ['dayHikes', 'hutTreks'], altitude: 'high', bookingAhead: 'months', bookingMonths: ['jun', 'jul', 'aug'] };

describe('interestMatchFor', () => {
  it('changes nothing when nothing is ticked or answered', () => {
    const m = interestMatchFor({ chips, questions: [altitude, booking], ticked: [], answers: {}, facts: high, defs });
    expect(m.factor).toBe(1);
    expect(m.checked).toBe(0);
  });
  it('a ticked chip the place is good at keeps everything and earns a match', () => {
    const m = interestMatchFor({ chips, questions: [], ticked: ['day-hikes'], answers: {}, facts: high, defs });
    expect(m.factor).toBe(1);
    expect(m.matches).toEqual(['Day hikes']);
  });
  it('a limit answer the place misses lowers the score and gives a reason', () => {
    const m = interestMatchFor({ chips, questions: [booking], ticked: [], answers: { q4: [0] }, facts: high, defs, month: 6 });
    expect(m.factor).toBeCloseTo(0.65, 5);
    expect(m.reasons[0].message).toBe('Needs booking ahead');
    expect(m.checked).toBe(1);
  });
  it('a question opened by chips is ignored while none of them is ticked, and counts once one is', () => {
    const off = interestMatchFor({ chips, questions: [altitude], ticked: [], answers: { q3: [0] }, facts: high, defs });
    expect(off.factor).toBe(1);
    expect(off.checked).toBe(0);
    const on = interestMatchFor({ chips, questions: [altitude], ticked: ['day-hikes'], answers: { q3: [0] }, facts: high, defs });
    expect(on.checked).toBe(1);
    expect(on.factor).toBeLessThan(1);
  });
  it('a draft chip cannot be ticked, an unapproved or unmapped question does not count, and a place with no data is a pass', () => {
    expect(interestMatchFor({ chips, questions: [], ticked: ['draft'], answers: {}, facts: high, defs }).factor).toBe(1);
    expect(interestMatchFor({ chips, questions: [{ ...booking, approved: false }], ticked: [], answers: { q4: [0] }, facts: high, defs }).checked).toBe(0);
    expect(interestMatchFor({ chips, questions: [{ ...booking, fitRule: null }], ticked: [], answers: { q4: [0] }, facts: high, defs }).checked).toBe(0);
    const empty = interestMatchFor({ chips, questions: [booking], ticked: ['day-hikes'], answers: { q4: [0] }, facts: {}, defs });
    expect(empty.factor).toBe(1);
  });
  it('never raises the score', () => {
    const m = interestMatchFor({ chips, questions: [altitude, booking], ticked: ['hut-to-hut'], answers: { q3: [2], q4: [1] }, facts: high, defs });
    expect(m.factor).toBeLessThanOrEqual(1);
  });
});

describe('matchFromFits agrees with interestMatchFor', () => {
  const places = [
    high,
    { dayHikeRating: 3, trekRating: 2, ways: ['dayHikes'], altitude: 'low', bookingAhead: 'none' },
    { dayHikeRating: 6, ways: [], altitude: 'veryHigh', bookingAhead: 'weeks' },
    {},
  ];
  const content = {
    chips: chips.map((c) => ({ key: c.key, label: c.label, live: c.live })),
    questions: [altitude, booking].map((q) => ({ key: q.key, kind: q.kind, whenChips: q.whenChips, missMessage: q.missMessage, lowerOn: q.lowerOn })),
  };
  const cases = [
    { ticked: [] as string[], answers: {} as Record<string, number[]> },
    { ticked: ['day-hikes'], answers: { q3: [0], q4: [0] } },
    { ticked: ['hut-to-hut', 'multi-day-treks'], answers: { q3: [1, 2], q4: [1] } },
    { ticked: ['draft'], answers: { q3: [3], q4: [2] } },
    { ticked: ['day-hikes'], answers: { q3: [9], q4: [] } },
  ];
  it('gives the same factor, reasons and matches for every place and every set of picks', async () => {
    const { buildPlaceFits, matchFromFits } = await import('@/lib/scoring/matchTable');
    for (const facts of places) {
      const fits = buildPlaceFits(chips, [altitude, booking], facts as never, defs);
      for (const c of cases) for (const month of [null, 0, 6, 11]) {
        const direct = interestMatchFor({ chips, questions: [altitude, booking], ticked: c.ticked, answers: c.answers, facts: facts as never, defs, month });
        const viaTable = matchFromFits({ content, fits, ticked: c.ticked, answers: c.answers, month });
        expect(viaTable).toEqual(direct);
      }
    }
  });
  it('treats a place with no table as a pass', async () => {
    const { matchFromFits } = await import('@/lib/scoring/matchTable');
    expect(matchFromFits({ content, fits: undefined, ticked: ['day-hikes'], answers: { q3: [0], q4: [0] } }).factor).toBe(1);
  });
  it('a question that reads the trip month agrees between the table and the direct route, for every month', async () => {
    const { buildPlaceFits, matchFromFits } = await import('@/lib/scoring/matchTable');
    const hsDefs = factDefsFor('hotSprings');
    const hsChips = [{ key: 'natural-outdoor-pools', label: 'Natural outdoor pools', live: true, drivers: [{ column: 'naturalPools' }] }];
    const q2 = { key: 'q2', kind: 'lean' as const, whenChips: [], fitRule: QUESTION_FIT_RULES['hotSprings.q2'], missMessage: 'Not the weather you want', approved: true, lowerOn: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] };
    const hsContent = { chips: hsChips.map((c) => ({ key: c.key, label: c.label, live: true })), questions: [{ key: 'q2', kind: 'lean' as const, whenChips: [], missMessage: 'Not the weather you want', lowerOn: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }] };
    const facts = { naturalPools: 9, coldMonths: ['dec', 'jan', 'feb'], coolMonths: ['nov', 'dec', 'jan', 'feb', 'mar'] };
    const fits = buildPlaceFits(hsChips, [q2], facts as never, hsDefs);
    for (const month of [null, 0, 3, 6, 10]) {
      for (const pick of [0, 1, 2]) {
        const direct = interestMatchFor({ chips: hsChips, questions: [q2], ticked: [], answers: { q2: [pick] }, facts: facts as never, defs: hsDefs, month });
        const viaTable = matchFromFits({ content: hsContent, fits, ticked: [], answers: { q2: [pick] }, month });
        expect(viaTable).toEqual(direct);
      }
    }
    // January keeps the whole score for winter in the snow; July drops it.
    expect(matchFromFits({ content: hsContent, fits, ticked: [], answers: { q2: [0] }, month: 0 }).factor).toBe(1);
    expect(matchFromFits({ content: hsContent, fits, ticked: [], answers: { q2: [0] }, month: 6 }).factor).toBeLessThan(1);
    expect(matchFromFits({ content: hsContent, fits, ticked: [], answers: { q2: [0] }, month: null }).factor).toBe(1);
  });
});

describe('booking ahead counts only in the busy months (owner, 5 Dec 2026: Glacier said "Needs booking ahead" in December)', () => {
  // Glacier & Waterton Lakes' Hiking by month and its booking, as saved.
  const glacierHiking = [0.6, 0.6, 0.6, 1.2, 3, 6.2, 9, 10, 9.1, 5.5, 1.8, 0.6];
  const glacier = { bookingAhead: 'weeks', bookingMonths: bookingMonths(glacierHiking) };
  it('the busy months are July to September', () => {
    expect(glacier.bookingMonths).toEqual(['jul', 'aug', 'sep']);
  });
  it('"I don\'t want to book" lowers Glacier in July but not in December', () => {
    const at = (month: number) => interestMatchFor({ chips, questions: [booking], ticked: [], answers: { q4: [0] }, facts: glacier, defs, month });
    expect(at(6).reasons[0]?.message).toBe('Needs booking ahead');
    expect(at(6).factor).toBeLessThan(1);
    expect(at(11).factor).toBe(1);
    expect(at(11).reasons).toEqual([]);
  });
  it('a place with nothing to book is never marked down', () => {
    const m = interestMatchFor({ chips, questions: [booking], ticked: [], answers: { q4: [0] }, facts: { bookingAhead: 'none', bookingMonths: [] }, defs, month: 6 });
    expect(m.factor).toBe(1);
  });
});
