import { describe, expect, it } from 'vitest';
import { chipDropMessage, matchInterest, personalScore, bonusKey } from '@/lib/scoring/personalMatch';
import { rowWhy } from '@/components/results/ForYouTab';
import { leftOutText } from '@/lib/onboarding/trip-adjust';
import { basicsHint } from '@/components/onboarding-v2/screens/EssentialsScreen';

/**
 * What the place page and the list say about why a score moved (owner, 4 Dec 2026: "fix those bugs and add the things that were missing").
 * The real cases: Palau (snorkeling 8, diving 10, reefs and wrecks), Myanmar (snorkeling 2, diving 7).
 */
const snorkel = (rating: number) => ({ label: 'Snorkeling', rating, role: 'defines' as const });
const bonus = (label: string, rating: number) => ({ label, rating, role: 'bonus' as const });

describe('chip notes say how good the place is at what was ticked', () => {
  it('Palau: snorkeling 8 is never "Not much for"', () => {
    const m = matchInterest({ ticked: [snorkel(8), bonus('Colorful reefs', 10), bonus('Wrecks', 10)], chipsOffered: 4, definesOffered: 2, peak: 9.9, answers: [] });
    expect(m.reasons.map((r) => r.message)).toEqual(['Good for Snorkeling, but not its very best']);
    expect(m.bonusFrom).toEqual(['Colorful reefs', 'Wrecks']);
  });
  it('Myanmar: snorkeling 2 is "Not much for"', () => {
    const m = matchInterest({ ticked: [snorkel(2)], chipsOffered: 4, definesOffered: 2, peak: 6.7, answers: [] });
    expect(m.reasons[0].message).toBe('Not much for: Snorkeling');
  });
  it('the three levels', () => {
    expect(chipDropMessage(['Snorkeling'], 4.9)).toBe('Not much for: Snorkeling');
    expect(chipDropMessage(['Snorkeling'], 6)).toBe('Only fair for: Snorkeling');
    expect(chipDropMessage(['Snorkeling'], 7)).toBe('Good for Snorkeling, but not its very best');
  });
  it('a defining chip that raises the interest is named', () => {
    const m = matchInterest({ ticked: [{ label: 'Safari', rating: 9, role: 'defines' }], chipsOffered: 6, definesOffered: 6, peak: 6, answers: [] });
    expect(m.raisedBy).toBe('Safari');
    expect(rowWhy({ factor: m.factor, reasons: m.reasons, matches: m.matches, raisedBy: m.raisedBy }, 0)).toBe('Strong for: Safari');
  });
});

describe('bonus points are shown, not just added', () => {
  it('Palau: the note names the bonus chips and the points they added this month', () => {
    const m = matchInterest({ ticked: [snorkel(8), bonus('Colorful reefs', 10), bonus('Wrecks', 10)], chipsOffered: 4, definesOffered: 2, peak: 9.9, answers: [] });
    const f = { diving: m.factor, [bonusKey('diving')]: m.bonus };
    const pct = Math.round(personalScore(9.9, f, 'diving') * 10);
    const noBonus = Math.round(personalScore(9.9, f, 'diving', true, false) * 10);
    expect([noBonus, pct]).toEqual([80, 90]);
    expect(rowWhy({ factor: m.factor, reasons: m.reasons, matches: m.matches, bonusFrom: m.bonusFrom }, pct - noBonus)).toBe('Good for Snorkeling, but not its very best. +10 for Colorful reefs and Wrecks');
  });
  it('no bonus line in a month too weak for bonus points', () => {
    expect(rowWhy({ factor: 1, reasons: [], matches: [], bonusFrom: ['Wrecks'] }, 0)).toBe('');
  });
});

describe('places hidden by Basics are counted', () => {
  const ids = ['a', 'b', 'c', 'd'];
  it('names the setting that hid them', () => {
    expect(leftOutText(ids, new Set(), new Set())).toBeNull();
    expect(leftOutText(ids, new Set(['a', 'b']), new Set())).toBe('2 places left out by Where in the world');
    expect(leftOutText(ids, new Set(['a']), new Set(['a']))).toBe('1 place left out by What kind of place');
    expect(leftOutText(ids, new Set(['a', 'b']), new Set(['b']))).toBe('2 places left out by Where in the world and What kind of place');
  });
});

describe('Basics helper line', () => {
  it('only says "Everything is on" when everything is on', () => {
    expect(basicsHint(false, 'one')).toBe('Everything is on. Tap one to leave it out.');
    expect(basicsHint(true, 'one')).toBe('Tap one to turn it on or off.');
  });
});
