import { describe, it, expect } from 'vitest';
import type { DnaCard } from '@/lib/dna/types';
import { allBands } from '@/lib/onboarding/care';
import { emptyDoors } from '@/lib/onboarding/path';
import { RESUME_MAX_AGE_MS, decodeResume, encodeResume, screenToSave, shouldResume, type ResumeState } from '@/lib/onboarding/resume';

// Owner, 29 Nov 2026: a pull-down on a phone refreshed the page and sent a traveler back to the first screen with nothing kept.

const card = (id: string): DnaCard => ({ id, short: id, title: id, description: '', category: 'Beach', tags: [], preferenceSignals: {}, dimensionSignals: {}, stage: 'broad', domain: null, niche: false, subdimensions: null, sampleDestinations: null, unlockMinPositive: null, unlockMinLove: null, diagnosticPurpose: null });
const cards = [card('c1'), card('c2')];
const NOW = 1_800_000_000_000;

const state: ResumeState = {
  mode: 'trip',
  doors: { ...emptyDoors(), love: true, flex: true },
  screen: 'rank',
  choices: {
    levels: { hiking: 'top', birding: 'like' },
    subs: { hiking: ['day-hikes'] },
    qa: { hiking: { q1: [2] } },
    bands: allBands(),
    care: {},
    who: ['partner'],
    home: 'SFO',
    homeCountry: 'US',
    homeSub: 'CA',
    vibes: ['beach'],
    answers: [{ card: cards[0], type: 'love' }],
    month: 4,
    week: 2,
    length: null,
    continents: [],
    placeTypes: [],
    maxHours: 0,
    peak: 2,
  },
  group: 'Outdoors',
  seen: { Outdoors: true, Culture: true },
  sharpen: [{ card: cards[1], type: 'no' }],
  skipped: ['c9'],
  tasteCount: 0,
  autoLevels: false,
  returning: false,
  keep: {},
  dnaFrom: null,
};

describe('onboarding progress survives a refresh', () => {
  it('puts back the same screen, interests, answers and dates', () => {
    const back = decodeResume(encodeResume(state, NOW), cards, NOW + 5_000);
    expect(back).toEqual(state);
  });
  it('a refresh resumes even on a ?fresh=1 or ?review=1 address; a plain visit resumes unless it asked for a particular start', () => {
    expect(shouldResume('reload', { fresh: true, review: false })).toBe(true);
    expect(shouldResume('reload', { fresh: false, review: true })).toBe(true);
    expect(shouldResume('back_forward', { fresh: true, review: false })).toBe(true);
    expect(shouldResume('navigate', { fresh: false, review: false })).toBe(true);
    expect(shouldResume('navigate', { fresh: true, review: false })).toBe(false);
    expect(shouldResume('navigate', { fresh: false, review: true })).toBe(false);
  });
  it('a refresh in the middle of a globe moment lands on the screen after it, not back before it', () => {
    expect(screenToSave('love', 'rank')).toBe('rank');
    expect(screenToSave('rank', null)).toBe('rank');
  });
  it('drops taste-card answers whose card no longer exists', () => {
    const back = decodeResume(encodeResume(state, NOW), [cards[1]], NOW);
    expect(back?.choices.answers).toEqual([]);
    expect(back?.sharpen).toEqual([{ card: cards[1], type: 'no' }]);
  });
  it('ignores anything old, broken or from another version, so the flow simply starts as before', () => {
    const raw = encodeResume(state, NOW);
    expect(decodeResume(raw, cards, NOW + RESUME_MAX_AGE_MS + 1)).toBeNull();
    expect(decodeResume(null, cards, NOW)).toBeNull();
    expect(decodeResume('not json', cards, NOW)).toBeNull();
    expect(decodeResume(JSON.stringify({ ...JSON.parse(raw), v: 0 }), cards, NOW)).toBeNull();
    expect(decodeResume(JSON.stringify({ ...JSON.parse(raw), screen: 'nowhere' }), cards, NOW)).toBeNull();
  });
});
