import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (f: string) => readFileSync(f, 'utf8');

/** P51: saved places and stamps belong to the traveler, kept across trips and visits (owner, 16 Dec 2026: "Yes, across trips"). */
export function marksProblems(f: { page: string; list: string; actions: string }): string[] {
  const bad: string[] = [];
  if (!/loadMarks\(\)/.test(f.page)) bad.push('the list page does not load the traveler\'s saved places and stamps');
  if (/fresh \? Promise\.resolve\(\{ saved: \[\], visited: \[\] \}\) : loadMarks\(\)/.test(f.page) === false && /loadMarks/.test(f.page)) bad.push('a ?fresh=1 preview would show the traveler\'s real marks');
  if (/useState<Record<string, boolean>>\(\{\}\)/.test(f.list)) bad.push('saved places or stamps start empty on every visit (kept only in memory)');
  if (!/p\.marks\?\.visited/.test(f.list) || !/p\.marks\?\.saved/.test(f.list)) bad.push('the list does not start from the stored marks');
  if (!/setMark\('visited'/.test(f.list) || !/setMark\('saved'/.test(f.list)) bad.push('a tap on a stamp or bookmark is not stored');
  if (!/if \(!p\.fresh\) void setMark\('visited'/.test(f.list) || !/if \(!p\.fresh\) void setMark\('saved'/.test(f.list)) bad.push('a preview would store marks');
  // Kept per traveler, never per trip: the tables carry no trip.
  if (/tripId|userTrips/.test(f.actions)) bad.push('marks are tied to a trip');
  if (!/getCurrentUserId\(\)/.test(f.actions) || !/eq\(places\.id, placeId\)/.test(f.actions)) bad.push('a mark is stored without checking the traveler and the place');
  return bad;
}

describe('P51: saved places and stamps are kept for the traveler, across trips', () => {
  it('his example fails: before 16 Dec both lived only in memory and were lost on refresh', () => {
    const old = `const [visited, setVisited] = useState<Record<string, boolean>>({});\nconst [favorited, setFavorited] = useState<Record<string, boolean>>({});`;
    expect(marksProblems({ page: '', list: old, actions: '' })).toContain('saved places or stamps start empty on every visit (kept only in memory)');
  });
  it('the app follows it', () => {
    expect(marksProblems({ page: read('src/app/onboarding-v2/page.tsx'), list: read('src/components/onboarding-v2/screens/ShortlistScreen.tsx'), actions: read('src/app/onboarding-v2/marks-actions.ts') })).toEqual([]);
  });
});
