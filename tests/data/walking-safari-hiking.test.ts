import { describe, expect, it } from 'vitest';
import { PLACE } from '@/lib/places/keys.generated';
import { walkingSafariHits } from '@/lib/authoring/walking-safari';

/** Standard S13 (owner, 5 Dec 2026: "yes, rescore south luangwa"): guided game walks are not hiking. */
const luangwa = (monthly: number[]) => ({ id: PLACE['south-luangwa'], label: 'South Luangwa', monthly, texts: ['Cool, dry days and open bush make long guided walks easy.'] });

describe('walking safaris are not hiking (S13)', () => {
  it('South Luangwa at its old 8 from June to September is flagged', () => {
    expect(walkingSafariHits([luangwa([2.1, 2.1, 2.45, 3.92, 6.18, 7.65, 8, 8, 8, 7.41, 5.05, 2.69])]).map((h) => h.label)).toEqual(['South Luangwa']);
  });
  it('South Luangwa at its new 6 passes', () => {
    expect(walkingSafariHits([luangwa([2.1, 2.1, 2.33, 3.3, 4.8, 5.77, 6, 6, 6, 5.61, 4.05, 2.49])])).toEqual([]);
  });
  it('a place not yet judged that talks about walking safaris and scores high is flagged for a decision', () => {
    const r = { id: 'not-yet-judged', label: 'Somewhere', monthly: [8], texts: ['The walking safari season opens.'] };
    expect(walkingSafariHits([r])[0].why).toMatch(/judge it/);
  });
  it('real trekking places keep their scores: Northern Tanzania (Kilimanjaro) at 9.4', () => {
    expect(walkingSafariHits([{ id: PLACE['northern-tanzania'], label: 'Northern Tanzania', monthly: [9.4], texts: ['guided bush walks and Kilimanjaro'] }])).toEqual([]);
  });
});
