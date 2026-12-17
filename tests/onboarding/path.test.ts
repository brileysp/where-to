import { describe, it, expect } from 'vitest';
import { afterSkippedInterests, backTarget, buildPath, canContinueFromDoor, chooseDoor, doorButtonLabel, doorSecondShown, emptyDoors, nextScreen, progressPercent } from '@/lib/onboarding/path';

const doors = (over: Partial<ReturnType<typeof emptyDoors>>) => ({ ...emptyDoors(), ...over });

describe('first screen choices', () => {
  it('keeps each pair exclusive', () => {
    let d = emptyDoors();
    d = chooseDoor(d, 'love');
    expect(d).toEqual(doors({ love: true }));
    d = chooseDoor(d, 'open');
    expect(d).toEqual(doors({ open: true }));
    d = chooseDoor(d, 'window');
    d = chooseDoor(d, 'flex');
    expect(d).toEqual(doors({ open: true, flex: true }));
    expect(chooseDoor(d, 'flex')).toEqual(d);
  });
  it('needs both questions answered before Continue', () => {
    expect(canContinueFromDoor(emptyDoors())).toBe(false);
    expect(canContinueFromDoor(doors({ love: true }))).toBe(false);
    expect(canContinueFromDoor(doors({ flex: true }))).toBe(false);
    expect(canContinueFromDoor(doors({ love: true, flex: true }))).toBe(true);
    expect(canContinueFromDoor(doors({ open: true, window: true }))).toBe(true);
  });
});

describe('first screen, one question at a time (owner, 22 Nov 2026)', () => {
  it('shows the timing question only after the first is answered', () => {
    expect(doorSecondShown(emptyDoors())).toBe(false);
    expect(doorSecondShown(doors({ love: true }))).toBe(true);
    expect(doorSecondShown(doors({ open: true }))).toBe(true);
  });
  it('the grey button says what is missing, then Continue', () => {
    expect(doorButtonLabel(emptyDoors())).toBe('Pick one above to start');
    expect(doorButtonLabel(doors({ love: true }))).toBe('Now pick your timing');
    expect(doorButtonLabel(doors({ love: true, window: true }))).toBe('Continue');
  });
});

describe('the screens a person sees', () => {
  it('interests lead: with something I love to do, interests and top interests come before any timing screen', () => {
    expect(buildPath('trip', doors({ love: true, flex: true }))).toEqual(['door', 'intro', 'love', 'rank', 'been', 'when', 'essentials']);
    expect(buildPath('trip', doors({ love: true, window: true }))).toEqual(['door', 'intro', 'love', 'rank', 'been', 'when', 'essentials']);
  });
  it('the month picker comes first only for a great trip with a specific window', () => {
    expect(buildPath('trip', doors({ open: true, window: true }))).toEqual(['door', 'vibes', 'been', 'when', 'essentials']);
  });
  it('a great trip with flexible timing asks the basics and photo picks first, the month last', () => {
    expect(buildPath('trip', doors({ open: true, flex: true }))).toEqual(['door', 'vibes', 'been', 'essentials', 'when']);
  });
  it('the Travel DNA path has no trip screens', () => {
    expect(buildPath('dna', emptyDoors())).toEqual(['love', 'rank', 'been', 'dnabasics', 'cards', 'dnasum']);
    expect(buildPath('dna', doors({ window: true, love: true }))).toEqual(['love', 'rank', 'been', 'dnabasics', 'cards', 'dnasum']);
  });
});

describe('moving through the path', () => {
  const d = doors({ love: true, window: true });
  it('Continue goes to the next screen and, from the last, to the shortlist', () => {
    expect(nextScreen('trip', d, 'door')).toBe('intro');
    expect(nextScreen('trip', d, 'intro')).toBe('love');
    expect(backTarget('trip', d, 'love')).toEqual({ kind: 'screen', screen: 'intro' });
    expect(nextScreen('trip', d, 'rank')).toBe('been');
    expect(nextScreen('trip', d, 'been')).toBe('when');
    expect(nextScreen('trip', d, 'when')).toBe('essentials');
    expect(nextScreen('trip', d, 'essentials')).toBe('results');
  });
  it('the Travel DNA path ends on its last screen', () => {
    expect(nextScreen('dna', d, 'love')).toBe('rank');
    expect(nextScreen('dna', d, 'dnasum')).toBeNull();
  });
  it('Back goes to the previous screen; from the first Travel DNA screen it starts over', () => {
    expect(backTarget('trip', d, 'essentials')).toEqual({ kind: 'screen', screen: 'when' });
    expect(backTarget('trip', d, 'when')).toEqual({ kind: 'screen', screen: 'been' });
    expect(backTarget('trip', d, 'been')).toEqual({ kind: 'screen', screen: 'rank' });
    expect(backTarget('trip', d, 'door')).toEqual({ kind: 'none' });
    expect(backTarget('dna', d, 'love')).toEqual({ kind: 'restart' });
    expect(backTarget('dna', d, 'cards')).toEqual({ kind: 'screen', screen: 'dnabasics' });
  });
  it("the first screen shows a fixed quarter; later screens show their place in the person's own path", () => {
    expect(progressPercent('trip', emptyDoors(), 'door')).toBe(25);
    const flex = doors({ open: true, flex: true });
    expect(progressPercent('trip', flex, 'essentials')).toBe(80);
    expect(progressPercent('trip', flex, 'when')).toBe(100);
    expect(progressPercent('dna', emptyDoors(), 'love')).toBe(17);
  });
});

