import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dnaWelcome, welcomeSummary } from '@/lib/onboarding/dna-rows';
import { bandDims } from '@/lib/onboarding/care';

/** P97 (owner, 17 Dec 2026): the Welcome back box as in the mockup, interests split from travel style, no "no need to answer" line. */
export function welcomeBoxProblems(src: string): string[] {
  const out: string[] = [];
  if (/no need to answer/i.test(src)) out.push('the "no need to answer all that again" line is back');
  for (const [cls, what] of [['wb2-ems', 'the row of interest icons'], ['wb2-sum', 'the one summary line'], ['wb2-more', 'See all interests'], ['wb2-sty', 'Travel style on its own']] as const) {
    if (!src.includes(`className="${cls}"`)) out.push(`no ${what}`);
  }
  return out;
}

const ctx = (levels: Record<string, string>) => ({
  bands: { ...Object.fromEntries(bandDims().map((d) => [d.key, d.bands.map((b) => b.key)])), budget: ['comfortable', 'highend', 'luxury'], weather: ['cool', 'warm', 'hot'] },
  care: {}, vibes: [], levels, subs: { birding: ['rare'] }, chips: { birding: [{ key: 'rare', label: 'Rare birds and endemics' }] },
  interestOrder: Object.keys(levels), interestName: (k: string) => ({ icon: '•', label: k }),
});

describe('17 Dec 2026, Welcome back box', () => {
  it('P97 passes now', () => expect(welcomeBoxProblems(readFileSync('src/components/onboarding-v2/screens/WelcomeScreen.tsx', 'utf8'))).toEqual([]));
  it('P97 catches the mockup line he asked to drop', () => {
    expect(welcomeBoxProblems('<p class="fine">No need to answer all that again. Two questions, then your shortlist.</p>')).toContain('the "no need to answer all that again" line is back');
  });
  it('his phone example: Top interests first, budget and weather in Travel style, not among the interests', () => {
    const d = dnaWelcome(ctx({ scenic: 'like', birding: 'top', whales: 'top', stars: 'like' }) as never);
    expect(d.interests.map((x) => x.key)).toEqual(['birding', 'whales', 'scenic', 'stars']);
    expect(d.interests[0].picks).toEqual(['Rare birds and endemics']);
    expect(d.style.some((t) => t.includes('Cool / Warm / Hot'))).toBe(true);
    expect(welcomeSummary(d.interests)).toEqual({ named: 'birding, whales', more: 2 });
  });
  it('with no Top interest the line names the first three', () => {
    expect(welcomeSummary([{ label: 'a', top: false }, { label: 'b', top: false }, { label: 'c', top: false }, { label: 'd', top: false }])).toEqual({ named: 'a, b, c', more: 1 });
  });
});
