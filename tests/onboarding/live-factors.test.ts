import { describe, expect, it } from 'vitest';
import { liveMatch } from '@/lib/onboarding/live-factors';
import type { MatchSetups } from '@/lib/onboarding/live-types';
import { ASKS_NOTHING } from '@/lib/scoring/matchTable';

const setups: MatchSetups = {
  diving: {
    content: {
      chips: [{ key: 'wrecks', label: 'Wrecks', live: true, role: 'defines' }, { key: 'reefs', label: 'Reefs', live: true, role: 'defines' }, { key: 'turtles', label: 'Turtles', live: true }],
      questions: [{ key: 'q1', kind: 'limit', whenChips: [], missMessage: 'Water too cold', lowerOn: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }],
    },
    questions: [{ key: 'q1', text: 'Cold?', options: ['Warm only', 'Any'], maxPicks: 1, kind: 'limit', whenChips: [], order: 0, mapped: true }],
  },
};
const fits = {
  diving: {
    cozumel: { chips: { wrecks: 9, reefs: 9, turtles: 10 }, answers: { q1: [1, ASKS_NOTHING] }, peak: 9 },
    iceland: { chips: { wrecks: 0, reefs: 2, turtles: 0 }, answers: { q1: [0, ASKS_NOTHING] }, peak: 6 },
  },
};

describe('liveMatch', () => {
  it('changes nothing until the traveler ticks a chip or answers', () => {
    const m = liveMatch({ interests: ['diving'], setups, fits, ticked: {}, qa: {} });
    expect(m.factors).toEqual({});
    expect(m.notes).toEqual({});
  });
  it('lowers only the places that miss, with the reason', () => {
    const m = liveMatch({ interests: ['diving'], setups, fits, ticked: {}, qa: { diving: { q1: [0] } } });
    expect(m.factors.cozumel).toBeUndefined();
    expect(m.factors.iceland.diving).toBeLessThan(1);
    expect(m.notes.iceland.diving.reasons[0].message).toBe('Water too cold');
  });
  it('raises a place for a bonus chip it has and leaves one that lacks it alone', () => {
    const m = liveMatch({ interests: ['diving'], setups, fits, ticked: { diving: ['turtles'] }, qa: {} });
    expect(m.factors.cozumel['diving:bonus']).toBeCloseTo(1);
    expect(m.factors.cozumel.diving).toBeUndefined();
    expect(m.factors.iceland).toBeUndefined();
  });
  it('notes a full chip match without lowering anything', () => {
    const m = liveMatch({ interests: ['diving'], setups, fits, ticked: { diving: ['wrecks'] }, qa: {} });
    expect(m.factors.cozumel).toBeUndefined();
    expect(m.notes.cozumel.diving.matches).toEqual(['Wrecks']);
    expect(m.factors.iceland.diving).toBeLessThan(1);
  });
  it('skips interests the traveler does not have, or that have no setup', () => {
    expect(liveMatch({ interests: ['hiking'], setups, fits, ticked: { hiking: ['x'] }, qa: {} }).factors).toEqual({});
  });
  it('never goes below the floor, and the answer to "asks for nothing" skips the question', () => {
    const m = liveMatch({ interests: ['diving'], setups, fits, ticked: {}, qa: { diving: { q1: [0] } } });
    expect(m.factors.iceland.diving).toBeGreaterThanOrEqual(0.3);
    expect(liveMatch({ interests: ['diving'], setups, fits, ticked: {}, qa: { diving: { q1: [1] } } }).factors).toEqual({});
  });
  it('scores a place at its rating for the one defining chip ticked: no wrecks at all scores 0', () => {
    const m = liveMatch({ interests: ['diving'], setups, fits, ticked: { diving: ['wrecks'] }, qa: {} });
    expect(m.factors.iceland.diving).toBe(0);
    expect(m.notes.iceland.diving.reasons[0].message).toBe('Not much for: Wrecks');
  });
});
