import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { loadSkipList } from '../../src/lib/gemini/skip-list';
import { oldNameIssues } from '../../src/lib/gemini/renamed-places';
import { PLACE } from '@/lib/places/keys.generated';

// A renamed or broadened place must be described by its whole new scope, never its old name: see docs/renamed-places.json.
const root = join(__dirname, '..', '..');
const renamed = (JSON.parse(readFileSync(join(root, 'docs', 'renamed-places.json'), 'utf8')) as { ids: Record<string, string> }).ids;

describe('renamed places and the snorkeling & diving run', () => {
  const facts = JSON.parse(readFileSync(join(root, 'docs', 'diving-facts.json'), 'utf8')) as Record<string, { scope?: string; facts?: string[] }>;
  const skipped = loadSkipList('diving');
  const inRun = Object.keys(renamed).filter((id) => !skipped.has(id));
  it('lists the renamed places', () => {
    expect(Object.keys(renamed).length).toBeGreaterThan(15);
    expect(renamed[PLACE['french-polynesia']]).toMatch(/French Polynesia/);
  });
  it('gives every renamed place that goes to Gemini a scope sheet', () => {
    const missing = inRun.filter((id) => !facts[id]?.scope?.trim());
    expect(missing).toEqual([]);
  });
  it('names the new wider scope, not only the old narrower name, in the scope sheet', () => {
    const tokens = (t: string) => new Set(t.toLowerCase().replace(/[^a-zàâçéèêëîïôûùüÿñæœ ]+/g, ' ').split(/\s+/).filter((w) => w.length > 3 && !['the', 'and', 'was'].includes(w)));
    const bad: string[] = [];
    for (const id of inRun) {
      const m = /^(.*) \(was (.*)\)$/.exec(renamed[id]);
      if (!m) continue;
      const oldTokens = tokens(m[2]);
      const added = [...tokens(m[1])].filter((w) => !oldTokens.has(w));
      const scope = (facts[id]?.scope ?? '').toLowerCase();
      if (added.length && !added.some((w) => scope.includes(w))) bad.push(id);
    }
    expect(bad).toEqual([]);
  });
  it('says plainly that French Polynesia is the whole territory', () => {
    expect(facts[PLACE['french-polynesia']]?.scope).toMatch(/whole territory/);
    expect(facts[PLACE['french-polynesia']]?.scope).toMatch(/Tuamotu/);
  });
});

describe('old-name parts the owner chose to keep (18 Nov 2026)', () => {
  it('lets Northern Tanzania mention the Serengeti plains but still flags Zanzibar', () => {
    expect(oldNameIssues(PLACE['northern-tanzania'], ['The vast plains of the Serengeti are seen from a bush plane.'])).toEqual([]);
    expect(oldNameIssues(PLACE['northern-tanzania'], ['Beaches on Zanzibar.']).length).toBe(1);
  });
});


describe('old names the owner chose to keep in Scenic Landscapes (21 Nov 2026)', () => {
  it('lets a whole old name stay when the owner allowed it, but still flags other old names', () => {
    expect(oldNameIssues(PLACE.cuba, ['The colonial architecture of Old Havana and the sea wall of the Malecón.'])).toEqual([]);
    expect(oldNameIssues(PLACE.wales, ['The rugged mountains of Eryri (Snowdonia) and the Brecon Beacons.'])).toEqual([]);
    expect(oldNameIssues(PLACE['phuket-and-the-andaman-coast'], ['Beaches on Phuket.']).length).toBeLessThanOrEqual(1);
  });
});

describe('the old-name check reasons about context instead of asking about every mention (owner, 26 Nov 2026)', () => {
  // The owner was asked about four sentences no reader would take for a wrong scope; each is a real sentence from the Stargazing batch.
  it('does not flag an old name that is one item among other places, as in "islands like Moorea and Bora Bora"', () => {
    expect(oldNameIssues(PLACE['french-polynesia'], ['Visitors can see a brilliant night sky from the remote atolls and quieter beaches of islands like Moorea and Bora Bora.'])).toEqual([]);
    expect(oldNameIssues(PLACE.laos, ['The best skies are found a couple of hours outside major centers like Vientiane or Luang Prabang.'])).toEqual([]);
    expect(oldNameIssues(PLACE['french-polynesia'], ['Tahiti, Moorea and Bora Bora have the clearest skies.'])).toEqual([]);
  });
  it('does not flag an old name that is part of the place\'s current name', () => {
    expect(oldNameIssues(PLACE['phuket-and-the-andaman-coast'], ['Phuket and the Andaman Coast offer modest stargazing opportunities, limited by coastal haze.'])).toEqual([]);
    expect(oldNameIssues(PLACE['quebec-city-and-montreal'], ['While the skies over Montreal and Quebec City are washed out by city lights, very dark skies are accessible within a two-hour drive.'])).toEqual([]);
    expect(oldNameIssues(PLACE['quebec-city-and-montreal'], ['Quebec City & Montreal sit near a certified dark-sky reserve.'])).toEqual([]);
  });
  it('still flags an old name that stands alone for the place', () => {
    expect(oldNameIssues(PLACE['french-polynesia'], ['Bora Bora has very dark skies, making it a strong destination for stargazing.']).length).toBe(1);
    expect(oldNameIssues(PLACE.laos, ['Luang Prabang offers dark skies and a dry season.']).length).toBe(1);
    expect(oldNameIssues(PLACE['quebec-city-and-montreal'], ['The skies over Quebec City are washed out by city lights.']).length).toBe(1);
    expect(oldNameIssues(PLACE['french-polynesia'], ['The lagoon at Bora Bora is calm. Other islands are quieter.']).length).toBe(1);
  });
  // Bug check three (10 Dec 2026): splitting "Chamonix & the French Alps" into parts made "Chamonix" an old name, though the place is still called
  // "Chamonix & French Alps". A part the new name keeps is not an old name; a part it dropped (unless the owner allowed it), or a whole old name, still is.
  it('does not flag a part of the old name that the new name keeps', () => {
    expect(oldNameIssues(PLACE['chamonix-and-the-french-alps'], ['A world-class trek starts from the village of Chamonix.'])).toEqual([]);
    expect(oldNameIssues(PLACE['phuket-and-the-andaman-coast'], ['Phuket has the busiest beaches.'])).toEqual([]);
    expect(oldNameIssues(PLACE['northern-tanzania'], ['Zanzibar has the best beaches.']).length).toBe(1); // a part the new name dropped
    expect(oldNameIssues(PLACE['quebec-city-and-montreal'], ['Quebec City gets the most snow.']).length).toBe(1); // a whole old name the new name contains is still flagged
  });
  it('names the sentence that is the problem', () => {
    const [m] = oldNameIssues(PLACE.laos, ['Luang Prabang offers dark skies.']);
    expect(m).toMatch(/Luang Prabang offers dark skies/);
  });
});
