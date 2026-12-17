import { describe, expect, it } from 'vitest';
import { sharedBlurbSpreadProblems } from '@/lib/authoring/shared-blurb-scores';

// From the Skiing pilot page (16 Dec 2026), Gemini's scores and month texts as shown to the owner.
const VERMONT = [7.9, 7.8, 7.2, 4.8, 1.8, 0, 0, 0, 0, 0, 3.2, 6.7];
const VERMONT_TEXTS = [{ months: [1, 2, 3] }, { months: [4] }, { months: [5] }, { months: [6, 7, 8, 9, 10] }, { months: [11] }, { months: [12] }];
const SEOUL = [3.8, 3.1, 1.4, 0, 0, 0, 0, 0, 0, 0, 0, 2.2];
const SEOUL_TEXTS = [{ months: [1, 2] }, { months: [3] }, { months: [4, 5, 6, 7, 8, 9, 10, 11] }, { months: [12] }];

describe('S23: months that share one text score alike', () => {
  it("catches his example: Vermont's January to March text over 7.9, 7.8 and 7.2", () => {
    expect(sharedBlurbSpreadProblems(VERMONT, VERMONT_TEXTS)).toEqual(['months 1, 2, 3 share one text but score 7.9, 7.8, 7.2 (a 0.7 gap; at most 0.3)']);
  });
  it("catches Seoul's January and February text over 3.8 and 3.1", () => {
    expect(sharedBlurbSpreadProblems(SEOUL, SEOUL_TEXTS)).toHaveLength(1);
  });
  it('passes when the months under one text are level, and ignores one-month texts', () => {
    expect(sharedBlurbSpreadProblems([7.9, 7.9, 7.8, 4.8, 1.8, 0, 0, 0, 0, 0, 3.2, 6.7], VERMONT_TEXTS)).toEqual([]);
  });
});
