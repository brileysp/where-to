import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { picksOnlyLift, ANSWER_LOWERS } from '@/lib/scoring/answerLowers';
import { matchInterest } from '@/lib/scoring/personalMatch';
import { DEFAULT_MATCH_SETTINGS } from '@/lib/scoring/matchSettings';

/**
 * P66 (owner, 16 Dec 2026): "Destination board: sorting should go away when the letters clear out. Also, the continue button should activate
 * right when the letters clear out, right now it activates before."
 */
export function boardTimingProblems(board: string, moment: string, intro: string): string[] {
  const out: string[] = [];
  if (!/<span>\{blank \? '' : 'Sorting'\}<\/span>/.test(board)) out.push('the scrambled board keeps saying Sorting once blank');
  if (!/clearing \|\| blank \? ''/.test(board)) out.push('the last board keeps saying Sorting once blank');
  if (!/const showNext = paused && cleared;/.test(moment) || !/disabled=\{!showNext\}/.test(moment)) out.push('the moment shows Continue before the board is blank');
  if (!/\(!board \|\| cleared\)\) finish\(\)/.test(moment)) out.push('a moment with no Next up moves on before the board is blank');
  if (!/disabled=\{!\(counted && cleared\)\}/.test(intro) || !/dp-golamp/.test(intro) || !/dp-golamp/.test(moment)) out.push('the intro lets you continue before the board is blank, or Continue has no go-lamp');
  return out;
}

describe('P66 the board clears before Continue', () => {
  it('passes now', () => expect(boardTimingProblems(readFileSync('src/components/onboarding-v2/DpBoard.tsx', 'utf8'), readFileSync('src/components/onboarding-v2/GlobeMoment.tsx', 'utf8'), readFileSync('src/components/onboarding-v2/screens/IntroScreen.tsx', 'utf8'))).toEqual([]));
  it("catches his example: Continue on as soon as the count ends, Sorting always shown", () => {
    expect(boardTimingProblems('<span>Sorting</span>', 'tabIndex={paused ? 0 : -1}', 'disabled={!counted}')).toHaveLength(5);
  });
});

/**
 * S20 (owner, 16 Dec 2026: "ok let's try the .5 boost"): quiz answers only lift, except the cautious ones listed in answerLowers.ts.
 */
describe('S20 quiz answers lift', () => {
  it('his example: "From a boat" no longer lowers a safari place; it only lifts boat places', () => {
    expect(picksOnlyLift(ANSWER_LOWERS['wildlifeViewing/q1'], [2])).toBe(true);
    const safari = matchInterest({ ticked: [], chipsOffered: 0, peak: 10, answers: [{ kind: 'lean', fit: 0, message: 'Not the way you like to watch', lift: true }] });
    const boat = matchInterest({ ticked: [], chipsOffered: 0, peak: 9.1, answers: [{ kind: 'lean', fit: 1, message: '', lift: true }] });
    expect(safari.factor).toBe(1);
    expect(safari.reasons).toEqual([]);
    expect(boat.bonus).toBe(DEFAULT_MATCH_SETTINGS.answerLiftPoints);
  });
  it('a cautious answer still lowers: "I get queasy" at an open-sea whale trip', () => {
    expect(picksOnlyLift(ANSWER_LOWERS['whaleWatching/q1'], [2])).toBe(false);
    expect(picksOnlyLift(ANSWER_LOWERS['whaleWatching/q1'], [0])).toBe(true);
  });
  it('lists 67 questions with cautious answers, as agreed in the review', () => expect(Object.keys(ANSWER_LOWERS)).toHaveLength(67));
});
