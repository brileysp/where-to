import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dnaTagGroups } from '@/lib/onboarding/dna-rows';
import { bandDims } from '@/lib/onboarding/care';

/**
 * P63 (owner, 16 Dec 2026): "Welcome back screen - get rid of the 'no need to answer all that again' and replace with a way to expand to show
 * all. In the expanded view, there should be an edit pencil. In the expanded view of interests there should also be an edit pencil."
 */
export function welcomeProblems(src: string): string[] {
  const out: string[] = [];
  if (/No need to answer/i.test(src)) out.push('the "no need to answer all that again" line is still there');
  if (!/Show all/.test(src) || !/aria-expanded=\{all\}/.test(src)) out.push('there is no way to expand the Travel DNA to show all');
  if (!/label="Edit your Travel DNA"/.test(src)) out.push('the expanded view has no edit pencil');
  if (!/label="Edit your interests"/.test(src)) out.push('the expanded interests have no edit pencil');
  if (!/groups\.interests\.map/.test(src)) out.push('the expanded view does not list every interest');
  return out;
}

describe('P63 Welcome back: show all, with edit pencils', () => {
  it('passes now', () => expect(welcomeProblems(readFileSync('src/components/onboarding-v2/screens/WelcomeScreen.tsx', 'utf8'))).toEqual([]));
  it("catches his example: the old line and no way to expand", () => {
    expect(welcomeProblems('<div className="ob2-fine">No need to answer all that again. Two questions, then your shortlist.</div>')).toContain('the "no need to answer all that again" line is still there');
  });
  it('shows every interest when expanded, not just seven', () => {
    const keys = Array.from({ length: 10 }, (_, i) => `i${i}`);
    const g = dnaTagGroups({ bands: Object.fromEntries(bandDims().map((d) => [d.key, d.bands.map((b) => b.key)])) as never, care: {}, vibes: [], levels: {}, subs: {}, chips: {}, interestOrder: keys, interestName: (k) => ({ icon: '•', label: k }) });
    expect(g.interests).toHaveLength(10);
    expect(g.interests.some((t) => t.includes('more interests'))).toBe(false);
  });
});