import { answerMessage, isShortlistLocked, questionsToUnlock } from '@/lib/onboarding/lock';

describe('the shortlist teaser lock', () => {
  it('is locked until ten answers, unless nothing is left to ask or the traveler is returning', () => {
    expect(isShortlistLocked({ answered: 0, hasQuestion: true, returning: false })).toBe(true);
    expect(isShortlistLocked({ answered: 9, hasQuestion: true, returning: false })).toBe(true);
    expect(isShortlistLocked({ answered: 10, hasQuestion: true, returning: false })).toBe(false);
    expect(isShortlistLocked({ answered: 1, hasQuestion: false, returning: false })).toBe(false);
    expect(isShortlistLocked({ answered: 0, hasQuestion: true, returning: true })).toBe(false);
    expect(questionsToUnlock(2)).toBe(8);
    expect(questionsToUnlock(12)).toBe(0);
  });
  it('names no place while locked, and says when the list opens', () => {
    expect(answerMessage({ answered: 2, locked: true, mover: { name: 'Maui', by: 2 } })).toBe('Saved. 8 more to unlock your list');
    expect(answerMessage({ answered: 10, locked: false, mover: { name: 'Maui', by: 2 } })).toBe('Your full list is unlocked');
    expect(answerMessage({ answered: 12, locked: false, mover: { name: 'Maui', by: 2 } })).toBe('Maui moved up 2');
    expect(answerMessage({ answered: 12, locked: false, mover: { name: 'Maui', by: -1 } })).toBe('Maui moved down 1');
    expect(answerMessage({ answered: 12, locked: false, mover: null })).toBe('');
  });
});

import { chapterMarks } from '@/lib/onboarding/path';

describe('chapter marker (owner, 2 Dec 2026: two parts instead of a progress bar)', () => {
  const love = { ...emptyDoors(), love: true, flex: true };
  const brief = (m: ReturnType<typeof chapterMarks>) => m.map((c) => `${c.label}:${c.state}:${c.filled}/${c.dots}`).join(' ');
  it('lights nothing on the first screen and the intro page', () => {
    expect(brief(chapterMarks('trip', emptyDoors(), 'door'))).toBe('You:todo:0/3 This trip:todo:0/2');
    expect(brief(chapterMarks('trip', love, 'intro'))).toBe('You:todo:0/3 This trip:todo:0/2');
  });
  it('fills a dot per screen and ticks a finished part', () => {
    expect(brief(chapterMarks('trip', love, 'love'))).toBe('You:on:1/3 This trip:todo:0/2');
    expect(brief(chapterMarks('trip', love, 'rank'))).toBe('You:on:2/3 This trip:todo:0/2');
    expect(brief(chapterMarks('trip', love, 'when'))).toBe('You:done:3/3 This trip:on:1/2');
    expect(brief(chapterMarks('trip', love, 'essentials'))).toBe('You:done:3/3 This trip:on:2/2');
  });
  it('counts the photo picks as the You part (owner, 2 Dec 2026)', () => {
    expect(brief(chapterMarks('trip', { ...emptyDoors(), open: true, window: true }, 'vibes'))).toBe('You:on:1/2 This trip:todo:0/2');
    expect(brief(chapterMarks('trip', { ...emptyDoors(), open: true, window: true }, 'when'))).toBe('You:done:2/2 This trip:on:1/2');
    expect(brief(chapterMarks('dna', emptyDoors(), 'rank'))).toBe('You:on:2/5');
  });
});

describe('Skip on the interests screen (bug found 4 Dec 2026)', () => {
  const love = (timing: 'window' | 'flex') => chooseDoor(chooseDoor(emptyDoors(), 'love'), timing);
  it('flexible timing: Skip still asks where you have been, then the month (When), then the basics', () => {
    expect(afterSkippedInterests('trip', love('flex'))).toBe('been');
  });
  it('a specific window: Skip goes to where you have been too', () => {
    expect(afterSkippedInterests('trip', love('window'))).toBe('been');
  });
  it('the Travel DNA route: Skip goes to its own basics, not the trip basics', () => {
    expect(afterSkippedInterests('dna', emptyDoors())).toBe('been');
  });
});
