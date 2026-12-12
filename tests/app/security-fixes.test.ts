import { describe, expect, it } from 'vitest';
import { safeNextPath } from '@/lib/safe-next-path';
import { escapeHtml } from '@/lib/text/escape-html';
import { generateMonthlyBlurb } from '@/lib/scoring/blurb';
import { getWhyWeThinkThis } from '@/lib/dna/evidence';
import type { DnaCard, Evidence } from '@/lib/dna/types';
import type { ScoringDestination } from '@/lib/scoring/types';

describe('passcode page send-back (whole-app review, 12 Dec 2026)', () => {
  it('keeps paths on this site', () => {
    expect(safeNextPath('/onboarding-v2?list=1')).toBe('/onboarding-v2?list=1');
    expect(safeNextPath('/')).toBe('/');
  });
  it('never sends a visitor to another website', () => {
    for (const bad of ['//example.com', '/\\example.com', '/\\/example.com', 'https://example.com', 'example.com', '/ /example.com', '', null, 5]) {
      expect(safeNextPath(bad)).toBe('/');
    }
  });
});

describe('stored text is never treated as HTML', () => {
  it('escapes the five special characters', () => {
    expect(escapeHtml(`<b>"Turks" & 'Caicos'</b>`)).toBe('&lt;b&gt;&quot;Turks&quot; &amp; &#39;Caicos&#39;&lt;/b&gt;');
  });
  it('the About tab month line escapes the place name and the hand-written weather, and keeps its own bold month', () => {
    const d = { name: 'Turks & Caicos', monthlyWeather: Array(12).fill('dry <script>x</script>'), specialSeasons: [], climate: 'tropical' } as unknown as ScoringDestination;
    const html = generateMonthlyBlurb(d, 7);
    expect(html).toContain('<strong class="blurb-month">July</strong> in Turks &amp; Caicos is dry &lt;script&gt;');
    expect(html).not.toContain('<script>');
  });
  it('Travel DNA evidence escapes card titles but keeps the italics', () => {
    const cards = [{ id: 'c1', title: 'Night <img src=x> market', short: null }] as unknown as DnaCard[];
    const why = getWhyWeThinkThis({ loved: ['c1'], liked: [], opposingCardIds: [] } as unknown as Evidence, cards);
    expect(why.loved).toEqual(['<em>Night &lt;img src=x&gt; market</em>']);
  });
});
